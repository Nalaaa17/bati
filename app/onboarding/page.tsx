"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  ImagePlus,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ThermalReceipt } from "@/components/thermal-receipt";
import { useBati } from "@/lib/bati-store";
import {
  BUSINESS_TYPES,
  CATEGORY_PRESETS,
  type BusinessType,
} from "@/lib/categories";
import { toast } from "sonner";

interface DraftProduct {
  tempId: number;
  name: string;
  category: string;
  stock: number;
  price: number;
}

const STEPS = [
  { num: 1, label: "Profil Usaha" },
  { num: 2, label: "Produk & Stok" },
  { num: 3, label: "Atur Harga" },
];

export default function OnboardingPage() {
  const router = useRouter();
  const { isHydrated, storeProfile, completeOnboarding } = useBati();

  useEffect(() => {
    if (isHydrated && storeProfile) {
      router.replace("/pos");
    }
  }, [isHydrated, storeProfile, router]);

  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1 state
  const [name, setName] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType>("FnB");
  const [address, setAddress] = useState("");
  const [contact, setContact] = useState("");
  const [logoBase64, setLogoBase64] = useState("");
  const [qrisImageBase64, setQrisImageBase64] = useState("");

  // Step 2 state
  const [products, setProducts] = useState<DraftProduct[]>([]);
  const [newProdName, setNewProdName] = useState("");
  const [newProdCategory, setNewProdCategory] = useState<string>(
    CATEGORY_PRESETS.FnB[0]
  );
  const [newProdStock, setNewProdStock] = useState("10");
  const prodNameRef = useRef<HTMLInputElement>(null);

  const categoryOptions = CATEGORY_PRESETS[businessType];

  const ALLOWED_IMAGE_TYPES = new Set([
    "image/png",
    "image/jpeg",
    "image/jpg",
    "image/webp",
  ]);

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran logo maksimal 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setLogoBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleQrisUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
      toast.error("Format gambar harus PNG, JPG, atau WEBP.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      toast.error("Ukuran gambar QRIS maksimal 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setQrisImageBase64(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleAddDraftProduct = (e?: React.FormEvent) => {
    e?.preventDefault();
    const trimmed = newProdName.trim();
    if (!trimmed) {
      toast.error("Nama produk tidak boleh kosong.");
      return;
    }
    const stockNum = Math.max(0, parseInt(newProdStock || "0", 10) || 0);
    setProducts((prev) => [
      ...prev,
      {
        tempId: Date.now() + Math.random(),
        name: trimmed,
        category: newProdCategory || categoryOptions[0],
        stock: stockNum,
        price: 15000,
      },
    ]);
    setNewProdName("");
    setNewProdStock("10");
    prodNameRef.current?.focus();
  };

  const handleNextStep1 = () => {
    if (!name.trim()) {
      toast.error("Nama UMKM / Usaha wajib diisi.");
      return;
    }
    setStep(2);
  };

  const handleNextStep2 = () => {
    if (products.length < 1) {
      toast.error("Tambahkan minimal 1 produk terlebih dahulu.");
      return;
    }
    setStep(3);
  };

  const handleFinish = async () => {
    const hasInvalidPrice = products.some((p) => p.price < 0 || Number.isNaN(p.price));
    if (hasInvalidPrice) {
      toast.error("Periksa kembali harga jual produk.");
      return;
    }
    await completeOnboarding(
      {
        name: name.trim(),
        businessType,
        address: address.trim(),
        contact: contact.trim(),
        logoBase64,
        qrisImageBase64,
      },
      products.map((p) => ({
        name: p.name,
        category: p.category,
        stock: p.stock,
        price: p.price,
      }))
    );
    toast.success("Setup selesai! Selamat berjualan.");
    router.push("/pos");
  };

  if (isHydrated && storeProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background p-6">
        <p className="text-sm text-muted-foreground">
          Toko sudah terdaftar. Mengarahkan ke kasir...
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header + Horizontal Stepper */}
      <header className="border-b border-border bg-background">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-bati.png"
              alt="Bati"
              className="h-8 w-8 rounded-md border border-border object-contain bg-white"
            />
            <span className="font-bold text-sm">Bati</span>
          </Link>

          <nav aria-label="Langkah setup" className="flex items-center gap-2 sm:gap-6">
            {STEPS.map((s) => {
              const isDone = step > s.num;
              const isActive = step === s.num;
              return (
                <div
                  key={s.num}
                  className={`flex items-center gap-2 pb-1 border-b-2 transition-colors ${
                    isActive
                      ? "border-[var(--brand-gold)] text-foreground"
                      : isDone
                      ? "border-foreground text-foreground"
                      : "border-transparent text-muted-foreground"
                  }`}
                >
                  <span
                    className={`flex h-5 w-5 items-center justify-center rounded-sm font-mono text-xs font-semibold ${
                      isDone
                        ? "bg-primary text-primary-foreground"
                        : isActive
                        ? "bg-[var(--brand-gold-soft)] text-[var(--brand-gold)] border border-[var(--brand-gold-border)]"
                        : "bg-secondary text-muted-foreground"
                    }`}
                  >
                    {isDone ? <Check className="h-3 w-3" /> : s.num}
                  </span>
                  <span className="hidden sm:inline text-xs font-semibold">
                    {s.label}
                  </span>
                </div>
              );
            })}
          </nav>

          <span className="font-mono text-xs text-muted-foreground tabular-nums">
            {step}/3
          </span>
        </div>
      </header>

      <main className="flex-1 mx-auto w-full max-w-5xl px-4 py-8 sm:px-6">
        {/* STEP 1: Profil Usaha + Live Preview Struk */}
        {step === 1 ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <h1 className="text-2xl font-bold tracking-tight">
                  Profil UMKM Anda
                </h1>
                <p className="mt-1 text-sm text-muted-foreground">
                  Informasi ini tampil di bagian atas struk pelanggan.
                </p>
              </div>

              <div className="space-y-4 rounded-lg border border-border bg-card p-5">
                <div className="space-y-1.5">
                  <Label htmlFor="store-name">
                    Nama UMKM / Usaha <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="store-name"
                    placeholder="Contoh: Kedai Kopi Nusantara"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>Jenis Usaha</Label>
                    <Select
                      value={businessType}
                      onValueChange={(val) => {
                        if (val === "FnB" || val === "Jasa" || val === "Barang") {
                          setBusinessType(val);
                          setNewProdCategory(CATEGORY_PRESETS[val][0]);
                        }
                      }}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue placeholder="Pilih jenis usaha" />
                      </SelectTrigger>
                      <SelectContent>
                        {BUSINESS_TYPES.map((type) => (
                          <SelectItem key={type} value={type}>
                            {type}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="store-contact">
                      Kontak / No. WhatsApp{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        (Opsional)
                      </span>
                    </Label>
                    <Input
                      id="store-contact"
                      placeholder="0812-3456-7890"
                      className="font-mono tabular-nums"
                      value={contact}
                      onChange={(e) => setContact(e.target.value)}
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="store-address">
                    Alamat Usaha{" "}
                    <span className="text-xs font-normal text-muted-foreground">
                      (Opsional)
                    </span>
                  </Label>
                  <Input
                    id="store-address"
                    placeholder="Jl. Merdeka No. 12, Bandung"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div className="space-y-1.5">
                    <Label>
                      Upload Logo Usaha{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        (Opsional, maks. 2MB)
                      </span>
                    </Label>
                    <div className="flex items-center gap-3">
                      {logoBase64 ? (
                        <div className="relative h-14 w-14 rounded-md border border-border bg-white p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={logoBase64}
                            alt="Preview Logo"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => setLogoBase64("")}
                            aria-label="Hapus logo"
                            className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm hover:bg-accent"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : null}
                      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3.5 text-sm font-medium transition-colors hover:bg-accent">
                        <ImagePlus className="h-4 w-4" />
                        <span>{logoBase64 ? "Ganti Logo" : "Pilih Gambar"}</span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleLogoUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <Label>
                      Upload QR Code QRIS{" "}
                      <span className="text-xs font-normal text-muted-foreground">
                        (Opsional, maks. 2MB)
                      </span>
                    </Label>
                    <div className="flex items-center gap-3">
                      {qrisImageBase64 ? (
                        <div className="relative h-14 w-14 rounded-md border border-border bg-white p-1">
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={qrisImageBase64}
                            alt="Preview QRIS"
                            className="h-full w-full object-contain"
                          />
                          <button
                            type="button"
                            onClick={() => setQrisImageBase64("")}
                            aria-label="Hapus gambar QRIS"
                            className="absolute -right-2 -top-2 flex h-5 w-5 items-center justify-center rounded-full border border-border bg-background text-foreground shadow-sm hover:bg-accent"
                          >
                            <X className="h-3 w-3" />
                          </button>
                        </div>
                      ) : null}
                      <label className="inline-flex h-10 cursor-pointer items-center gap-2 rounded-md border border-border bg-background px-3.5 text-sm font-medium transition-colors hover:bg-accent">
                        <ImagePlus className="h-4 w-4" />
                        <span>
                          {qrisImageBase64 ? "Ganti QRIS" : "Upload QRIS"}
                        </span>
                        <input
                          type="file"
                          accept="image/*"
                          onChange={handleQrisUpload}
                          className="sr-only"
                        />
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button size="lg" onClick={handleNextStep1}>
                  Lanjut ke Produk &amp; Stok
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>

            {/* Live Preview Struk */}
            <div className="lg:col-span-5">
              <div className="sticky top-6 rounded-lg border border-border bg-secondary p-6">
                <p className="mb-3 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Live Preview Kop Struk
                </p>
                <ThermalReceipt
                  storeName={name}
                  address={address}
                  contact={contact}
                  logoBase64={logoBase64}
                  isPreview
                />
              </div>
            </div>
          </div>
        ) : null}

        {/* STEP 2: Input Produk & Stok Awal */}
        {step === 2 ? (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Input Produk &amp; Stok Awal
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Ketik nama produk dan stok, lalu tekan{" "}
                <kbd className="rounded border border-border bg-secondary px-1.5 py-0.5 font-mono text-xs">
                  Enter
                </kbd>{" "}
                untuk menambah cepat.
              </p>
            </div>

            <form
              onSubmit={handleAddDraftProduct}
              className="flex flex-col gap-3 rounded-lg border border-border bg-secondary p-4 sm:flex-row sm:items-end"
            >
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="prod-name">Nama Barang / Layanan</Label>
                <Input
                  ref={prodNameRef}
                  id="prod-name"
                  placeholder="Contoh: Es Kopi Susu"
                  value={newProdName}
                  onChange={(e) => setNewProdName(e.target.value)}
                  className="bg-white"
                  autoFocus
                />
              </div>
              <div className="w-full sm:w-40 space-y-1.5">
                <Label>Kategori</Label>
                <Select
                  value={newProdCategory}
                  onValueChange={(val) => {
                    if (val) setNewProdCategory(val);
                  }}
                >
                  <SelectTrigger className="bg-white w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {categoryOptions.map((cat) => (
                      <SelectItem key={cat} value={cat}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="w-full sm:w-28 space-y-1.5">
                <Label htmlFor="prod-stock">Stok Awal</Label>
                <Input
                  id="prod-stock"
                  type="number"
                  min={0}
                  value={newProdStock}
                  onChange={(e) => setNewProdStock(e.target.value)}
                  className="bg-white font-mono tabular-nums"
                />
              </div>
              <Button type="submit" className="h-10 shrink-0">
                <Plus className="mr-1.5 h-4 w-4" />
                Tambah
              </Button>
            </form>

            <div className="rounded-lg border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/60">
                    <TableHead>Nama Produk</TableHead>
                    <TableHead className="w-36">Kategori</TableHead>
                    <TableHead className="w-28 text-right">Stok Awal</TableHead>
                    <TableHead className="w-16 text-right">Hapus</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={4}
                        className="py-10 text-center text-sm text-muted-foreground"
                      >
                        Belum ada produk. Tambahkan minimal 1 produk di atas
                        untuk melanjutkan.
                      </TableCell>
                    </TableRow>
                  ) : (
                    products.map((p) => (
                      <TableRow key={p.tempId}>
                        <TableCell className="font-medium">{p.name}</TableCell>
                        <TableCell className="text-xs text-muted-foreground">
                          {p.category}
                        </TableCell>
                        <TableCell className="text-right font-mono tabular-nums">
                          {p.stock}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            aria-label={`Hapus ${p.name}`}
                            onClick={() =>
                              setProducts((prev) =>
                                prev.filter((item) => item.tempId !== p.tempId)
                              )
                            }
                            className="h-8 w-8 text-muted-foreground hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(1)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali
              </Button>
              <Button
                size="lg"
                onClick={handleNextStep2}
                disabled={products.length < 1}
              >
                Lanjut ke Atur Harga
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </div>
          </div>
        ) : null}

        {/* STEP 3: Atur Harga Jual */}
        {step === 3 ? (
          <div className="mx-auto max-w-3xl space-y-6">
            <div>
              <h1 className="text-2xl font-bold tracking-tight">
                Atur Harga Jual
              </h1>
              <p className="mt-1 text-sm text-muted-foreground">
                Tentukan harga jual untuk setiap produk sebelum masuk ke kasir.
              </p>
            </div>

            <div className="rounded-lg border border-border bg-card">
              <Table>
                <TableHeader>
                  <TableRow className="bg-secondary/60">
                    <TableHead>Nama Produk</TableHead>
                    <TableHead className="w-24 text-right">Stok</TableHead>
                    <TableHead className="w-48 text-right">
                      Harga Jual (Rp)
                    </TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {products.map((p) => (
                    <TableRow key={p.tempId}>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell className="text-right font-mono tabular-nums text-muted-foreground">
                        {p.stock}
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="relative ml-auto max-w-[170px]">
                          <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-mono text-xs text-muted-foreground">
                            Rp
                          </span>
                          <Input
                            type="number"
                            min={0}
                            step={500}
                            value={p.price}
                            onChange={(e) => {
                              const val = Math.max(
                                0,
                                parseInt(e.target.value || "0", 10) || 0
                              );
                              setProducts((prev) =>
                                prev.map((item) =>
                                  item.tempId === p.tempId
                                    ? { ...item, price: val }
                                    : item
                                )
                              );
                            }}
                            className="pl-9 text-right font-mono tabular-nums"
                          />
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            <div className="flex items-center justify-between">
              <Button variant="outline" onClick={() => setStep(2)}>
                <ArrowLeft className="mr-2 h-4 w-4" />
                Kembali
              </Button>
              <Button size="lg" onClick={handleFinish}>
                <Check className="mr-2 h-4 w-4" />
                Selesai &amp; Masuk Kasir
              </Button>
            </div>
          </div>
        ) : null}
      </main>
    </div>
  );
}
