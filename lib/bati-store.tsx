"use client";

import React, { createContext, useContext, useEffect } from "react";
import { useLiveQuery } from "dexie-react-hooks";
import { db, requestPersistentStorage } from "./db";
import { getDefaultCategory } from "./categories";
import type {
  AppSettings,
  Member,
  Product,
  Promo,
  Shift,
  StoreProfile,
  Transaction,
  TransactionItem,
} from "./types";
import { normalizeWaPhone } from "./format";

const DEFAULT_SETTINGS: AppSettings = {
  id: "main",
  enableMember: false,
  enableShift: true,
  ownerPin: null,
  shiftPin: null,
  recoveryQuestion: null,
  recoveryAnswer: null,
  recoveryKey: null,
};

function generateRecoveryKey(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let out = "";
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

const nowIso = () => new Date().toISOString();

interface BatiContextValue {
  isHydrated: boolean;
  isOwnerUnlocked: boolean;
  unlockOwnerSession: () => void;
  storeProfile: StoreProfile | null;
  settings: AppSettings;
  products: Product[];
  promos: Promo[];
  members: Member[];
  shifts: Shift[];
  transactions: Transaction[];
  activeShift: Shift | null;
  completeOnboarding: (
    profile: Omit<StoreProfile, "id" | "updatedAt">,
    initialProducts: Array<{
      name: string;
      category?: string;
      stock: number;
      price: number;
    }>
  ) => Promise<void>;
  updateStoreProfile: (patch: Partial<Omit<StoreProfile, "id">>) => Promise<void>;
  updateSettings: (patch: Partial<Omit<AppSettings, "id">>) => Promise<void>;
  resetAllData: () => Promise<void>;
  hardWipeAllData: () => Promise<void>;
  seedDemoData: () => Promise<void>;
  addProduct: (input: {
    name: string;
    category?: string;
    price: number;
    stock: number;
  }) => Promise<Product>;
  updateProduct: (id: number, patch: Partial<Omit<Product, "id">>) => Promise<void>;
  adjustStock: (id: number, delta: number) => Promise<void>;
  deleteProduct: (id: number) => Promise<void>;
  addPromo: (input: Omit<Promo, "id" | "createdAt">) => Promise<Promo>;
  updatePromo: (id: number, patch: Partial<Omit<Promo, "id">>) => Promise<void>;
  togglePromo: (id: number) => Promise<void>;
  deletePromo: (id: number) => Promise<void>;
  addMember: (input: {
    name: string;
    phone: string;
    isVerified: boolean;
  }) => Promise<{ ok: true; member: Member } | { ok: false; error: string }>;
  updateMember: (
    id: number,
    patch: { name?: string; phone?: string; isVerified?: boolean }
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
  deleteMember: (id: number) => Promise<void>;
  checkoutTransaction: (input: {
    member: Member | null;
    items: TransactionItem[];
    subtotal: number;
    itemDiscountTotal: number;
    voucherDiscountTotal: number;
    discountTotal: number;
    voucherCode: string | null;
    total: number;
    paymentMethod: "cash" | "qris";
    cashReceived: number;
    change: number;
  }) => Promise<Transaction>;
  closeActiveShift: () => Promise<void>;
  openNewShift: () => Promise<void>;
  importBackupState: (
    rawJson: string
  ) => Promise<{ ok: true } | { ok: false; error: string }>;
}

const BatiContext = createContext<BatiContextValue | null>(null);

export function BatiProvider({ children }: { children: React.ReactNode }) {
  const [isOwnerUnlocked, setIsOwnerUnlocked] = React.useState(false);

  useEffect(() => {
    void requestPersistentStorage();
  }, []);

  const storeProfileQuery = useLiveQuery(
    () => db.storeProfile.get("main"),
    [],
    undefined
  );
  const settingsQuery = useLiveQuery(
    () => db.settings.get("main"),
    [],
    undefined
  );
  const productsQuery = useLiveQuery(
    () => db.products.toArray(),
    [],
    undefined
  );
  const promosQuery = useLiveQuery(
    () => db.promos.orderBy("id").reverse().toArray(),
    [],
    undefined
  );
  const membersQuery = useLiveQuery(
    () => db.members.orderBy("id").reverse().toArray(),
    [],
    undefined
  );
  const shiftsQuery = useLiveQuery(() => db.shifts.toArray(), [], undefined);
  const transactionsQuery = useLiveQuery(
    () => db.transactions.orderBy("id").reverse().toArray(),
    [],
    undefined
  );

  const isHydrated =
    productsQuery !== undefined &&
    promosQuery !== undefined &&
    membersQuery !== undefined &&
    shiftsQuery !== undefined &&
    transactionsQuery !== undefined;

  const storeProfile = storeProfileQuery ?? null;
  const settings = settingsQuery ?? DEFAULT_SETTINGS;
  const products = productsQuery ?? [];
  const promos = promosQuery ?? [];
  const members = membersQuery ?? [];
  const shifts = shiftsQuery ?? [];
  const transactions = transactionsQuery ?? [];

  const activeShift = shifts.find((s) => s.status === "open") ?? null;

  const completeOnboarding: BatiContextValue["completeOnboarding"] = async (
    profile,
    initialProducts
  ) => {
    const timestamp = nowIso();
    await requestPersistentStorage();

    await db.transaction(
      "rw",
      [db.storeProfile, db.settings, db.products, db.shifts],
      async () => {
        await db.storeProfile.put({
          id: "main",
          ...profile,
          updatedAt: timestamp,
        });

        const existingSettings = await db.settings.get("main");
        if (!existingSettings) {
          await db.settings.put(DEFAULT_SETTINGS);
        }

        await db.products.clear();
        const fallbackCat = getDefaultCategory(profile.businessType);
        const mappedProducts = initialProducts.map((p) => ({
          name: p.name.trim(),
          category: p.category?.trim() || fallbackCat,
          price: Math.max(0, Math.round(p.price)),
          stock: Math.max(0, Math.round(p.stock)),
          createdAt: timestamp,
          updatedAt: timestamp,
        })) as Product[];
        if (mappedProducts.length > 0) {
          await db.products.bulkAdd(mappedProducts);
        }

        const openShift = await db.shifts
          .where("status")
          .equals("open")
          .first();
        if (!openShift) {
          await db.shifts.add({
            status: "open",
            startedAt: timestamp,
            endedAt: null,
            totalRevenue: 0,
            totalTransactions: 0,
            totalItems: 0,
          } as Shift);
        }
      }
    );
  };

  const updateStoreProfile: BatiContextValue["updateStoreProfile"] = async (
    patch
  ) => {
    const current = await db.storeProfile.get("main");
    if (!current) {
      await db.storeProfile.put({
        id: "main",
        name: patch.name ?? "UMKM Bati",
        businessType: patch.businessType ?? "Kedai Kopi",
        address: patch.address ?? "",
        contact: patch.contact ?? "",
        logoBase64: patch.logoBase64 ?? "",
        updatedAt: nowIso(),
      });
      return;
    }
    await db.storeProfile.update("main", {
      ...patch,
      updatedAt: nowIso(),
    });
  };

  const updateSettings: BatiContextValue["updateSettings"] = async (patch) => {
    await db.transaction("rw", [db.settings, db.shifts], async () => {
      const current = (await db.settings.get("main")) ?? DEFAULT_SETTINGS;
      const needsRecoveryKey =
        (Boolean(patch.ownerPin) || Boolean(patch.shiftPin)) &&
        !current.recoveryKey &&
        !patch.recoveryKey;
      const nextSettings: AppSettings = {
        ...current,
        ...patch,
        id: "main",
        recoveryKey: needsRecoveryKey
          ? generateRecoveryKey()
          : patch.recoveryKey !== undefined
          ? patch.recoveryKey
          : current.recoveryKey ?? null,
      };
      await db.settings.put(nextSettings);

      if (patch.enableShift === true) {
        const openShift = await db.shifts
          .where("status")
          .equals("open")
          .first();
        if (!openShift) {
          await db.shifts.add({
            status: "open",
            startedAt: nowIso(),
            endedAt: null,
            totalRevenue: 0,
            totalTransactions: 0,
            totalItems: 0,
          } as Shift);
        }
      }
    });
  };

  const resetAllData: BatiContextValue["resetAllData"] = async () => {
    await db.transaction(
      "rw",
      [
        db.storeProfile,
        db.settings,
        db.products,
        db.promos,
        db.members,
        db.shifts,
        db.transactions,
      ],
      async () => {
        await db.storeProfile.clear();
        await db.settings.clear();
        await db.products.clear();
        await db.promos.clear();
        await db.members.clear();
        await db.shifts.clear();
        await db.transactions.clear();
      }
    );
  };

  const hardWipeAllData: BatiContextValue["hardWipeAllData"] = async () => {
    try {
      await db.transaction(
        "rw",
        [
          db.storeProfile,
          db.settings,
          db.products,
          db.promos,
          db.members,
          db.shifts,
          db.transactions,
        ],
        async () => {
          await db.storeProfile.clear();
          await db.settings.clear();
          await db.products.clear();
          await db.promos.clear();
          await db.members.clear();
          await db.shifts.clear();
          await db.transactions.clear();
        }
      );
      await db.delete();
    } catch {
      // Proceed with storage & cache wipe even if db.delete encounters a lock
    }

    if (typeof window !== "undefined") {
      try {
        window.localStorage.clear();
        window.sessionStorage.clear();
      } catch {
        // Ignore storage errors
      }
      if ("caches" in window) {
        try {
          const keys = await caches.keys();
          await Promise.all(keys.map((key) => caches.delete(key)));
        } catch {
          // Ignore cache deletion errors
        }
      }
      window.location.href = "/";
    }
  };

  const seedDemoData: BatiContextValue["seedDemoData"] = async () => {
    const existingProducts = await db.products.count();
    if (existingProducts > 0) return;

    const timestamp = nowIso();
    await db.transaction(
      "rw",
      [db.settings, db.products, db.promos, db.members, db.shifts],
      async () => {
        await db.settings.put({
          id: "main",
          enableMember: true,
          enableShift: true,
          ownerPin: null,
          shiftPin: null,
          recoveryQuestion: null,
          recoveryAnswer: null,
          recoveryKey: null,
        });

        const p1 = await db.products.add({
          name: "Es Kopi Susu Gula Aren",
          category: "Minuman",
          price: 18000,
          stock: 24,
          createdAt: timestamp,
          updatedAt: timestamp,
        } as Product);
        const p2 = await db.products.add({
          name: "Americano Dingin",
          category: "Minuman",
          price: 15000,
          stock: 18,
          createdAt: timestamp,
          updatedAt: timestamp,
        } as Product);
        const p3 = await db.products.add({
          name: "Roti Bakar Cokelat Keju",
          category: "Makanan",
          price: 14000,
          stock: 4,
          createdAt: timestamp,
          updatedAt: timestamp,
        } as Product);
        await db.products.bulkAdd([
          {
            name: "Teh Tarik Pandan",
            category: "Minuman",
            price: 12000,
            stock: 15,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            name: "Matcha Latte",
            category: "Minuman",
            price: 20000,
            stock: 0,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
          {
            name: "Pisang Goreng Wijen",
            category: "Camilan",
            price: 10000,
            stock: 12,
            createdAt: timestamp,
            updatedAt: timestamp,
          },
        ] as Product[]);

        await db.promos.bulkAdd([
          {
            type: "item_discount",
            name: "Diskon Sore Americano",
            discountType: "fixed",
            discountValue: 3000,
            targetProductIds: [p2],
            isActive: true,
            createdAt: timestamp,
          },
          {
            type: "bundling",
            name: "Paket Kopi + Roti",
            bundlePrice: 28000,
            bundleItems: [
              { productId: p1, qty: 1 },
              { productId: p3, qty: 1 },
            ],
            isActive: true,
            createdAt: timestamp,
          },
          {
            type: "voucher",
            name: "Promo Pelanggan Setia",
            code: "HEMAT10",
            discountType: "percent",
            discountValue: 10,
            minPurchase: 30000,
            isActive: true,
            createdAt: timestamp,
          },
        ] as Promo[]);

        await db.members.bulkAdd([
          {
            name: "Rina Wulandari",
            phone: "6281234567890",
            isVerified: true,
            createdAt: timestamp,
          },
          {
            name: "Budi Santoso",
            phone: "6281398765432",
            isVerified: false,
            createdAt: timestamp,
          },
        ] as Member[]);

        await db.shifts.add({
          status: "open",
          startedAt: timestamp,
          endedAt: null,
          totalRevenue: 0,
          totalTransactions: 0,
          totalItems: 0,
        } as Shift);
      }
    );
  };

  const addProduct: BatiContextValue["addProduct"] = async (input) => {
    const timestamp = nowIso();
    const profile = await db.storeProfile.get("main");
    const fallbackCat = getDefaultCategory(profile?.businessType);
    const record: Omit<Product, "id"> = {
      name: input.name.trim(),
      category: input.category?.trim() || fallbackCat,
      price: Math.max(0, Math.round(input.price)),
      stock: Math.max(0, Math.round(input.stock)),
      createdAt: timestamp,
      updatedAt: timestamp,
    };
    const id = await db.products.add(record as Product);
    return { id, ...record };
  };

  const updateProduct: BatiContextValue["updateProduct"] = async (id, patch) => {
    await db.products.update(id, { ...patch, updatedAt: nowIso() });
  };

  const adjustStock: BatiContextValue["adjustStock"] = async (id, delta) => {
    await db.transaction("rw", db.products, async () => {
      const current = await db.products.get(id);
      if (!current) return;
      await db.products.update(id, {
        stock: Math.max(0, current.stock + delta),
        updatedAt: nowIso(),
      });
    });
  };

  const deleteProduct: BatiContextValue["deleteProduct"] = async (id) => {
    await db.products.delete(id);
  };

  const addPromo: BatiContextValue["addPromo"] = async (input) => {
    const record: Omit<Promo, "id"> = {
      ...input,
      createdAt: nowIso(),
    };
    const id = await db.promos.add(record as Promo);
    return { id, ...record };
  };

  const updatePromo: BatiContextValue["updatePromo"] = async (id, patch) => {
    await db.promos.update(id, patch);
  };

  const togglePromo: BatiContextValue["togglePromo"] = async (id) => {
    await db.transaction("rw", db.promos, async () => {
      const current = await db.promos.get(id);
      if (!current) return;
      await db.promos.update(id, { isActive: !current.isActive });
    });
  };

  const deletePromo: BatiContextValue["deletePromo"] = async (id) => {
    await db.promos.delete(id);
  };

  const addMember: BatiContextValue["addMember"] = async (input) => {
    const normalized = normalizeWaPhone(input.phone);
    if (!normalized || normalized.length < 10) {
      return { ok: false, error: "Nomor WhatsApp tidak valid." };
    }
    const existing = await db.members
      .where("phone")
      .equals(normalized)
      .first();
    if (existing) {
      return {
        ok: false,
        error: "Nomor WhatsApp sudah terdaftar sebagai member.",
      };
    }
    const record: Omit<Member, "id"> = {
      name: input.name.trim(),
      phone: normalized,
      isVerified: input.isVerified,
      createdAt: nowIso(),
    };
    const id = await db.members.add(record as Member);
    return { ok: true, member: { id, ...record } };
  };

  const updateMember: BatiContextValue["updateMember"] = async (id, patch) => {
    const current = await db.members.get(id);
    if (!current) return { ok: false, error: "Member tidak ditemukan." };

    let nextPhone = current.phone;
    if (patch.phone !== undefined) {
      const normalized = normalizeWaPhone(patch.phone);
      if (!normalized || normalized.length < 10) {
        return { ok: false, error: "Nomor WhatsApp tidak valid." };
      }
      const duplicate = await db.members
        .where("phone")
        .equals(normalized)
        .first();
      if (duplicate && duplicate.id !== id) {
        return {
          ok: false,
          error: "Nomor WhatsApp sudah digunakan member lain.",
        };
      }
      nextPhone = normalized;
    }

    const phoneChanged = nextPhone !== current.phone;
    await db.members.update(id, {
      name: patch.name !== undefined ? patch.name.trim() : current.name,
      phone: nextPhone,
      isVerified: phoneChanged ? false : patch.isVerified ?? current.isVerified,
    });
    return { ok: true };
  };

  const deleteMember: BatiContextValue["deleteMember"] = async (id) => {
    await db.members.delete(id);
  };

  const checkoutTransaction: BatiContextValue["checkoutTransaction"] = async (
    input
  ) => {
    const timestamp = nowIso();
    const d = new Date();
    const dd = String(d.getDate()).padStart(2, "0");
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const totalItemQty = input.items.reduce((acc, i) => acc + i.qty, 0);

    return await db.transaction(
      "rw",
      [db.transactions, db.products, db.promos, db.shifts, db.settings],
      async () => {
        const currentSettings =
          (await db.settings.get("main")) ?? DEFAULT_SETTINGS;
        const openShift = currentSettings.enableShift
          ? await db.shifts.where("status").equals("open").first()
          : null;

        // Calculate stock deductions for both single products & bundle components
        const deductionMap = new Map<number, number>();
        for (const item of input.items) {
          if (item.type === "product") {
            deductionMap.set(
              item.refId,
              (deductionMap.get(item.refId) ?? 0) + item.qty
            );
          } else {
            const bundle = await db.promos.get(item.refId);
            for (const comp of bundle?.bundleItems ?? []) {
              deductionMap.set(
                comp.productId,
                (deductionMap.get(comp.productId) ?? 0) + comp.qty * item.qty
              );
            }
          }
        }

        // Validate & deduct product stock atomically (prevent negative stock)
        for (const [productId, deductQty] of deductionMap.entries()) {
          const prod = await db.products.get(productId);
          if (!prod) {
            throw new Error(`Produk #${productId} tidak ditemukan.`);
          }
          if (prod.stock < deductQty) {
            throw new Error(
              `Stok ${prod.name} tidak mencukupi (tersisa ${prod.stock}).`
            );
          }
          await db.products.update(productId, {
            stock: prod.stock - deductQty,
            updatedAt: timestamp,
          });
        }

        const count = await db.transactions.count();
        const seq = String(count + 1).padStart(4, "0");
        const randSuffix = String(Math.floor(10 + Math.random() * 90));
        const trxCode = `TRX-${dd}${mm}-${seq}${randSuffix}`;

        const record: Omit<Transaction, "id"> = {
          trxCode,
          shiftId: openShift?.id ?? null,
          memberId: input.member?.id ?? null,
          memberName: input.member?.name,
          memberPhone: input.member?.phone,
          items: input.items,
          subtotal: input.subtotal,
          itemDiscountTotal: input.itemDiscountTotal,
          voucherDiscountTotal: input.voucherDiscountTotal,
          discountTotal: input.discountTotal,
          voucherCode: input.voucherCode,
          total: input.total,
          paymentMethod: input.paymentMethod,
          cashReceived:
            input.paymentMethod === "qris" ? input.total : input.cashReceived,
          change: input.paymentMethod === "qris" ? 0 : input.change,
          createdAt: timestamp,
        };

        const id = await db.transactions.add(record as Transaction);

        if (openShift) {
          await db.shifts.update(openShift.id, {
            totalRevenue: openShift.totalRevenue + input.total,
            totalTransactions: openShift.totalTransactions + 1,
            totalItems: openShift.totalItems + totalItemQty,
          });
        }

        return { id, ...record };
      }
    );
  };

  const closeActiveShift: BatiContextValue["closeActiveShift"] = async () => {
    const timestamp = nowIso();
    await db.transaction("rw", db.shifts, async () => {
      const openShifts = await db.shifts
        .where("status")
        .equals("open")
        .toArray();
      for (const s of openShifts) {
        await db.shifts.update(s.id, {
          status: "closed",
          endedAt: timestamp,
        });
      }
    });
  };

  const openNewShift: BatiContextValue["openNewShift"] = async () => {
    const timestamp = nowIso();
    await db.transaction("rw", db.shifts, async () => {
      const existingOpen = await db.shifts
        .where("status")
        .equals("open")
        .first();
      if (existingOpen) return;
      await db.shifts.add({
        status: "open",
        startedAt: timestamp,
        endedAt: null,
        totalRevenue: 0,
        totalTransactions: 0,
        totalItems: 0,
      } as Shift);
    });
  };

  const importBackupState: BatiContextValue["importBackupState"] = async (
    rawJson
  ) => {
    try {
      const parsed = JSON.parse(rawJson) as {
        storeProfile?: StoreProfile | null;
        settings?: AppSettings;
        products?: Product[];
        promos?: Promo[];
        members?: Member[];
        shifts?: Shift[];
        transactions?: Transaction[];
      };

      if (
        !parsed ||
        typeof parsed !== "object" ||
        Array.isArray(parsed) ||
        !Array.isArray(parsed.products) ||
        (parsed.promos !== undefined && !Array.isArray(parsed.promos)) ||
        (parsed.members !== undefined && !Array.isArray(parsed.members)) ||
        (parsed.shifts !== undefined && !Array.isArray(parsed.shifts)) ||
        (parsed.transactions !== undefined && !Array.isArray(parsed.transactions))
      ) {
        return { ok: false, error: "Format file backup JSON tidak valid." };
      }

      await db.transaction(
        "rw",
        [
          db.storeProfile,
          db.settings,
          db.products,
          db.promos,
          db.members,
          db.shifts,
          db.transactions,
        ],
        async () => {
          await db.storeProfile.clear();
          await db.settings.clear();
          await db.products.clear();
          await db.promos.clear();
          await db.members.clear();
          await db.shifts.clear();
          await db.transactions.clear();

          if (parsed.storeProfile) {
            await db.storeProfile.put({ ...parsed.storeProfile, id: "main" });
          }
          await db.settings.put({
            ...DEFAULT_SETTINGS,
            ...(parsed.settings ?? {}),
            id: "main",
          });
          if (parsed.products?.length) {
            await db.products.bulkPut(parsed.products);
          }
          if (parsed.promos?.length) {
            await db.promos.bulkPut(parsed.promos);
          }
          if (parsed.members?.length) {
            await db.members.bulkPut(parsed.members);
          }
          if (parsed.shifts?.length) {
            await db.shifts.bulkPut(parsed.shifts);
          }
          if (parsed.transactions?.length) {
            await db.transactions.bulkPut(parsed.transactions);
          }
        }
      );

      return { ok: true };
    } catch {
      return { ok: false, error: "File JSON rusak atau tidak dapat dibaca." };
    }
  };

  return (
    <BatiContext.Provider
      value={{
        isHydrated,
        isOwnerUnlocked,
        unlockOwnerSession: () => setIsOwnerUnlocked(true),
        storeProfile,
        settings,
        products,
        promos,
        members,
        shifts,
        transactions,
        activeShift,
        completeOnboarding,
        updateStoreProfile,
        updateSettings,
        resetAllData,
        hardWipeAllData,
        seedDemoData,
        addProduct,
        updateProduct,
        adjustStock,
        deleteProduct,
        addPromo,
        updatePromo,
        togglePromo,
        deletePromo,
        addMember,
        updateMember,
        deleteMember,
        checkoutTransaction,
        closeActiveShift,
        openNewShift,
        importBackupState,
      }}
    >
      {children}
    </BatiContext.Provider>
  );
}

export function useBati() {
  const ctx = useContext(BatiContext);
  if (!ctx) {
    throw new Error("useBati must be used within BatiProvider");
  }
  return ctx;
}
