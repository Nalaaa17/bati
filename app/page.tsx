"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Menu, RotateCcw, Store } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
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
import { toast } from "sonner";

const CAPABILITY_TABS = [
  {
    id: "kasir",
    label: "Kasir & QRIS",
    headline: "Dari pilih menu hingga struk tercetak dalam tiga ketukan.",
    body: "Kasir memilih produk berdasarkan kategori usaha, menerima pembayaran Tunai dengan tombol nominal cepat atau menampilkan QR Code QRIS toko berukuran penuh di layar.",
    details: [
      { key: "Pembayaran", value: "Tunai (kembalian otomatis) & QRIS statis" },
      { key: "Cetak Struk", value: "Printer thermal 58mm & 80mm tanpa navigasi web" },
      { key: "Nota Digital", value: "Kirim rincian struk langsung ke WhatsApp pelanggan" },
    ],
  },
  {
    id: "stok",
    label: "Stok & Promo",
    headline: "Stok terjaga, promo berjalan otomatis tanpa hitung manual.",
    body: "Setiap produk dikelompokkan sesuai jenis usaha (FnB, Jasa, atau Barang). Promo harga barang, paket bundling, dan kode voucher langsung terhitung di keranjang.",
    details: [
      { key: "Jenis Usaha", value: "Preset kategori otomatis untuk FnB, Jasa, & Barang" },
      { key: "Bundling", value: "Stok komponen paket otomatis terpotong saat terjual" },
      { key: "Voucher", value: "Validasi minimal belanja & potongan terpisah di struk" },
    ],
  },
  {
    id: "shift",
    label: "Shift & Laporan",
    headline: "Kendali penuh pemilik usaha dengan dua lapis sandi lokal.",
    body: "Pisahkan Sandi Shift untuk kasir harian dan Sandi Owner untuk mengunci pengaturan harga serta promo. Tutup shift rapi dan unduh laporan Excel kapan saja.",
    details: [
      { key: "Keamanan", value: "Sandi Shift (kasir) & Sandi Owner (admin)" },
      { key: "Laporan", value: "Export multi-sheet ke format Excel (.xlsx)" },
      { key: "Cadangan", value: "Backup & Restore penuh via file JSON lokal" },
    ],
  },
] as const;

export default function LandingPage() {
  const router = useRouter();
  const { storeProfile, resetAllData, isHydrated } = useBati();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [activeTabId, setActiveTabId] =
    useState<(typeof CAPABILITY_TABS)[number]["id"]>("kasir");
  const tabRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [pillStyle, setPillStyle] = useState({ left: 4, width: 0, ready: false });

  useEffect(() => {
    const updatePill = () => {
      const btn = tabRefs.current[activeTabId];
      if (!btn) return;
      setPillStyle({
        left: btn.offsetLeft,
        width: btn.offsetWidth,
        ready: true,
      });
    };
    updatePill();
    window.addEventListener("resize", updatePill);
    return () => window.removeEventListener("resize", updatePill);
  }, [activeTabId]);

  const hasStore = isHydrated && Boolean(storeProfile);
  const activeTab =
    CAPABILITY_TABS.find((t) => t.id === activeTabId) ?? CAPABILITY_TABS[0];

  const handleResetStore = async () => {
    await resetAllData();
    setConfirmOpen(false);
    toast.success("Data toko berhasil direset.");
  };

  const renderPrimaryCta = (compact = false) => {
    if (hasStore) {
      return (
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
          <Button
            size="lg"
            className="h-12 w-full sm:w-auto rounded-md bg-[#16302B] px-7 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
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
                    className="h-12 w-full sm:w-auto rounded-md border-border bg-white text-destructive hover:text-destructive"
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
      <Button
        size="lg"
        className="h-12 w-full sm:w-auto rounded-md bg-[#16302B] px-7 text-sm font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
        onClick={() => router.push("/onboarding")}
      >
        Mulai / Pakai Aplikasi
        <ArrowRight className="ml-2 h-4 w-4" />
      </Button>
    );
  };

  return (
    <div className="min-h-screen bg-[#FAF8F4] text-[#111111] flex flex-col overflow-x-hidden">
      {/* Navbar Minimalis */}
      <header className="sticky top-0 z-30 border-b border-border bg-[#FAF8F4]/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/logo-bati.png"
              alt="Logo Bati"
              className="h-8 w-8 rounded-md border border-[var(--brand-gold-border)] bg-white object-contain"
            />
            <span className="text-base font-bold tracking-tight">Bati</span>
          </div>

          <nav
            aria-label="Navigasi halaman utama"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-muted-foreground"
          >
            <a
              href="#fitur"
              className="transition-colors hover:text-foreground"
            >
              Kemampuan
            </a>
            <a
              href="#filosofi"
              className="transition-colors hover:text-foreground"
            >
              Filosofi
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Button
              size="sm"
              className="hidden sm:inline-flex h-9 rounded-md bg-[#16302B] px-4 text-xs font-semibold text-white transition-transform duration-150 hover:bg-[#16302B]/90 active:scale-[0.98]"
              onClick={() => router.push(hasStore ? "/pos" : "/onboarding")}
            >
              {hasStore ? "Buka Kasir" : "Mulai Gratis"}
            </Button>

            {/* Mobile Drawer Menu */}
            <div className="md:hidden">
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Buka menu navigasi"
                className="h-10 w-10"
                onClick={() => setMobileMenuOpen(true)}
              >
                <Menu className="h-5 w-5" />
              </Button>
              <Sheet open={mobileMenuOpen} onOpenChange={setMobileMenuOpen}>
                <SheetContent
                  side="right"
                  className="w-[270px] p-0 flex flex-col"
                >
                  <SheetHeader className="border-b border-border p-4 text-left">
                    <div className="flex items-center gap-2.5">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src="/logo-bati.png"
                        alt="Bati"
                        className="h-8 w-8 rounded-md border border-[var(--brand-gold-border)] bg-white object-contain"
                      />
                      <SheetTitle className="text-base font-bold">
                        Bati
                      </SheetTitle>
                    </div>
                  </SheetHeader>
                  <nav className="flex-1 space-y-1 p-4">
                    {[
                      { href: "#fitur", label: "Kemampuan" },
                      { href: "#filosofi", label: "Filosofi" },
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
                  <div className="border-t border-border p-4">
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
        </div>
      </header>

      <main className="flex-1">
        {/* 1. HERO SECTION: Asymmetrical Swiss Editorial */}
        <section className="border-b border-border bg-white">
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24 lg:py-28">
            <Reveal className="max-w-3xl space-y-7">
              <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[var(--brand-gold)]">
                Kasir Lokal UMKM Indonesia
              </p>

              <h1 className="text-4xl font-bold tracking-[-0.03em] text-[#111111] sm:text-6xl lg:text-[64px] lg:leading-[1.04]">
                Meja kasir yang tenang, cepat, dan{" "}
                <span className="text-[#16302B]">gratis selamanya.</span>
              </h1>

              <p className="max-w-xl text-base leading-relaxed text-muted-foreground sm:text-lg">
                Dirancang untuk kedai kopi, warung makan, usaha jasa, dan toko
                ritel. Bekerja penuh di perangkat Anda sendiri tanpa biaya
                langganan bulanan dan tetap berjalan saat internet mati.
              </p>

              <div className="pt-1">{renderPrimaryCta()}</div>
            </Reveal>
          </div>
        </section>

        {/* 2. INTERACTIVE CAPABILITY SHOWCASE (Tabbed, Zero Bento Slop) */}
        <section id="fitur" className="border-b border-border bg-[#FAF8F4]">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
            <Reveal>
              <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[var(--brand-gold)]">
                    Cara Kerja Bati
                  </p>
                  <h2 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                    Semua kebutuhan kasir dalam satu alur rapi.
                  </h2>
                </div>

                {/* Tab Selector dengan Sliding Pill */}
                <div
                  role="tablist"
                  aria-label="Pilih modul Bati"
                  className="relative inline-flex rounded-md border border-border bg-white p-1 self-start sm:self-auto"
                >
                  {pillStyle.ready ? (
                    <span
                      aria-hidden="true"
                      style={{
                        width: `${pillStyle.width}px`,
                        transform: `translateX(${pillStyle.left - 4}px)`,
                      }}
                      className="pointer-events-none absolute top-1 bottom-1 left-1 rounded bg-[#16302B] transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)]"
                    />
                  ) : null}
                  {CAPABILITY_TABS.map((tab) => {
                    const isActive = tab.id === activeTabId;
                    return (
                      <button
                        key={tab.id}
                        ref={(el) => {
                          tabRefs.current[tab.id] = el;
                        }}
                        role="tab"
                        aria-selected={isActive}
                        type="button"
                        onClick={() => setActiveTabId(tab.id)}
                        className={`relative z-10 rounded px-3.5 py-2 text-xs font-semibold transition-colors duration-200 ${
                          isActive
                            ? pillStyle.ready
                              ? "text-white"
                              : "bg-[#16302B] text-white"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {tab.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Active Tab Panel dengan Crossfade + Slide */}
              <div
                key={activeTabId}
                className="animate-bati-tab mt-8 grid grid-cols-1 gap-8 lg:grid-cols-12 lg:gap-12"
              >
                <div className="lg:col-span-5 space-y-3">
                  <h3 className="text-xl font-bold tracking-tight text-[#111111]">
                    {activeTab.headline}
                  </h3>
                  <p className="text-sm leading-relaxed text-muted-foreground sm:text-base">
                    {activeTab.body}
                  </p>
                </div>

                <div className="lg:col-span-7 divide-y divide-border border-y border-border bg-white px-5">
                  {activeTab.details.map((row) => (
                    <div
                      key={row.key}
                      className="grid grid-cols-1 gap-1 py-4 sm:grid-cols-12 sm:items-center sm:gap-4 transition-colors duration-150 hover:bg-[#FAF8F4]/50"
                    >
                      <span className="sm:col-span-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                        {row.key}
                      </span>
                      <span className="sm:col-span-8 text-sm font-medium text-[#111111]">
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 3. FILOSOFI & KEUNGGULAN (Deep Forest Editorial Band) */}
        <section
          id="filosofi"
          className="border-b border-border bg-[#16302B] text-white"
        >
          <div className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
            <Reveal>
              <div className="max-w-3xl space-y-6">
                <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#E6D5A7]">
                  Filosofi Bati
                </p>
                <blockquote className="text-2xl font-semibold tracking-tight leading-snug sm:text-4xl">
                  &ldquo;Bati berarti laba. Aplikasi kasir seharusnya menjaga
                  untung Anda, bukan memotongnya setiap bulan.&rdquo;
                </blockquote>
              </div>

              <div className="mt-12 grid grid-cols-1 gap-8 border-t border-white/15 pt-10 sm:grid-cols-2 lg:grid-cols-3">
                <div className="space-y-2">
                  <p className="font-mono text-sm font-bold text-[#E6D5A7]">
                    Rp 0 / bulan
                  </p>
                  <p className="text-sm leading-relaxed text-white/80">
                    Tanpa biaya langganan atau batasan transaksi. Cocok untuk
                    usaha yang baru merintis hingga yang memiliki banyak shift.
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-sm font-bold text-[#E6D5A7]">
                    100% Offline
                  </p>
                  <p className="text-sm leading-relaxed text-white/80">
                    Dapat dipasang ke layar utama HP atau tablet dan tetap
                    bekerja penuh meski sinyal toko terputus.
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="font-mono text-sm font-bold text-[#E6D5A7]">
                    Data di Perangkat Anda
                  </p>
                  <p className="text-sm leading-relaxed text-white/80">
                    Tidak ada data omzet atau pelanggan yang dikirim ke server
                    luar. Anda pegang kendali penuh lewat Export Excel &amp;
                    JSON.
                  </p>
                </div>
              </div>
            </Reveal>
          </div>
        </section>

        {/* 4. OPEN CLOSING CTA */}
        <section className="bg-white">
          <div className="mx-auto max-w-5xl px-4 py-14 sm:px-6 sm:py-20">
            <Reveal className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
              <div className="space-y-1.5 max-w-lg">
                <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                  Siap buka kasir hari ini?
                </h2>
                <p className="text-sm text-muted-foreground sm:text-base">
                  Atur profil usaha, daftar produk, dan harga jual dalam
                  hitungan menit.
                </p>
              </div>
              <div className="w-full sm:w-auto">{renderPrimaryCta(true)}</div>
            </Reveal>
          </div>
        </section>
      </main>

      {/* Footer Minimalis */}
      <footer className="border-t border-border bg-[#FAF8F4] py-6">
        <div className="mx-auto flex max-w-5xl flex-col gap-2 px-4 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <span>
            <strong className="font-semibold text-foreground">Bati</strong> ·
            Kasir Lokal UMKM
          </span>
          <a
            href="mailto:alannnala17@gmail.com"
            className="font-mono text-xs text-muted-foreground underline-offset-4 transition-colors hover:text-foreground hover:underline"
          >
            alannnala17@gmail.com
          </a>
        </div>
      </footer>
    </div>
  );
}
