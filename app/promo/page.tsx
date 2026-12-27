"use client";

import React, { useMemo, useState } from "react";
import {
  Layers,
  Minus,
  Pencil,
  Percent,
  Plus,
  Search,
  Tag,
  Ticket,
  Trash2,
} from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useBati } from "@/lib/bati-store";
import { formatRupiah } from "@/lib/format";
import type { Promo } from "@/lib/types";
import { toast } from "sonner";

export default function PromoPage() {
  const { products, promos, addPromo, updatePromo, togglePromo, deletePromo } =
    useBati();

  const [activeTab, setActiveTab] = useState("item_discount");
  const [deleteTarget, setDeleteTarget] = useState<Promo | null>(null);

  // Tab 1: Diskon Barang
  const [editingItemId, setEditingItemId] = useState<number | null>(null);
  const [itemPromoName, setItemPromoName] = useState("");
  const [itemDiscountType, setItemDiscountType] = useState<"percent" | "fixed">(
    "fixed"
  );
  const [itemDiscountValue, setItemDiscountValue] = useState("");
  const [selectedProdIds, setSelectedProdIds] = useState<number[]>([]);

  // Tab 2: Paket Bundling
  const [editingBundleId, setEditingBundleId] = useState<number | null>(null);
  const [bundleName, setBundleName] = useState("");
  const [bundlePrice, setBundlePrice] = useState("");
  const [bundleSearch, setBundleSearch] = useState("");
  const [bundleItems, setBundleItems] = useState<
    Array<{ productId: number; qty: number }>
  >([]);

  // Tab 3: Voucher
  const [editingVoucherId, setEditingVoucherId] = useState<number | null>(null);
  const [voucherName, setVoucherName] = useState("");
  const [voucherCode, setVoucherCode] = useState("");
  const [voucherType, setVoucherType] = useState<"percent" | "fixed">(
    "percent"
  );
  const [voucherValue, setVoucherValue] = useState("");
  const [voucherMinPurchase, setVoucherMinPurchase] = useState("");

  const toggleProductSelection = (id: number) => {
    setSelectedProdIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const resetItemForm = () => {
    setEditingItemId(null);
    setItemPromoName("");
    setItemDiscountType("fixed");
    setItemDiscountValue("");
    setSelectedProdIds([]);
  };

  const handleSaveItemDiscount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!itemPromoName.trim() || selectedProdIds.length === 0) {
      toast.error("Isi nama promo dan pilih minimal 1 produk.");
      return;
    }
    const val = Math.max(1, parseInt(itemDiscountValue || "0", 10) || 0);
    if (editingItemId) {
      await updatePromo(editingItemId, {
        name: itemPromoName.trim(),
        discountType: itemDiscountType,
        discountValue: val,
        targetProductIds: selectedProdIds,
      });
      toast.success("Promo harga barang diperbarui.");
    } else {
      await addPromo({
        type: "item_discount",
        name: itemPromoName.trim(),
        discountType: itemDiscountType,
        discountValue: val,
        targetProductIds: selectedProdIds,
        isActive: true,
      });
      toast.success("Promo harga barang ditambahkan.");
    }
    resetItemForm();
  };

  const filteredBundleProducts = useMemo(() => {
    const q = bundleSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter((p) => p.name.toLowerCase().includes(q));
  }, [products, bundleSearch]);

  const bundleNormalTotal = useMemo(
    () =>
      bundleItems.reduce((sum, ci) => {
        const prod = products.find((p) => p.id === ci.productId);
        return sum + (prod ? prod.price * ci.qty : 0);
      }, 0),
    [bundleItems, products]
  );

  const bundlePriceNum = Math.max(0, parseInt(bundlePrice || "0", 10) || 0);
  const bundleSavings = bundleNormalTotal - bundlePriceNum;

  const toggleBundleProduct = (productId: number, checked: boolean) => {
    setBundleItems((prev) => {
      if (checked) {
        if (prev.some((i) => i.productId === productId)) return prev;
        return [...prev, { productId, qty: 1 }];
      }
      return prev.filter((i) => i.productId !== productId);
    });
  };

  const updateBundleItemQty = (productId: number, delta: number) => {
    setBundleItems((prev) =>
      prev
        .map((i) =>
          i.productId === productId ? { ...i, qty: i.qty + delta } : i
        )
        .filter((i) => i.qty > 0)
    );
  };

  const resetBundleForm = () => {
    setEditingBundleId(null);
    setBundleName("");
    setBundlePrice("");
    setBundleSearch("");
    setBundleItems([]);
  };

  const handleSaveBundle = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!bundleName.trim() || bundleItems.length === 0) {
      toast.error("Isi nama paket dan pilih minimal 1 produk komponen.");
      return;
    }
    if (editingBundleId) {
      await updatePromo(editingBundleId, {
        name: bundleName.trim(),
        bundlePrice: bundlePriceNum,
        bundleItems,
      });
      toast.success("Paket bundling diperbarui.");
    } else {
      await addPromo({
        type: "bundling",
        name: bundleName.trim(),
        bundlePrice: bundlePriceNum,
        bundleItems,
        isActive: true,
      });
      toast.success("Paket bundling ditambahkan.");
    }
    resetBundleForm();
  };

  const resetVoucherForm = () => {
    setEditingVoucherId(null);
    setVoucherName("");
    setVoucherCode("");
    setVoucherType("percent");
    setVoucherValue("");
    setVoucherMinPurchase("");
  };

  const handleSaveVoucher = async (e: React.FormEvent) => {
    e.preventDefault();
    const code = voucherCode.trim().toUpperCase();
    if (!code || !voucherValue) {
      toast.error("Kode voucher dan nilai potongan wajib diisi.");
      return;
    }
    const duplicate = promos.some(
      (p) =>
        p.type === "voucher" &&
        p.id !== editingVoucherId &&
        p.code?.toUpperCase() === code
    );
    if (duplicate) {
      toast.error(`Kode voucher ${code} sudah digunakan.`);
      return;
    }

    const val = Math.max(1, parseInt(voucherValue, 10) || 0);
    const minP = Math.max(0, parseInt(voucherMinPurchase || "0", 10) || 0);

    if (editingVoucherId) {
      await updatePromo(editingVoucherId, {
        name: voucherName.trim() || `Voucher ${code}`,
        code,
        discountType: voucherType,
        discountValue: val,
        minPurchase: minP,
      });
      toast.success(`Voucher ${code} diperbarui.`);
    } else {
      await addPromo({
        type: "voucher",
        name: voucherName.trim() || `Voucher ${code}`,
        code,
        discountType: voucherType,
        discountValue: val,
        minPurchase: minP,
        isActive: true,
      });
      toast.success(`Voucher ${code} dibuat.`);
    }
    resetVoucherForm();
  };

  const startEditPromo = (promo: Promo) => {
    setActiveTab(promo.type);
    if (promo.type === "item_discount") {
      setEditingItemId(promo.id);
      setItemPromoName(promo.name);
      setItemDiscountType(promo.discountType ?? "fixed");
      setItemDiscountValue(String(promo.discountValue ?? ""));
      setSelectedProdIds(promo.targetProductIds ?? []);
    } else if (promo.type === "bundling") {
      setEditingBundleId(promo.id);
      setBundleName(promo.name);
      setBundlePrice(String(promo.bundlePrice ?? ""));
      setBundleItems(promo.bundleItems ?? []);
    } else {
      setEditingVoucherId(promo.id);
      setVoucherName(promo.name);
      setVoucherCode(promo.code ?? "");
      setVoucherType(promo.discountType ?? "percent");
      setVoucherValue(String(promo.discountValue ?? ""));
      setVoucherMinPurchase(String(promo.minPurchase ?? ""));
    }
  };

  const itemPromos = promos.filter((p) => p.type === "item_discount");
  const bundlePromos = promos.filter((p) => p.type === "bundling");
  const voucherPromos = promos.filter((p) => p.type === "voucher");

  return (
    <BatiShell title="Atur Promo">
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
        <div>
          <h1 className="text-xl font-bold tracking-tight">Atur Promo</h1>
          <p className="text-sm text-muted-foreground">
            Kelola diskon harga barang, paket bundling, dan kode voucher kasir.
          </p>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 sm:w-auto sm:inline-grid">
            <TabsTrigger value="item_discount">
              <Tag className="mr-1.5 h-3.5 w-3.5" />
              Diskon Barang
            </TabsTrigger>
            <TabsTrigger value="bundling">
              <Layers className="mr-1.5 h-3.5 w-3.5" />
              Bundling
            </TabsTrigger>
            <TabsTrigger value="voucher">
              <Ticket className="mr-1.5 h-3.5 w-3.5" />
              Voucher
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Diskon Barang */}
          <TabsContent value="item_discount" className="mt-4 space-y-5">
            <form
              onSubmit={handleSaveItemDiscount}
              className="rounded-lg border border-border bg-secondary p-4 space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <div className="space-y-1.5">
                  <Label>Nama Promo</Label>
                  <Input
                    placeholder="Contoh: Diskon Sore"
                    value={itemPromoName}
                    onChange={(e) => setItemPromoName(e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tipe Potongan</Label>
                  <Select
                    value={itemDiscountType}
                    onValueChange={(v) => {
                      if (v === "percent" || v === "fixed")
                        setItemDiscountType(v);
                    }}
                  >
                    <SelectTrigger className="bg-white w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="fixed">Nominal (Rp)</SelectItem>
                      <SelectItem value="percent">Persentase (%)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>
                    Nilai Potongan (
                    {itemDiscountType === "percent" ? "%" : "Rp"})
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    placeholder={itemDiscountType === "percent" ? "10" : "3000"}
                    value={itemDiscountValue}
                    onChange={(e) => setItemDiscountValue(e.target.value)}
                    className="bg-white font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Pilih Produk Target</Label>
                <div className="flex flex-wrap gap-2">
                  {products.map((p) => {
                    const active = selectedProdIds.includes(p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => toggleProductSelection(p.id)}
                        className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors ${
                          active
                            ? "border-primary bg-primary text-primary-foreground"
                            : "border-border bg-white text-foreground hover:bg-accent"
                        }`}
                      >
                        {p.name}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit">
                  <Plus className="mr-1.5 h-4 w-4" />
                  {editingItemId ? "Simpan Perubahan" : "Simpan Promo Barang"}
                </Button>
                {editingItemId ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="bg-white"
                    onClick={resetItemForm}
                  >
                    Batal Edit
                  </Button>
                ) : null}
              </div>
            </form>

            <div className="space-y-2">
              {itemPromos.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  Belum ada promo harga barang.
                </p>
              ) : (
                itemPromos.map((promo) => (
                  <div
                    key={promo.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">
                          {promo.name}
                        </span>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs border-[var(--brand-gold-border)] bg-[var(--brand-gold-soft)] text-[var(--brand-gold)]"
                        >
                          {promo.discountType === "percent"
                            ? `-${promo.discountValue}%`
                            : `-${formatRupiah(promo.discountValue ?? 0)}`}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        Produk:{" "}
                        {(promo.targetProductIds ?? [])
                          .map(
                            (id) =>
                              products.find((p) => p.id === id)?.name ?? `#${id}`
                          )
                          .join(", ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={promo.isActive}
                        onCheckedChange={() => togglePromo(promo.id)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${promo.name}`}
                        onClick={() => startEditPromo(promo)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${promo.name}`}
                        onClick={() => setDeleteTarget(promo)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* TAB 2: Paket Bundling */}
          <TabsContent value="bundling" className="mt-4 space-y-5">
            <form
              onSubmit={handleSaveBundle}
              className="rounded-lg border border-border bg-secondary p-4 space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="space-y-1.5">
                  <Label>Nama Paket Bundling</Label>
                  <Input
                    placeholder="Contoh: Paket Kopi + Roti"
                    value={bundleName}
                    onChange={(e) => setBundleName(e.target.value)}
                    className="bg-white"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Harga Paket Khusus (Rp)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="28000"
                    value={bundlePrice}
                    onChange={(e) => setBundlePrice(e.target.value)}
                    className="bg-white font-mono tabular-nums"
                  />
                </div>
              </div>

              <div className="space-y-2.5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <Label>Pilih Produk Penyusun Paket</Label>
                  <div className="relative w-full sm:w-64">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      placeholder="Cari produk..."
                      value={bundleSearch}
                      onChange={(e) => setBundleSearch(e.target.value)}
                      className="h-8 bg-white pl-8 text-xs"
                    />
                  </div>
                </div>

                <div className="max-h-60 overflow-y-auto rounded-md border border-border bg-white divide-y divide-border">
                  {filteredBundleProducts.length === 0 ? (
                    <p className="py-6 text-center text-xs text-muted-foreground">
                      Produk tidak ditemukan.
                    </p>
                  ) : (
                    filteredBundleProducts.map((p) => {
                      const entry = bundleItems.find(
                        (i) => i.productId === p.id
                      );
                      const isChecked = Boolean(entry);
                      return (
                        <div
                          key={p.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-secondary/40"
                        >
                          <label className="flex flex-1 cursor-pointer items-center gap-3 min-w-0">
                            <Checkbox
                              checked={isChecked}
                              onCheckedChange={(checked) =>
                                toggleBundleProduct(p.id, Boolean(checked))
                              }
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium">
                                {p.name}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                Harga normal: {formatRupiah(p.price)}
                              </p>
                            </div>
                          </label>

                          {isChecked && entry ? (
                            <div className="flex items-center rounded-md border border-border bg-white shrink-0">
                              <button
                                type="button"
                                aria-label={`Kurangi ${p.name}`}
                                onClick={() => updateBundleItemQty(p.id, -1)}
                                className="flex h-8 w-8 items-center justify-center hover:bg-accent"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-8 text-center font-mono text-xs font-semibold tabular-nums">
                                {entry.qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Tambah ${p.name}`}
                                onClick={() => updateBundleItemQty(p.id, 1)}
                                className="flex h-8 w-8 items-center justify-center hover:bg-accent"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ) : null}
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Ringkasan Otomatis Bundling */}
                <div className="rounded-md border border-border bg-white p-3 space-y-1 text-xs font-mono tabular-nums">
                  <div className="flex justify-between text-muted-foreground">
                    <span className="font-sans">Total Harga Normal</span>
                    <span>{formatRupiah(bundleNormalTotal)}</span>
                  </div>
                  <div className="flex justify-between text-muted-foreground">
                    <span className="font-sans">Harga Paket Khusus</span>
                    <span className="font-semibold text-foreground">
                      {formatRupiah(bundlePriceNum)}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-border pt-1.5 font-semibold">
                    <span className="font-sans">Estimasi Hemat</span>
                    {bundleSavings > 0 ? (
                      <span className="text-[var(--success)]">
                        Hemat {formatRupiah(bundleSavings)}
                      </span>
                    ) : bundleItems.length > 0 && bundlePrice !== "" ? (
                      <span className="text-destructive">
                        Lebih mahal {formatRupiah(Math.abs(bundleSavings))}
                      </span>
                    ) : (
                      <span className="text-muted-foreground">Rp 0</span>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button type="submit">
                  <Plus className="mr-1.5 h-4 w-4" />
                  {editingBundleId ? "Simpan Perubahan" : "Simpan Paket Bundling"}
                </Button>
                {editingBundleId ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="bg-white"
                    onClick={resetBundleForm}
                  >
                    Batal Edit
                  </Button>
                ) : null}
              </div>
            </form>

            <div className="space-y-2">
              {bundlePromos.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  Belum ada paket bundling.
                </p>
              ) : (
                bundlePromos.map((bundle) => (
                  <div
                    key={bundle.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-sm">
                          {bundle.name}
                        </span>
                        <Badge
                          variant="outline"
                          className="font-mono text-xs tabular-nums"
                        >
                          {formatRupiah(bundle.bundlePrice ?? 0)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {(bundle.bundleItems ?? [])
                          .map((ci) => {
                            const prod = products.find(
                              (p) => p.id === ci.productId
                            );
                            return `${ci.qty}x ${prod?.name ?? "Produk"}`;
                          })
                          .join(" + ")}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={bundle.isActive}
                        onCheckedChange={() => togglePromo(bundle.id)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${bundle.name}`}
                        onClick={() => startEditPromo(bundle)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${bundle.name}`}
                        onClick={() => setDeleteTarget(bundle)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>

          {/* TAB 3: Voucher */}
          <TabsContent value="voucher" className="mt-4 space-y-5">
            <form
              onSubmit={handleSaveVoucher}
              className="rounded-lg border border-border bg-secondary p-4 space-y-4"
            >
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <div className="space-y-1.5">
                  <Label>Kode Voucher</Label>
                  <Input
                    placeholder="HEMAT10"
                    value={voucherCode}
                    onChange={(e) =>
                      setVoucherCode(e.target.value.toUpperCase())
                    }
                    className="bg-white font-mono uppercase"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Tipe Potongan</Label>
                  <Select
                    value={voucherType}
                    onValueChange={(v) => {
                      if (v === "percent" || v === "fixed") setVoucherType(v);
                    }}
                  >
                    <SelectTrigger className="bg-white w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="percent">Persentase (%)</SelectItem>
                      <SelectItem value="fixed">Nominal (Rp)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>
                    Nilai ({voucherType === "percent" ? "%" : "Rp"})
                  </Label>
                  <Input
                    type="number"
                    min={1}
                    placeholder={voucherType === "percent" ? "10" : "5000"}
                    value={voucherValue}
                    onChange={(e) => setVoucherValue(e.target.value)}
                    className="bg-white font-mono tabular-nums"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label>Min. Belanja (Rp)</Label>
                  <Input
                    type="number"
                    min={0}
                    placeholder="30000"
                    value={voucherMinPurchase}
                    onChange={(e) => setVoucherMinPurchase(e.target.value)}
                    className="bg-white font-mono tabular-nums"
                  />
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button type="submit">
                  <Percent className="mr-1.5 h-4 w-4" />
                  {editingVoucherId ? "Simpan Perubahan" : "Simpan Voucher"}
                </Button>
                {editingVoucherId ? (
                  <Button
                    type="button"
                    variant="outline"
                    className="bg-white"
                    onClick={resetVoucherForm}
                  >
                    Batal Edit
                  </Button>
                ) : null}
              </div>
            </form>

            <div className="space-y-2">
              {voucherPromos.length === 0 ? (
                <p className="rounded-lg border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  Belum ada kode voucher.
                </p>
              ) : (
                voucherPromos.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-4 rounded-lg border border-border bg-card p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded border border-border bg-secondary px-2 py-0.5 font-mono text-xs font-bold">
                          {v.code}
                        </span>
                        <span className="text-sm font-medium">{v.name}</span>
                      </div>
                      <p className="mt-1 font-mono text-xs text-muted-foreground tabular-nums">
                        Potongan:{" "}
                        {v.discountType === "percent"
                          ? `${v.discountValue}%`
                          : formatRupiah(v.discountValue ?? 0)}
                        {v.minPurchase
                          ? ` · Min. belanja ${formatRupiah(v.minPurchase)}`
                          : ""}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={v.isActive}
                        onCheckedChange={() => togglePromo(v.id)}
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Edit ${v.code}`}
                        onClick={() => startEditPromo(v)}
                        className="text-muted-foreground hover:text-foreground"
                      >
                        <Pencil className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        aria-label={`Hapus ${v.code}`}
                        onClick={() => setDeleteTarget(v)}
                        className="text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>

        <AlertDialog
          open={Boolean(deleteTarget)}
          onOpenChange={(open) => {
            if (!open) setDeleteTarget(null);
          }}
        >
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>Hapus promo ini?</AlertDialogTitle>
              <AlertDialogDescription>
                Promo <strong>{deleteTarget?.name}</strong> akan dihapus
                permanen dan tidak lagi berlaku di kasir.
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>Batal</AlertDialogCancel>
              <AlertDialogAction
                className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                onClick={async () => {
                  if (deleteTarget) {
                    await deletePromo(deleteTarget.id);
                    toast.success(`${deleteTarget.name} dihapus.`);
                    setDeleteTarget(null);
                  }
                }}
              >
                Hapus Promo
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
      </div>
    </BatiShell>
  );
}
