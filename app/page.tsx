"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Banknote,
  Boxes,
  Check,
  FileSpreadsheet,
  Menu,
  MessageCircle,
  Minus,
  Percent,
  Plus,
  Printer,
  QrCode,
  RotateCcw,
  ShieldCheck,
  Store,
  WifiOff,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { Reveal } from "@/components/reveal";
import { useBati } from "@/lib/bati-store";
import { formatRupiah } from "@/lib/format";
import { toast } from "sonner";

const WORKFLOW_ITEMS = [
  {
    num: "01",
    icon: QrCode,
    title: "Transaksi Tunai & QRIS Tanpa Hambatan",
    desc: "Pilih produk per kategori, hitung kembalian otomatis dengan tombol nominal cepat, atau tampilkan QRIS toko berukuran besar langsung di layar kasir.",
  },
  {
    num: "02",
    icon: Boxes,
    title: "Stok & Kategori Otomatis Sesuai Jenis Usaha",
    desc: "Dukung usaha FnB, Jasa, maupun Barang dengan kategori bawaan yang rapi. Setiap transaksi otomatis memotong stok secara presisi.",
  },
  {
    num: "03",
    icon: Percent,
    title: "Promo Barang, Paket Bundling & Voucher",
    desc: "Atur diskon per item, buat paket bundling hemat yang memotong stok komponen otomatis, dan validasi kode voucher dengan minimal belanja.",
  },
  {
    num: "04",
    icon: MessageCircle,
    title: "Member & Kirim Struk via WhatsApp",
    desc: "Verifikasi member dengan kode OTP 4 digit langsung lewat WhatsApp admin, serta kirim struk digital ke pelanggan dalam satu ketukan.",
  },
  {
    num: "05",
    icon: FileSpreadsheet,
    title: "Kontrol Shift & Laporan Excel (.xlsx)",
    desc: "Pisahkan Sandi Shift untuk kasir dan Sandi Owner untuk admin. Tutup shift rapi dan unduh laporan penjualan ke Excel kapan saja.",
  },
];

const ADVANTAGES = [
  {
    icon: ShieldCheck,
    title: "100% Gratis Selamanya",
    desc: "Tanpa biaya langganan bulanan atau batasan jumlah transaksi. Dirancang khusus agar usaha mikro dan menengah tetap untung maksimal.",
  },
  {
    icon: WifiOff,
    title: "Tetap Jalan Saat Offline",
    desc: "Setelah dibuka pertama kali, kasir tetap bekerja penuh meski sinyal toko atau Wi-Fi sedang terganggu.",
  },
  {
    icon: Store,
    title: "Data Tersimpan di Perangkat Sendiri",
    desc: "Seluruh data produk, pelanggan, dan omzet aman di perangkat kasir Anda sendiri, lengkap dengan fitur cadangan & pulihkan data.",
  },
  {
    icon: Printer,
    title: "Siap Cetak Thermal 58mm & 80mm",
    desc: "Format cetak bersih khusus printer kasir thermal tanpa memunculkan elemen web, lengkap dengan logo usaha dan rincian promo.",
  },
];

const PREVIEW_MENU = [
  { id: 1, name: "Kopi Susu Aren", price: 18000, category: "Minuman" },
  { id: 2, name: "Roti Bakar Cokelat", price: 14000, category: "Makanan" },
  { id: 3, name: "Teh Tarik Pandan", price: 12000, category: "Minuman" },
];

export default function LandingPage() {
  const router = useRouter();
  const { storeProfile, resetAllData, seedDemoData, isHydrated } = useBati();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Interactive micro-preview state (polished live POS feel)
  const [previewQty, setPreviewQty] = useState<Record<number, number>>({
    1: 2,
    2: 1,
    3: 0,
  });
  const [previewPay, setPreviewPay] = useState<"cash" | "qris">("cash");

  const hasStore = isHydrated && Boolean(storeProfile);

  const previewTotal = PREVIEW_MENU.reduce(
    (sum, item) => sum + item.price * (previewQty[item.id] ?? 0),
    0
  );

  const handleResetStore = async () => {
    await resetAllData();
    setConfirmOpen(false);
    toast.success("Data toko berhasil direset.");
  };

  const handleOpenDemo = async () => {
    await seedDemoData();
    router.push("/pos");
  };

  const renderPrimaryCta = (compact = false) => {
    if (hasStore) {
      return (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            size="lg"
            className="h-12 w-full sm:w-auto bg-[#16302B] px-6 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
            onClick={() => router.push("/pos")}
          >
            <Store className="mr-2 h-4 w-4" />
            Buka Kasir ({storeProfile?.name})
          </Button>
          {!compact ? (
            <AlertDialog open={confirmOpen} onOpenChange={setConfirmOpen}>
              <AlertDialogTrigger
                render={
                  <Button
                    variant="outline"
                    size="lg"
                    className="h-12 w-full sm:w-auto border-border bg-white text-destructive hover:text-destructive"
                  />
                }
              >
                <RotateCcw className="mr-2 h-4 w-4" />
                Reset Data Toko
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset seluruh data toko?</AlertDialogTitle>
                  <AlertDialogDescription>
                    Profil usaha, daftar produk, promo, member, dan riwayat
                    transaksi lokal untuk{" "}
                    <strong>{storeProfile?.name}</strong> akan dihapus permanen
                    dari perangkat ini.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Batal</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={handleResetStore}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Ya, Hapus Semua Data
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : null}
        </div>
      );
    }

    return (
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <Button
          size="lg"
          className="h-12 w-full sm:w-auto bg-[#16302B] px-6 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
          onClick={() => router.push("/onboarding")}
        >
          Mulai / Pakai Aplikasi
          <ArrowRight className="ml-2 h-4 w-4" />
        </Button>
        <Button
          size="lg"
          variant="outline"
          className="h-12 w-full sm:w-auto border-border bg-white px-5 text-sm font-medium transition-colors hover:bg-[#FAF8F4]"
          onClick={handleOpenDemo}
        >
          Lihat Demo Kasir
        </Button>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111111] flex flex-col overflow-x-hidden">
      {/* Navbar Bersih Tanpa Badge */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#FAF8F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-bati.png"
              alt="Logo Bati"
              className="h-9 w-9 rounded-md border border-[var(--brand-gold-border)] bg-white object-contain"
            />
            <span className="text-base font-bold tracking-tight">Bati</span>
          </div>

          <nav
            aria-label="Navigasi halaman utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-muted-foreground"
          >
            <a
              href="#tentang"
              className="transition-colors hover:text-foreground"
            >
              Apa itu Bati
            </a>
            <a
              href="#kegunaan"
              className="transition-colors hover:text-foreground"
            >
              Kegunaan
            </a>
            <a
              href="#keunggulan"
              className="transition-colors hover:text-foreground"
            >
              Keunggulan
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="hidden sm:inline-flex h-9 bg-[#16302B] px-4 text-xs font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
              onClick={() => router.push(hasStore ? "/pos" : "/onboarding")}
            >
              {hasStore ? "Buka Kasir" : "Mulai Gratis"}
            </Button>

            {/* Mobile Drawer Menu */}
            <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
              <SheetTrigger
                render={
                  <Button
                    variant="ghost"
                    size="icon"
                    aria-label="Buka menu navigasi"
                    className="h-10 w-10 md:hidden"
                  />
                }
              >
                <Menu className="h-5 w-5" />
              </SheetTrigger>
              <SheetContent side="right" className="w-[270px] p-0 flex flex-col">
                <SheetHeader className="border-b border-border p-4 text-left">
                  <div className="flex items-center gap-2.5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src="/logo-bati.png"
                      alt="Bati"
                      className="h-8 w-8 rounded-md border border-[var(--brand-gold-border)] bg-white object-contain"
                    />
                    <SheetTitle className="text-base font-bold">Bati</SheetTitle>
                  </div>
                </SheetHeader>
                <nav className="flex-1 space-y-1 p-4">
                  {[
                    { href: "#tentang", label: "Apa itu Bati" },
                    { href: "#kegunaan", label: "Kegunaan" },
                    { href: "#keunggulan", label: "Keunggulan" },
                  ].map((item) => (
                    <a
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className="flex min-h-[44px] items-center rounded-md px-3 text-sm font-medium text-foreground hover:bg-accent"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
                <div className="border-t border-border p-4 space-y-2">
                  <Button
                    className="h-11 w-full bg-[#16302B] text-white hover:bg-[#16302B]/90"
                    onClick={() => {
                      setMobileMenuOpen(false);
                      router.push(hasStore ? "/pos" : "/onboarding");
                    }}
                  >
                    {hasStore ? "Buka Kasir" : "Mulai Gratis"}
                  </Button>
                </div>
              </SheetContent>
            </Sheet>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 1. HERO SECTION (Editorial + Interactive Micro-Preview Kasir) */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16 lg:py-20">
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-12">
              {/* Kolom Kiri: Copy Editorial */}
              <Reveal className="lg:col-span-6 space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-gold)]">
                  Kasir Digital UMKM Indonesia
                </p>

                <h1 className="text-3xl font-bold tracking-tight text-[#111111] sm:text-5xl lg:leading-[1.1]">
                  Meja kasir rapi, cepat, dan{" "}
                  <span className="text-[#16302B] underline decoration-[var(--brand-gold)] decoration-2 underline-offset-4">
                    gratis selamanya.
                  </span>
                </h1>

                <p className="max-w-lg text-base leading-relaxed text-muted-foreground sm:text-lg">
                  Catat pesanan Tunai maupun QRIS, pantau stok otomatis, dan
                  kirim struk ke pelanggan langsung dari HP atau tablet toko
                  Anda—bahkan saat internet mati.
                </p>

                <div className="pt-1">{renderPrimaryCta()}</div>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#16302B]" />
                    Siap pakai dalam 3 menit
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#16302B]" />
                    Tanpa login &amp; tanpa biaya bulanan
                  </span>
                  <span className="flex items-center gap-1.5">
                    <Check className="h-3.5 w-3.5 text-[#16302B]" />
                    Cetak thermal &amp; kirim WA
                  </span>
                </div>
              </Reveal>

              {/* Kolom Kanan: Interactive Micro-Preview Kasir Bati */}
              <Reveal delayMs={120} className="lg:col-span-6">
                <div className="rounded-xl border border-border bg-[#FAF8F4] p-4 sm:p-5">
                  <div className="rounded-lg border border-border bg-white overflow-hidden">
                    {/* Bar Atas Mini POS */}
                    <div className="flex items-center justify-between border-b border-border bg-[#16302B] px-4 py-3 text-white">
                      <div className="flex items-center gap-2">
                        <span className="h-2 w-2 rounded-full bg-[#E6D5A7]" />
                        <span className="text-xs font-semibold tracking-wide">
                          Simulasi Meja Kasir Bati
                        </span>
                      </div>
                      <span className="font-mono text-[11px] text-[#E6D5A7]">
                        Ketuk untuk coba
                      </span>
                    </div>

                    {/* Daftar Item Interaktif */}
                    <div className="divide-y divide-border p-3 sm:p-4">
                      {PREVIEW_MENU.map((item) => {
                        const qty = previewQty[item.id] ?? 0;
                        return (
                          <div
                            key={item.id}
                            className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-[#111111]">
                                {item.name}
                              </p>
                              <p className="font-mono text-xs text-muted-foreground tabular-nums">
                                {formatRupiah(item.price)} ·{" "}
                                <span className="font-sans">{item.category}</span>
                              </p>
                            </div>
                            <div className="flex items-center rounded-md border border-border bg-[#FAF8F4] shrink-0">
                              <button
                                type="button"
                                aria-label={`Kurangi ${item.name}`}
                                onClick={() =>
                                  setPreviewQty((prev) => ({
                                    ...prev,
                                    [item.id]: Math.max(0, (prev[item.id] ?? 0) - 1),
                                  }))
                                }
                                className="flex h-8 w-8 items-center justify-center transition-colors hover:bg-white"
                              >
                                <Minus className="h-3.5 w-3.5" />
                              </button>
                              <span className="w-7 text-center font-mono text-xs font-semibold tabular-nums">
                                {qty}
                              </span>
                              <button
                                type="button"
                                aria-label={`Tambah ${item.name}`}
                                onClick={() =>
                                  setPreviewQty((prev) => ({
                                    ...prev,
                                    [item.id]: (prev[item.id] ?? 0) + 1,
                                  }))
                                }
                                className="flex h-8 w-8 items-center justify-center transition-colors hover:bg-white"
                              >
                                <Plus className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Panel Bawah Mini POS: Metode & Total */}
                    <div className="border-t border-border bg-[#FAF8F4] p-3 sm:p-4 space-y-3">
                      <div className="grid grid-cols-2 gap-2">
                        <button
                          type="button"
                          onClick={() => setPreviewPay("cash")}
                          className={`flex h-9 items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-all ${
                            previewPay === "cash"
                              ? "border-[#16302B] bg-[#16302B] text-white"
                              : "border-border bg-white text-foreground hover:bg-accent"
                          }`}
                        >
                          <Banknote className="h-3.5 w-3.5" />
                          Tunai
                        </button>
                        <button
                          type="button"
                          onClick={() => setPreviewPay("qris")}
                          className={`flex h-9 items-center justify-center gap-1.5 rounded-md border text-xs font-semibold transition-all ${
                            previewPay === "qris"
                              ? "border-[#16302B] bg-[#16302B] text-white"
                              : "border-border bg-white text-foreground hover:bg-accent"
                          }`}
                        >
                          <QrCode className="h-3.5 w-3.5" />
                          QRIS
                        </button>
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <div>
                          <span className="text-[11px] uppercase tracking-wider text-muted-foreground">
                            Total Bayar ({previewPay === "qris" ? "QRIS" : "Tunai"})
                          </span>
                          <p className="font-mono text-xl font-bold text-[#111111] tabular-nums">
                            {formatRupiah(previewTotal)}
                          </p>
                        </div>
                        <Button
                          size="sm"
                          className="h-9 bg-[#111111] px-4 text-xs font-semibold text-white hover:bg-[#111111]/90"
                          onClick={() =>
                            router.push(hasStore ? "/pos" : "/onboarding")
                          }
                        >
                          Coba Kasir Penuh
                          <ArrowRight className="ml-1.5 h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              </Reveal>
            </div>
          </div>
        </section>

        {/* 2. APA ITU BATI */}
        <section id="tentang" className="border-b border-border bg-[#FAF8F4]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <Reveal>
              <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:gap-10">
                <div className="lg:col-span-4">
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-gold)]">
                    Apa itu Bati
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                    Dari kata &ldquo;Bati&rdquo; yang berarti laba dan untung.
                  </h2>
                </div>
                <div className="lg:col-span-8 space-y-4 text-base leading-relaxed text-muted-foreground">
                  <p>
                    Banyak pelaku UMKM menunda memakai kasir digital karena biaya
                    langganan bulanan yang terus memotong margin dan koneksi
                    internet toko yang tidak selalu stabil.
                  </p>
                  <p>
                    <strong className="font-semibold text-foreground">
                      Bati
                    </strong>{" "}
                    hadir sebagai kasir harian yang bekerja langsung di perangkat
                    Anda sendiri—cepat saat jam sibuk, tetap berjalan saat
                    sinyal hilang, dan sepenuhnya menjaga privasi data omzet
                    toko Anda.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. KEGUNAAN BATI */}
        <section id="kegunaan" className="border-b border-border bg-white">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-gold)]">
                Kegunaan Sehari-hari
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Alur kerja ringkas dari buka toko hingga tutup shift.
              </h2>
            </Reveal>

            <div className="mt-8 sm:mt-10 divide-y divide-border border-y border-border">
              {WORKFLOW_ITEMS.map((item, idx) => {
                const Icon = item.icon;
                return (
                  <Reveal key={item.num} delayMs={idx * 60}>
                    <div className="grid grid-cols-1 gap-3 py-5 sm:grid-cols-12 sm:items-start sm:gap-4 sm:py-6 transition-colors hover:bg-[#FAF8F4]/60 sm:px-2 rounded-md">
                      <div className="sm:col-span-2 flex items-center gap-3">
                        <span className="font-mono text-xs font-bold text-[var(--brand-gold)]">
                          {item.num}
                        </span>
                        <div className="flex h-8 w-8 items-center justify-center rounded-md border border-border bg-[#FAF8F4]">
                          <Icon className="h-4 w-4 text-[#16302B]" />
                        </div>
                      </div>
                      <div className="sm:col-span-4">
                        <h3 className="text-base font-semibold text-foreground">
                          {item.title}
                        </h3>
                      </div>
                      <div className="sm:col-span-6">
                        <p className="text-sm leading-relaxed text-muted-foreground">
                          {item.desc}
                        </p>
                      </div>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. KEUNGGULAN BATI (Deep Forest Band) */}
        <section
          id="keunggulan"
          className="border-b border-border bg-[#16302B] text-white"
        >
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16 lg:py-20">
            <Reveal className="max-w-2xl">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#E6D5A7]">
                Keunggulan Utama
              </p>
              <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                Dibangun untuk realitas meja kasir UMKM.
              </h2>
            </Reveal>

            <div className="mt-8 sm:mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-6">
              {ADVANTAGES.map((adv, idx) => {
                const Icon = adv.icon;
                return (
                  <Reveal key={adv.title} delayMs={idx * 70}>
                    <div className="h-full rounded-lg border border-white/15 bg-white/5 p-5 sm:p-6 space-y-3 transition-colors hover:bg-white/10">
                      <div className="flex h-9 w-9 items-center justify-center rounded-md bg-[#E6D5A7]/15 text-[#E6D5A7]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <h3 className="text-base font-semibold">{adv.title}</h3>
                      <p className="text-sm leading-relaxed text-white/75">
                        {adv.desc}
                      </p>
                    </div>
                  </Reveal>
                );
              })}
            </div>
          </div>
        </section>

        {/* 5. FOOTER CTA */}
        <section className="bg-[#FAF8F4]">
          <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 sm:py-16">
            <Reveal>
              <div className="flex flex-col items-start justify-between gap-6 rounded-xl border border-border bg-white p-6 sm:flex-row sm:items-center sm:p-10">
                <div className="space-y-2 max-w-xl">
                  <h2 className="text-xl sm:text-2xl font-bold tracking-tight">
                    Siap merapikan kasir toko Anda hari ini?
                  </h2>
                  <p className="text-sm text-muted-foreground">
                    Lengkapi profil usaha, daftar produk, dan harga jual dalam
                    hitungan menit tanpa membuat akun.
                  </p>
                </div>
                <div className="w-full sm:w-auto">{renderPrimaryCta(true)}</div>
              </div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer Minimal */}
      <footer className="border-t border-border bg-white py-5">
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-foreground">Bati</span>
            <span>· Kasir Lokal UMKM</span>
          </div>
          <span>Rp 0 Biaya Langganan · Siap Offline</span>
        </div>
      </footer>
    </div>
  );
}
