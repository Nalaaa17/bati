"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Banknote,
  CheckCircle2,
  Layers,
  MessageCircle,
  Minus,
  PackageOpen,
  Play,
  Plus,
  Printer,
  QrCode,
  Search,
  ShoppingBag,
  Ticket,
  Trash2,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { ThermalReceipt } from "@/components/thermal-receipt";
import { MemberOtpDialog } from "@/components/member-otp-dialog";
import { PinVerifyDialog } from "@/components/pin-verify-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { useBati } from "@/lib/bati-store";
import {
  getCategoriesForBusiness,
  getDefaultCategory,
} from "@/lib/categories";
import { buildWaReceiptText, formatRupiah } from "@/lib/format";
import type { Member, Product, Promo, Transaction, TransactionItem } from "@/lib/types";
import { toast } from "sonner";

interface CartLine {
  key: string;
  type: "product" | "bundling";
  refId: number;
  name: string;
  normalPrice: number;
  finalPrice: number;
  qty: number;
  maxQty: number;
}

export default function PosPage() {
  const {
    isHydrated,
    storeProfile,
    settings,
    activeShift,
    products,
    promos,
    members,
    checkoutTransaction,
    openNewShift,
  } = useBati();

  const isShiftClosed =
    isHydrated && settings.enableShift && !activeShift;
  const [shiftPinOpen, setShiftPinOpen] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [catalogTab, setCatalogTab] = useState("products");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [cart, setCart] = useState<CartLine[]>([]);

  // Member selection state (only used when settings.enableMember === true)
  const [selectedMember, setSelectedMember] = useState<Member | null>(null);
  const [memberModeSkipped, setMemberModeSkipped] = useState(false);
  const [memberPickerOpen, setMemberPickerOpen] = useState(false);
  const [newMemberOpen, setNewMemberOpen] = useState(false);

  // Voucher & Payment state
  const [voucherInput, setVoucherInput] = useState("");
  const [appliedVoucher, setAppliedVoucher] = useState<Promo | null>(null);
  const [voucherError, setVoucherError] = useState<string | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<"cash" | "qris">("cash");
  const [cashInput, setCashInput] = useState("");
  const [qrisModalOpen, setQrisModalOpen] = useState(false);

  // Mobile cart sheet & Receipt Dialog state
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [receiptTrx, setReceiptTrx] = useState<Transaction | null>(null);
  const [paperWidth, setPaperWidth] = useState<"58mm" | "80mm">("58mm");

  const activeItemPromos = useMemo(
    () => promos.filter((p) => p.isActive && p.type === "item_discount"),
    [promos]
  );
  const activeBundles = useMemo(
    () => promos.filter((p) => p.isActive && p.type === "bundling"),
    [promos]
  );
  const activeVouchers = useMemo(
    () => promos.filter((p) => p.isActive && p.type === "voucher"),
    [promos]
  );

  const getProductPromoPrice = (product: Product) => {
    const promo = activeItemPromos.find((p) =>
      p.targetProductIds?.includes(product.id)
    );
    if (!promo || !promo.discountValue) {
      return { finalPrice: product.price, promoLabel: null as string | null };
    }
    if (promo.discountType === "percent") {
      const cut = Math.round((product.price * promo.discountValue) / 100);
      return {
        finalPrice: Math.max(0, product.price - cut),
        promoLabel: `-${promo.discountValue}%`,
      };
    }
    return {
      finalPrice: Math.max(0, product.price - promo.discountValue),
      promoLabel: `-${formatRupiah(promo.discountValue)}`,
    };
  };

  const getBundleStockAndNormalPrice = (bundle: Promo) => {
    const items = bundle.bundleItems ?? [];
    if (items.length === 0) return { maxSets: 0, normalTotal: 0 };
    let maxSets = Infinity;
    let normalTotal = 0;
    for (const comp of items) {
      const prod = products.find((p) => p.id === comp.productId);
      if (!prod || comp.qty <= 0) return { maxSets: 0, normalTotal: 0 };
      maxSets = Math.min(maxSets, Math.floor(prod.stock / comp.qty));
      normalTotal += prod.price * comp.qty;
    }
    return {
      maxSets: Number.isFinite(maxSets) ? maxSets : 0,
      normalTotal,
    };
  };

  const categories = useMemo(
    () => getCategoriesForBusiness(storeProfile?.businessType, products),
    [storeProfile?.businessType, products]
  );
  const fallbackCategory = getDefaultCategory(storeProfile?.businessType);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((p) => {
      if (q && !p.name.toLowerCase().includes(q)) return false;
      if (selectedCategory !== "all") {
        const prodCat = p.category?.trim() || fallbackCategory;
        if (prodCat !== selectedCategory) return false;
      }
      return true;
    });
  }, [products, searchQuery, selectedCategory, fallbackCategory]);

  const filteredBundles = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return activeBundles;
    return activeBundles.filter((b) => b.name.toLowerCase().includes(q));
  }, [activeBundles, searchQuery]);

  const getCartProductUsage = (lines: CartLine[]) => {
    const usage = new Map<number, number>();
    for (const line of lines) {
      if (line.type === "product") {
        usage.set(line.refId, (usage.get(line.refId) ?? 0) + line.qty);
      } else {
        const bundle = promos.find((p) => p.id === line.refId);
        for (const comp of bundle?.bundleItems ?? []) {
          usage.set(
            comp.productId,
            (usage.get(comp.productId) ?? 0) + comp.qty * line.qty
          );
        }
      }
    }
    return usage;
  };

  const addProductToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast.error(`${product.name} sedang habis.`);
      return;
    }
    const { finalPrice } = getProductPromoPrice(product);
    const key = `product-${product.id}`;

    setCart((prev) => {
      const usage = getCartProductUsage(prev);
      const currentUsed = usage.get(product.id) ?? 0;
      if (currentUsed + 1 > product.stock) {
        toast.warning(
          `Stok ${product.name} tersisa ${product.stock} (sudah terpakai ${currentUsed} di keranjang).`
        );
        return prev;
      }

      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key
            ? { ...c, qty: c.qty + 1, maxQty: product.stock }
            : c
        );
      }
      return [
        ...prev,
        {
          key,
          type: "product",
          refId: product.id,
          name: product.name,
          normalPrice: product.price,
          finalPrice,
          qty: 1,
          maxQty: product.stock,
        },
      ];
    });
  };

  const addBundleToCart = (bundle: Promo) => {
    const { maxSets, normalTotal } = getBundleStockAndNormalPrice(bundle);
    if (maxSets <= 0) {
      toast.error(`Stok komponen untuk ${bundle.name} tidak mencukupi.`);
      return;
    }
    const key = `bundling-${bundle.id}`;
    const bundlePrice = bundle.bundlePrice ?? normalTotal;

    setCart((prev) => {
      const usage = getCartProductUsage(prev);
      for (const comp of bundle.bundleItems ?? []) {
        const prod = products.find((p) => p.id === comp.productId);
        const used = usage.get(comp.productId) ?? 0;
        if (!prod || used + comp.qty > prod.stock) {
          toast.warning(
            `Stok ${prod?.name ?? "komponen"} tidak mencukupi untuk menambah paket ini.`
          );
          return prev;
        }
      }

      const existing = prev.find((c) => c.key === key);
      if (existing) {
        return prev.map((c) =>
          c.key === key ? { ...c, qty: c.qty + 1, maxQty: maxSets } : c
        );
      }
      return [
        ...prev,
        {
          key,
          type: "bundling",
          refId: bundle.id,
          name: bundle.name,
          normalPrice: normalTotal,
          finalPrice: bundlePrice,
          qty: 1,
          maxQty: maxSets,
        },
      ];
    });
  };

  const updateCartQty = (key: string, delta: number) => {
    setCart((prev) => {
      if (delta > 0) {
        const target = prev.find((c) => c.key === key);
        if (!target) return prev;
        const usage = getCartProductUsage(prev);

        if (target.type === "product") {
          const prod = products.find((p) => p.id === target.refId);
          const used = usage.get(target.refId) ?? 0;
          if (!prod || used + delta > prod.stock) {
            toast.warning(`Stok ${prod?.name ?? target.name} maksimal ${prod?.stock ?? 0}.`);
            return prev;
          }
        } else {
          const bundle = promos.find((p) => p.id === target.refId);
          for (const comp of bundle?.bundleItems ?? []) {
            const prod = products.find((p) => p.id === comp.productId);
            const used = usage.get(comp.productId) ?? 0;
            if (!prod || used + comp.qty * delta > prod.stock) {
              toast.warning(
                `Stok ${prod?.name ?? "komponen"} tidak mencukupi.`
              );
              return prev;
            }
          }
        }
      }

      return prev
        .map((c) => (c.key === key ? { ...c, qty: c.qty + delta } : c))
        .filter((c) => c.qty > 0);
    });
  };

  const cartItemCount = cart.reduce((acc, c) => acc + c.qty, 0);
  const normalSubtotal = cart.reduce(
    (acc, c) => acc + c.normalPrice * c.qty,
    0
  );
  const afterItemPromoSubtotal = cart.reduce(
    (acc, c) => acc + c.finalPrice * c.qty,
    0
  );
  const itemAndBundleDiscount = Math.max(
    0,
    normalSubtotal - afterItemPromoSubtotal
  );

  const isVoucherEligible =
    Boolean(appliedVoucher) &&
    (!appliedVoucher?.minPurchase ||
      afterItemPromoSubtotal >= appliedVoucher.minPurchase);

  const voucherDiscount = useMemo(() => {
    if (!appliedVoucher || !isVoucherEligible) return 0;
    if (appliedVoucher.discountType === "percent") {
      return Math.round(
        (afterItemPromoSubtotal * (appliedVoucher.discountValue ?? 0)) / 100
      );
    }
    return Math.min(
      afterItemPromoSubtotal,
      appliedVoucher.discountValue ?? 0
    );
  }, [appliedVoucher, isVoucherEligible, afterItemPromoSubtotal]);

  const totalDiscount = itemAndBundleDiscount + voucherDiscount;
  const grandTotal = Math.max(0, afterItemPromoSubtotal - voucherDiscount);

  const cashReceived = parseInt(cashInput || "0", 10) || 0;
  const change = cashReceived - grandTotal;
  const isCashValid =
    cart.length > 0 && cashReceived >= grandTotal && !isShiftClosed;

  const handleOpenShiftFromPos = async () => {
    await openNewShift();
    toast.success("Shift baru dibuka dari Rp 0.");
  };

  const handleRequestOpenShift = () => {
    if (settings.shiftPin) {
      setShiftPinOpen(true);
    } else {
      void handleOpenShiftFromPos();
    }
  };

  const handleApplyVoucher = () => {
    setVoucherError(null);
    const code = voucherInput.trim().toUpperCase();
    if (!code) {
      setAppliedVoucher(null);
      return;
    }
    const found = activeVouchers.find((v) => v.code?.toUpperCase() === code);
    if (!found) {
      setVoucherError("Kode voucher tidak ditemukan atau nonaktif.");
      setAppliedVoucher(null);
      return;
    }
    if (found.minPurchase && afterItemPromoSubtotal < found.minPurchase) {
      setVoucherError(
        `Minimal belanja ${formatRupiah(found.minPurchase)} untuk voucher ${code}.`
      );
      setAppliedVoucher(null);
      return;
    }
    setAppliedVoucher(found);
    toast.success(`Voucher ${code} diterapkan.`);
  };

  const handleCheckout = async (method: "cash" | "qris" = paymentMethod) => {
    if (isShiftClosed) {
      toast.error("Buka shift baru terlebih dahulu sebelum melakukan transaksi.");
      return;
    }
    if (cart.length === 0) {
      toast.error("Keranjang masih kosong.");
      return;
    }
    if (method === "cash" && cashReceived < grandTotal) {
      toast.error("Uang tunai yang diterima masih kurang.");
      return;
    }

    const trxItems: TransactionItem[] = cart.map((c) => ({
      type: c.type,
      refId: c.refId,
      name: c.name,
      normalPrice: c.normalPrice,
      finalPrice: c.finalPrice,
      qty: c.qty,
      subtotal: c.finalPrice * c.qty,
    }));

    try {
      const trx = await checkoutTransaction({
        member: settings.enableMember ? selectedMember : null,
        items: trxItems,
        subtotal: normalSubtotal,
        itemDiscountTotal: itemAndBundleDiscount,
        voucherDiscountTotal: voucherDiscount,
        discountTotal: totalDiscount,
        voucherCode: isVoucherEligible ? appliedVoucher?.code ?? null : null,
        total: grandTotal,
        paymentMethod: method,
        cashReceived: method === "qris" ? grandTotal : cashReceived,
        change: method === "qris" ? 0 : change,
      });

      setReceiptTrx(trx);
      setCart([]);
      setCashInput("");
      setAppliedVoucher(null);
      setVoucherInput("");
      setVoucherError(null);
      setSelectedMember(null);
      setMemberModeSkipped(false);
      setQrisModalOpen(false);
      setMobileCartOpen(false);
      toast.success(`Transaksi ${trx.trxCode} tersimpan.`);
    } catch (err) {
      toast.error(
        err instanceof Error ? err.message : "Gagal menyimpan transaksi."
      );
    }
  };

  const handleSendWaReceipt = () => {
    if (!receiptTrx) return;
    const store = storeProfile ?? {
      id: "main",
      name: "Kedai Bati",
      businessType: "Kedai Kopi",
      address: "",
      contact: "",
      logoBase64: "",
      updatedAt: "",
    };
    const text = buildWaReceiptText(store, receiptTrx);
    const targetPhone = receiptTrx.memberPhone || "";
    const url = targetPhone
      ? `https://wa.me/${targetPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const renderCartPanel = () => (
    <div className="flex h-full flex-col bg-background">
      {/* Bar Pemilihan Member (Hanya tampil jika enableMember === true) */}
      {settings.enableMember ? (
        <div className="border-b border-border bg-secondary/50 p-3">
          {selectedMember ? (
            <div className="flex items-center justify-between gap-2 rounded-md border border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-3 py-2">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <UserCheck className="h-3.5 w-3.5 shrink-0 text-[var(--brand-gold)]" />
                  <span className="truncate text-xs font-semibold">
                    {selectedMember.name}
                  </span>
                  {selectedMember.isVerified ? (
                    <Badge
                      variant="outline"
                      className="h-4 border-[var(--success)]/30 bg-[var(--success-soft)] px-1 text-[10px] text-[var(--success)]"
                    >
                      Terverifikasi
                    </Badge>
                  ) : null}
                </div>
                <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                  {selectedMember.phone}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                className="h-7 w-7 shrink-0"
                aria-label="Hapus pilihan member"
                onClick={() => setSelectedMember(null)}
              >
                <X className="h-3.5 w-3.5" />
              </Button>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 flex-1 justify-start bg-white text-xs"
                onClick={() => {
                  setMemberModeSkipped(false);
                  setMemberPickerOpen(true);
                }}
              >
                <Search className="mr-1.5 h-3.5 w-3.5 text-muted-foreground" />
                {memberModeSkipped ? "Pelanggan Umum (Pilih Member)" : "Pilih Member"}
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                className="h-9 px-2.5 text-xs text-muted-foreground"
                onClick={() => setMemberModeSkipped(true)}
              >
                Lewati
              </Button>
              <Button
                type="button"
                variant="outline"
                size="icon"
                className="h-9 w-9 shrink-0 bg-white"
                aria-label="Tambah member baru"
                onClick={() => setNewMemberOpen(true)}
              >
                <UserPlus className="h-4 w-4" />
              </Button>
            </div>
          )}
        </div>
      ) : null}

      {/* Daftar Item Keranjang */}
      <ScrollArea className="flex-1 p-4">
        {cart.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center">
            <ShoppingBag className="mb-2 h-8 w-8 text-muted-foreground/50" />
            <p className="text-sm font-medium text-foreground">
              Keranjang kosong
            </p>
            <p className="mt-1 max-w-[220px] text-xs text-muted-foreground">
              Ketuk produk di sebelah kiri untuk menambahkan ke pesanan.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {cart.map((item) => (
              <div
                key={item.key}
                className="flex items-start justify-between gap-3 border-b border-border pb-3 last:border-0"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    {item.type === "bundling" ? (
                      <Badge
                        variant="outline"
                        className="h-4 border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-1 text-[10px] text-[var(--brand-gold)]"
                      >
                        Paket
                      </Badge>
                    ) : null}
                  </div>
                  <p className="font-mono text-xs text-muted-foreground tabular-nums">
                    {formatRupiah(item.finalPrice)}
                    {item.finalPrice < item.normalPrice ? (
                      <span className="ml-1.5 line-through opacity-70">
                        {formatRupiah(item.normalPrice)}
                      </span>
                    ) : null}
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="flex items-center rounded-md border border-border">
                    <button
                      type="button"
                      aria-label={`Kurangi ${item.name}`}
                      onClick={() => updateCartQty(item.key, -1)}
                      className="flex h-8 w-8 items-center justify-center hover:bg-accent"
                    >
                      <Minus className="h-3.5 w-3.5" />
                    </button>
                    <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                      {item.qty}
                    </span>
                    <button
                      type="button"
                      aria-label={`Tambah ${item.name}`}
                      onClick={() => updateCartQty(item.key, 1)}
                      className="flex h-8 w-8 items-center justify-center hover:bg-accent"
                    >
                      <Plus className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <span className="w-20 text-right font-mono text-xs font-semibold tabular-nums">
                    {formatRupiah(item.finalPrice * item.qty)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </ScrollArea>

      {/* Voucher, Ringkasan & Pembayaran */}
      <div className="border-t border-border bg-secondary/40 p-4 space-y-3">
        {/* Kolom Voucher */}
        <div className="space-y-1">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Ticket className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                placeholder="Kode voucher (misal HEMAT10)"
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                className="h-9 bg-white pl-8 font-mono text-xs uppercase"
              />
            </div>
            {appliedVoucher ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-white"
                onClick={() => {
                  setAppliedVoucher(null);
                  setVoucherInput("");
                  setVoucherError(null);
                }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </Button>
            ) : (
              <Button
                type="button"
                variant="outline"
                size="sm"
                className="h-9 bg-white text-xs"
                onClick={handleApplyVoucher}
                disabled={cart.length === 0}
              >
                Pakai
              </Button>
            )}
          </div>
          {voucherError ? (
            <p className="text-[11px] font-medium text-destructive">
              {voucherError}
            </p>
          ) : appliedVoucher && !isVoucherEligible ? (
            <p className="text-[11px] font-medium text-[var(--warning)]">
              Min. belanja {formatRupiah(appliedVoucher.minPurchase ?? 0)}{" "}
              belum terpenuhi, voucher tidak dihitung.
            </p>
          ) : null}
        </div>

        {/* Ringkasan Angka */}
        <div className="space-y-1 border-t border-border pt-2.5 text-xs font-mono tabular-nums">
          <div className="flex justify-between text-muted-foreground">
            <span className="font-sans">Subtotal</span>
            <span>{formatRupiah(normalSubtotal)}</span>
          </div>
          {itemAndBundleDiscount > 0 ? (
            <div className="flex justify-between text-[var(--success)]">
              <span className="font-sans">Hemat Bundling / Diskon Produk</span>
              <span>-{formatRupiah(itemAndBundleDiscount)}</span>
            </div>
          ) : null}
          {voucherDiscount > 0 ? (
            <div className="flex justify-between text-[var(--success)]">
              <span className="font-sans">
                Voucher ({appliedVoucher?.code})
              </span>
              <span>-{formatRupiah(voucherDiscount)}</span>
            </div>
          ) : null}
          <div className="flex justify-between pt-1 text-base font-bold text-foreground">
            <span className="font-sans">Total Bayar</span>
            <span className="text-lg">{formatRupiah(grandTotal)}</span>
          </div>
        </div>

        {/* Pemilih Metode Pembayaran: Tunai | QRIS */}
        <div className="border-t border-border pt-2.5 space-y-2.5">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-muted-foreground">
              Metode Pembayaran
            </span>
          </div>
          <Tabs
            value={paymentMethod}
            onValueChange={(val) => {
              if (val === "cash" || val === "qris") setPaymentMethod(val);
            }}
            className="w-full"
          >
            <TabsList className="grid w-full grid-cols-2 border border-border bg-white p-0.5">
              <TabsTrigger value="cash" className="text-xs font-semibold">
                <Banknote className="mr-1.5 h-3.5 w-3.5" />
                Tunai
              </TabsTrigger>
              <TabsTrigger value="qris" className="text-xs font-semibold">
                <QrCode className="mr-1.5 h-3.5 w-3.5" />
                QRIS
              </TabsTrigger>
            </TabsList>
          </Tabs>

          {paymentMethod === "cash" ? (
            <>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-medium text-muted-foreground">
                  Tunai Diterima
                </span>
                <div className="relative w-44">
                  <span className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                    Rp
                  </span>
                  <Input
                    type="number"
                    min={0}
                    placeholder="0"
                    value={cashInput}
                    onChange={(e) => setCashInput(e.target.value)}
                    className="h-9 bg-white pl-8 text-right font-mono text-sm font-semibold tabular-nums"
                  />
                </div>
              </div>

              {/* Quick Cash Chips */}
              <div className="grid grid-cols-4 gap-1.5">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="h-8 bg-white px-1 text-[11px] font-medium"
                  onClick={() => setCashInput(String(grandTotal))}
                  disabled={grandTotal === 0}
                >
                  Uang Pas
                </Button>
                {[20000, 50000, 100000].map((amt) => (
                  <Button
                    key={amt}
                    type="button"
                    variant="outline"
                    size="sm"
                    className="h-8 bg-white px-1 font-mono text-[11px] tabular-nums"
                    onClick={() => setCashInput(String(amt))}
                  >
                    {amt / 1000}rb
                  </Button>
                ))}
              </div>

              {/* Kembalian */}
              {cart.length > 0 && cashInput !== "" ? (
                <div className="flex items-center justify-between rounded-md bg-white px-3 py-1.5 border border-border text-xs font-mono tabular-nums">
                  <span className="font-sans text-muted-foreground">
                    Kembalian
                  </span>
                  {change >= 0 ? (
                    <span className="font-bold text-[var(--success)]">
                      {formatRupiah(change)}
                    </span>
                  ) : (
                    <span className="font-semibold text-destructive">
                      Kurang {formatRupiah(Math.abs(change))}
                    </span>
                  )}
                </div>
              ) : null}

              <Button
                type="button"
                size="lg"
                className="h-12 w-full text-sm font-semibold"
                disabled={!isCashValid}
                onClick={() => handleCheckout("cash")}
              >
                <Printer className="mr-2 h-4 w-4" />
                Simpan &amp; Cetak Struk
              </Button>
            </>
          ) : (
            <Button
              type="button"
              size="lg"
              className="h-12 w-full text-sm font-semibold"
              disabled={cart.length === 0 || isShiftClosed}
              onClick={() => setQrisModalOpen(true)}
            >
              <QrCode className="mr-2 h-4 w-4" />
              Tampilkan QRIS &amp; Bayar
            </Button>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <BatiShell
      headerCenter={
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Cari produk atau paket..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="h-9 bg-secondary/60 pl-9 text-sm"
          />
        </div>
      }
    >
      {/* Workspace Split: Kiri Katalog, Kanan Keranjang */}
      <div className="grid grid-cols-1 lg:grid-cols-12 lg:h-[calc(100vh-3.5rem)]">
        {/* Panel Kiri: Katalog Produk & Bundling */}
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col bg-secondary/30 p-4 pb-24 lg:pb-4 lg:overflow-y-auto">
          {isShiftClosed ? (
            <div className="mb-4 flex flex-col gap-3 rounded-lg border border-[var(--warning)]/40 bg-[var(--warning-soft)] p-3.5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5 text-xs text-[var(--warning)]">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <div>
                  <p className="font-semibold">Shift kasir sedang tertutup</p>
                  <p className="opacity-90">
                    Buka shift baru terlebih dahulu agar transaksi tercatat ke
                    rekap shift.
                  </p>
                </div>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={handleRequestOpenShift}
                className="shrink-0"
              >
                <Play className="mr-1.5 h-3.5 w-3.5" />
                Buka Shift Baru
              </Button>
            </div>
          ) : null}

          <Tabs
            value={catalogTab}
            onValueChange={setCatalogTab}
            className="w-full"
          >
            <div className="mb-4 flex items-center justify-between gap-3">
              <TabsList>
                <TabsTrigger value="products">
                  Semua Produk ({products.length})
                </TabsTrigger>
                <TabsTrigger value="bundling">
                  <Layers className="mr-1.5 h-3.5 w-3.5" />
                  Paket Bundling ({activeBundles.length})
                </TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="products" className="mt-0 space-y-3">
              {/* Bar Filter Kategori Produk (Sinkron dengan Stok) */}
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedCategory("all")}
                  className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                    selectedCategory === "all"
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border bg-card text-foreground hover:bg-accent"
                  }`}
                >
                  Semua
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                      selectedCategory === cat
                        ? "border-primary bg-primary text-primary-foreground"
                        : "border-border bg-card text-foreground hover:bg-accent"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {filteredProducts.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background py-16 text-center">
                  <PackageOpen className="mb-2 h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm font-medium">Produk tidak ditemukan</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Coba kata kunci lain atau tambah produk baru di menu Edit
                    Harga.
                  </p>
                  <Link href="/harga" className="mt-3">
                    <Button variant="outline" size="sm">
                      Kelola Produk
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
                  {filteredProducts.map((product) => {
                    const isOut = product.stock <= 0;
                    const isLow = product.stock > 0 && product.stock <= 5;
                    const { finalPrice, promoLabel } =
                      getProductPromoPrice(product);

                    return (
                      <button
                        key={product.id}
                        type="button"
                        disabled={isOut}
                        onClick={() => addProductToCart(product)}
                        className={`group flex min-h-[116px] flex-col justify-between rounded-lg border border-border bg-card p-3.5 text-left transition-all active:scale-[0.98] ${
                          isOut
                            ? "cursor-not-allowed opacity-50"
                            : "hover:border-foreground/40"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex items-start justify-between gap-1.5">
                            <span className="line-clamp-2 text-sm font-medium leading-snug">
                              {product.name}
                            </span>
                            {promoLabel ? (
                              <Badge
                                variant="outline"
                                className="shrink-0 border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] px-1.5 py-0 font-mono text-[10px] text-[var(--brand-gold)]"
                              >
                                {promoLabel}
                              </Badge>
                            ) : null}
                          </div>
                          <p className="text-[11px] text-muted-foreground">
                            {product.category?.trim() || fallbackCategory}
                          </p>
                        </div>

                        <div className="mt-3 space-y-1">
                          <div className="flex items-baseline gap-1.5 font-mono tabular-nums">
                            <span className="text-sm font-bold text-foreground">
                              {formatRupiah(finalPrice)}
                            </span>
                            {finalPrice < product.price ? (
                              <span className="text-[11px] text-muted-foreground line-through">
                                {formatRupiah(product.price)}
                              </span>
                            ) : null}
                          </div>

                          <div className="flex items-center justify-between text-[11px]">
                            {isOut ? (
                              <span className="font-semibold text-destructive">
                                Habis
                              </span>
                            ) : isLow ? (
                              <span className="font-mono font-medium text-[var(--warning)] tabular-nums">
                                Sisa {product.stock}
                              </span>
                            ) : (
                              <span className="font-mono text-muted-foreground tabular-nums">
                                Stok {product.stock}
                              </span>
                            )}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </TabsContent>

            <TabsContent value="bundling" className="mt-0">
              {filteredBundles.length === 0 ? (
                <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-background py-16 text-center">
                  <Layers className="mb-2 h-8 w-8 text-muted-foreground/50" />
                  <p className="text-sm font-medium">
                    Belum ada paket bundling aktif
                  </p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Buat paket hemat di menu Atur Promo.
                  </p>
                  <Link href="/promo" className="mt-3">
                    <Button variant="outline" size="sm">
                      Atur Promo
                    </Button>
                  </Link>
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {filteredBundles.map((bundle) => {
                    const { maxSets, normalTotal } =
                      getBundleStockAndNormalPrice(bundle);
                    const isOut = maxSets <= 0;
                    return (
                      <button
                        key={bundle.id}
                        type="button"
                        disabled={isOut}
                        onClick={() => addBundleToCart(bundle)}
                        className={`flex flex-col justify-between rounded-lg border border-border bg-card p-4 text-left transition-all active:scale-[0.98] ${
                          isOut
                            ? "cursor-not-allowed opacity-50"
                            : "hover:border-foreground/40"
                        }`}
                      >
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-semibold">
                              {bundle.name}
                            </span>
                            <Badge
                              variant="outline"
                              className="border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] text-[10px]"
                            >
                              Bundling
                            </Badge>
                          </div>
                          <p className="mt-1.5 text-xs text-muted-foreground">
                            {(bundle.bundleItems ?? [])
                              .map((ci) => {
                                const p = products.find(
                                  (pr) => pr.id === ci.productId
                                );
                                return `${ci.qty}x ${p?.name ?? "Produk"}`;
                              })
                              .join(" + ")}
                          </p>
                        </div>

                        <div className="mt-4 flex items-end justify-between">
                          <div className="font-mono tabular-nums">
                            <span className="text-sm font-bold">
                              {formatRupiah(bundle.bundlePrice ?? normalTotal)}
                            </span>
                            {normalTotal > (bundle.bundlePrice ?? normalTotal) ? (
                              <span className="ml-2 text-xs text-muted-foreground line-through">
                                {formatRupiah(normalTotal)}
                              </span>
                            ) : null}
                          </div>
                          <span
                            className={`font-mono text-[11px] tabular-nums ${
                              isOut ? "text-destructive font-semibold" : "text-muted-foreground"
                            }`}
                          >
                            {isOut ? "Stok kurang" : `Tersedia ${maxSets}`}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* Panel Kanan: Keranjang Desktop / Tablet Landscape */}
        <aside className="hidden lg:col-span-5 xl:col-span-4 lg:flex lg:flex-col lg:border-l lg:border-border lg:h-[calc(100vh-3.5rem)]">
          {renderCartPanel()}
        </aside>
      </div>

      {/* Mobile / Tablet Portrait: Sticky Bottom Bar + Sheet Keranjang */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background p-3 lg:hidden">
        <Button
          type="button"
          size="lg"
          className="h-12 w-full justify-between px-4"
          onClick={() => setMobileCartOpen(true)}
        >
          <span className="flex items-center gap-2 text-sm font-semibold">
            <ShoppingBag className="h-4 w-4" />
            <span>{cartItemCount} Item</span>
          </span>
          <span className="font-mono text-sm font-bold tabular-nums">
            {formatRupiah(grandTotal)} · Bayar
          </span>
        </Button>
        <Sheet open={mobileCartOpen} onOpenChange={setMobileCartOpen}>
          <SheetContent
            side="bottom"
            className="h-[88vh] p-0 flex flex-col rounded-t-xl"
          >
            <SheetHeader className="border-b border-border px-4 py-3 text-left">
              <SheetTitle className="text-base">Keranjang Pesanan</SheetTitle>
            </SheetHeader>
            <div className="flex-1 overflow-hidden">{renderCartPanel()}</div>
          </SheetContent>
        </Sheet>
      </div>

      {/* Command Dialog: Pilih Member */}
      <Dialog open={memberPickerOpen} onOpenChange={setMemberPickerOpen}>
        <DialogContent className="p-0 sm:max-w-[420px]">
          <Command>
            <CommandInput placeholder="Cari nama atau nomor WA member..." />
            <CommandList>
              <CommandEmpty>Member tidak ditemukan.</CommandEmpty>
              <CommandGroup heading="Daftar Member">
                {members.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={`${m.name} ${m.phone}`}
                    onSelect={() => {
                      setSelectedMember(m);
                      setMemberPickerOpen(false);
                    }}
                    className="flex items-center justify-between py-2.5"
                  >
                    <div>
                      <p className="text-sm font-medium">{m.name}</p>
                      <p className="font-mono text-xs text-muted-foreground tabular-nums">
                        {m.phone}
                      </p>
                    </div>
                    {m.isVerified ? (
                      <Badge
                        variant="outline"
                        className="border-[var(--success)]/30 bg-[var(--success-soft)] text-[var(--success)] text-[10px]"
                      >
                        Terverifikasi
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="text-[10px]">
                        Belum Verifikasi
                      </Badge>
                    )}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>

      {/* Dialog Tambah Member Langsung dari POS */}
      <MemberOtpDialog
        open={newMemberOpen}
        onOpenChange={setNewMemberOpen}
        onSuccess={(member) => setSelectedMember(member)}
      />

      {/* Dialog Pembayaran QRIS (Layar Besar + Overlay Blur) */}
      <Dialog open={qrisModalOpen} onOpenChange={setQrisModalOpen}>
        <DialogContent
          overlayClassName="backdrop-blur-md bg-black/40"
          className="sm:max-w-[460px] p-6"
        >
          <DialogHeader className="text-center sm:text-center">
            <DialogTitle className="text-base font-semibold text-muted-foreground">
              Total Pembayaran QRIS
            </DialogTitle>
            <div className="pt-1 font-mono text-3xl font-bold tracking-tight text-foreground tabular-nums">
              {formatRupiah(grandTotal)}
            </div>
          </DialogHeader>

          <div className="my-2 flex flex-col items-center justify-center">
            {storeProfile?.qrisImageBase64 ? (
              <div className="w-full max-w-[280px] rounded-lg border border-border bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={storeProfile.qrisImageBase64}
                  alt="QR Code QRIS Toko"
                  className="aspect-square w-full object-contain"
                />
              </div>
            ) : (
              <div className="flex w-full flex-col items-center rounded-lg border border-dashed border-border bg-secondary/50 px-6 py-8 text-center">
                <QrCode className="mb-2 h-10 w-10 text-muted-foreground/60" />
                <p className="text-sm font-semibold">
                  Foto QRIS belum diunggah
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Unggah gambar QR Code QRIS toko Anda di menu Pengaturan agar
                  pelanggan bisa langsung scan dari layar ini.
                </p>
                <Link
                  href="/pengaturan"
                  onClick={() => setQrisModalOpen(false)}
                  className="mt-3"
                >
                  <Button variant="outline" size="sm">
                    Unggah QRIS di Pengaturan
                  </Button>
                </Link>
              </div>
            )}

            <div className="mt-4 flex items-start gap-2 rounded-md border border-[var(--warning)]/30 bg-[var(--warning-soft)] px-3 py-2 text-xs text-[var(--warning)]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>
                Pastikan pembayaran sudah masuk (cek mutasi / soundbox QRIS)
                sebelum konfirmasi.
              </span>
            </div>
          </div>

          <DialogFooter className="flex-col gap-2 sm:flex-row">
            <Button
              type="button"
              variant="outline"
              className="flex-1 h-11"
              onClick={() => setQrisModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="button"
              className="flex-1 h-11 font-semibold"
              onClick={() => handleCheckout("qris")}
            >
              <CheckCircle2 className="mr-2 h-4 w-4" />
              Sudah Dibayar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Dialog Struk Setelah Checkout */}
      <Dialog
        open={Boolean(receiptTrx)}
        onOpenChange={(open) => {
          if (!open) setReceiptTrx(null);
        }}
      >
        <DialogContent className="sm:max-w-[400px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-[var(--success)]" />
              Transaksi Berhasil
            </DialogTitle>
            <DialogDescription>
              Stok produk otomatis terpotong. Siap cetak atau kirim via WA.
            </DialogDescription>
          </DialogHeader>

          <div className="flex items-center justify-center gap-2">
            <Button
              type="button"
              variant={paperWidth === "58mm" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaperWidth("58mm")}
              className="h-7 text-xs font-mono"
            >
              58mm
            </Button>
            <Button
              type="button"
              variant={paperWidth === "80mm" ? "default" : "outline"}
              size="sm"
              onClick={() => setPaperWidth("80mm")}
              className="h-7 text-xs font-mono"
            >
              80mm
            </Button>
          </div>

          {receiptTrx ? (
            <div className="max-h-[50vh] overflow-y-auto rounded-md bg-secondary p-3">
              <ThermalReceipt
                storeName={storeProfile?.name || "Kedai Bati"}
                address={storeProfile?.address}
                contact={storeProfile?.contact}
                logoBase64={storeProfile?.logoBase64}
                transaction={receiptTrx}
                paperWidth={paperWidth}
              />
            </div>
          ) : null}

          <DialogFooter className="flex-col gap-2 sm:flex-col">
            <div className="flex w-full gap-2">
              <Button
                type="button"
                className="flex-1"
                onClick={() => window.print()}
              >
                <Printer className="mr-2 h-4 w-4" />
                Print Struk
              </Button>
              {settings.enableMember ? (
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={handleSendWaReceipt}
                >
                  <MessageCircle className="mr-2 h-4 w-4 text-[var(--success)]" />
                  Kirim ke WA
                </Button>
              ) : null}
            </div>
            <Button
              type="button"
              variant="ghost"
              className="w-full"
              onClick={() => setReceiptTrx(null)}
            >
              Transaksi Baru
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      {/* Dialog Verifikasi Sandi Shift dari POS */}
      <PinVerifyDialog
        open={shiftPinOpen}
        onOpenChange={setShiftPinOpen}
        pinType="shift"
        title="Masukkan Sandi Shift"
        description="Sandi Shift diperlukan untuk membuka sesi kasir baru."
        onVerified={() => {
          void handleOpenShiftFromPos();
        }}
      />
    </BatiShell>
  );
}
