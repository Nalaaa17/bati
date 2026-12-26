import Dexie, { type Table } from "dexie";
import type {
  AppSettings,
  Member,
  Product,
  Promo,
  Shift,
  StoreProfile,
  Transaction,
} from "./types";

export class BatiLocalDB extends Dexie {
  storeProfile!: Table<StoreProfile, "main">;
  settings!: Table<AppSettings, "main">;
  products!: Table<Product, number>;
  promos!: Table<Promo, number>;
  members!: Table<Member, number>;
  shifts!: Table<Shift, number>;
  transactions!: Table<Transaction, number>;

  constructor() {
    super("BatiLocalDB");
    this.version(1).stores({
      storeProfile: "id",
      settings: "id",
      products: "++id, name, stock, updatedAt",
      promos: "++id, type, code, isActive, createdAt",
      members: "++id, name, &phone, isVerified, createdAt",
      shifts: "++id, status, startedAt, endedAt",
      transactions: "++id, &trxCode, shiftId, memberId, createdAt",
    });

    this.version(2)
      .stores({
        storeProfile: "id",
        settings: "id",
        products: "++id, name, category, stock, updatedAt",
        promos: "++id, type, code, isActive, createdAt",
        members: "++id, name, &phone, isVerified, createdAt",
        shifts: "++id, status, startedAt, endedAt",
        transactions: "++id, &trxCode, shiftId, memberId, createdAt",
      })
      .upgrade(async (tx) => {
        const profile = await tx.table("storeProfile").get("main");
        const defaultCat =
          profile?.businessType === "Jasa"
            ? "Layanan Utama"
            : profile?.businessType === "Barang"
            ? "Produk Utama"
            : "Makanan";
        await tx
          .table("products")
          .toCollection()
          .modify((prod: { category?: string }) => {
            if (!prod.category) {
              prod.category = defaultCat;
            }
          });
      });
  }
}

export const db = new BatiLocalDB();

export async function requestPersistentStorage(): Promise<boolean> {
  if (
    typeof navigator === "undefined" ||
    !navigator.storage ||
    typeof navigator.storage.persist !== "function"
  ) {
    return false;
  }
  try {
    const alreadyPersisted = await navigator.storage.persisted();
    if (alreadyPersisted) return true;
    return await navigator.storage.persist();
  } catch {
    return false;
  }
}
