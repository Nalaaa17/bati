"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Boxes,
  Clock,
  FileSpreadsheet,
  Lock,
  Menu,
  Percent,
  Receipt,
  Settings,
  Store,
  Tags,
  Users,
  Wifi,
  WifiOff,
} from "lucide-react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { PinVerifyDialog } from "@/components/pin-verify-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useBati } from "@/lib/bati-store";
import { exportBatiExcel } from "@/lib/excel-export";
import { formatTimeOnly } from "@/lib/format";
import { toast } from "sonner";

interface BatiShellProps {
  title?: string;
  headerRight?: React.ReactNode;
  headerCenter?: React.ReactNode;
  children: React.ReactNode;
}

const LOCKED_ROUTES = new Set(["/harga", "/promo", "/pengaturan"]);

export function BatiShell({
  title,
  headerRight,
  headerCenter,
  children,
}: BatiShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    isHydrated,
    isOwnerUnlocked,
    unlockOwnerSession,
    storeProfile,
    settings,
    activeShift,
  } = useBati();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pendingRoute, setPendingRoute] = useState<string | null>(null);

  const isRouteLocked =
    isHydrated &&
    Boolean(settings.ownerPin) &&
    LOCKED_ROUTES.has(pathname) &&
    !isOwnerUnlocked;
  const isOnline = useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => (typeof navigator !== "undefined" ? navigator.onLine : true),
    () => true
  );

  const navItems = [
    { href: "/pos", label: "Kasir Utama", icon: Store },
    { href: "/stok", label: "Edit Stok", icon: Boxes },
    { href: "/harga", label: "Edit Harga & Produk", icon: Tags },
    { href: "/promo", label: "Atur Promo", icon: Percent },
    ...(settings.enableMember
      ? [{ href: "/member", label: "Kelola Member", icon: Users }]
      : []),
    {
      href: "/shift",
      label: settings.enableShift ? "Akhiri Shift" : "Riwayat Hari Ini",
      icon: settings.enableShift ? Clock : Receipt,
    },
    { href: "/pengaturan", label: "Pengaturan", icon: Settings },
  ];

  const handleNavigate = (href: string) => {
    if (
      settings.ownerPin &&
      LOCKED_ROUTES.has(href) &&
      pathname !== href &&
      !isOwnerUnlocked
    ) {
      setDrawerOpen(false);
      setPendingRoute(href);
      return;
    }
    setDrawerOpen(false);
    router.push(href);
  };

  const handleExportExcelUi = async () => {
    setDrawerOpen(false);
    try {
      const filename = await exportBatiExcel();
      toast.success(`Berhasil mengunduh ${filename}`);
    } catch {
      toast.error("Gagal mengekspor laporan Excel.");
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-border bg-background px-3 md:px-4">
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Buka menu navigasi"
          className="h-11 w-11 shrink-0"
          onClick={() => setDrawerOpen(true)}
        >
          <Menu className="h-5 w-5" />
        </Button>
        <Sheet open={drawerOpen} onOpenChange={setDrawerOpen}>
          <SheetContent side="left" className="w-[290px] p-0 flex flex-col">
            <SheetHeader className="border-b border-border p-4 text-left">
              <div className="flex items-center gap-3">
                {storeProfile?.logoBase64 ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={storeProfile.logoBase64}
                    alt={storeProfile.name}
                    className="h-9 w-9 rounded-md border border-border object-contain bg-white"
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src="/logo-bati.png"
                    alt="Bati"
                    className="h-9 w-9 rounded-md border border-border object-contain bg-white"
                  />
                )}
                <div className="min-w-0 flex-1">
                  <SheetTitle className="truncate text-sm font-semibold">
                    {storeProfile?.name || "Bati Kasir"}
                  </SheetTitle>
                  <p className="truncate text-xs text-muted-foreground">
                    {storeProfile?.businessType || "FnB"}
                  </p>
                </div>
              </div>
              {settings.enableShift && activeShift ? (
                <div className="mt-2 flex items-center gap-2 rounded-md border border-border bg-secondary px-2.5 py-1.5 text-xs">
                  <span className="h-2 w-2 rounded-full bg-[var(--success)]" />
                  <span className="text-muted-foreground">Shift Aktif:</span>
                  <span className="font-mono font-medium tabular-nums">
                    {formatTimeOnly(activeShift.startedAt)}
                  </span>
                </div>
              ) : null}
            </SheetHeader>

            <nav className="flex-1 space-y-1 p-3" aria-label="Menu utama">
              {navItems.map((item) => {
                const Icon = item.icon;
                const isActive = pathname === item.href;
                const isLocked =
                  Boolean(settings.ownerPin) && LOCKED_ROUTES.has(item.href);

                return (
                  <button
                    key={item.href}
                    type="button"
                    onClick={() => handleNavigate(item.href)}
                    className={`flex min-h-[44px] w-full items-center justify-between rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                      isActive
                        ? "bg-primary text-primary-foreground"
                        : "text-foreground hover:bg-accent"
                    }`}
                  >
                    <span className="flex items-center gap-3">
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{item.label}</span>
                    </span>
                    {isLocked ? (
                      <Lock
                        className={`h-3.5 w-3.5 ${
                          isActive
                            ? "text-primary-foreground/70"
                            : "text-muted-foreground"
                        }`}
                      />
                    ) : null}
                  </button>
                );
              })}

              <div className="my-2 border-t border-border pt-2">
                <button
                  type="button"
                  onClick={handleExportExcelUi}
                  className="flex min-h-[44px] w-full items-center gap-3 rounded-md px-3 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
                >
                  <FileSpreadsheet className="h-4 w-4 shrink-0 text-[var(--success)]" />
                  <span>Cetak ke Excel (.xlsx)</span>
                </button>
              </div>
            </nav>

            <div className="border-t border-border p-3 text-xs text-muted-foreground flex items-center justify-between">
              <Link href="/" className="hover:text-foreground hover:underline">
                Halaman Awal
              </Link>
              <span className="font-mono">v1.0 MVP</span>
            </div>
          </SheetContent>
        </Sheet>

        {/* Store Name / Page Title */}
        <div className="flex items-center gap-2.5 min-w-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/logo-bati.png"
            alt="Bati"
            className="h-7 w-7 shrink-0 rounded border border-border object-contain bg-white"
          />
          <span className="truncate font-semibold text-sm md:text-base">
            {title || storeProfile?.name || "Bati Kasir"}
          </span>
        </div>

        {/* Optional Center Search */}
        {headerCenter ? (
          <div className="flex-1 max-w-md mx-auto">{headerCenter}</div>
        ) : (
          <div className="flex-1" />
        )}

        {/* Right Status & Actions */}
        <div className="flex items-center gap-2 shrink-0">
          {headerRight}
          <Badge
            variant="outline"
            className="hidden sm:inline-flex items-center gap-1.5 font-normal text-xs"
          >
            {isOnline ? (
              <>
                <Wifi className="h-3 w-3 text-[var(--success)]" />
                <span>Siap Offline</span>
              </>
            ) : (
              <>
                <WifiOff className="h-3 w-3 text-[var(--warning)]" />
                <span>Mode Offline</span>
              </>
            )}
          </Badge>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1">
        {isRouteLocked ? (
          <div className="mx-auto max-w-md px-4 py-20 text-center space-y-3">
            <Lock className="mx-auto h-8 w-8 text-muted-foreground" />
            <p className="text-sm font-medium text-foreground">
              Halaman ini dilindungi Sandi Owner.
            </p>
            <p className="text-xs text-muted-foreground">
              Masukkan Sandi Owner untuk melanjutkan.
            </p>
          </div>
        ) : (
          children
        )}
      </main>

      {/* Owner PIN Gate Dialog */}
      <PinVerifyDialog
        open={Boolean(pendingRoute) || isRouteLocked}
        onOpenChange={(open) => {
          if (!open) {
            if (isRouteLocked) {
              router.replace("/pos");
            }
            setPendingRoute(null);
          }
        }}
        pinType="owner"
        title="Masukkan Sandi Owner"
        description="Menu Edit Harga, Atur Promo, dan Pengaturan dilindungi Sandi Owner."
        onVerified={() => {
          unlockOwnerSession();
          if (pendingRoute) {
            const target = pendingRoute;
            setPendingRoute(null);
            router.push(target);
          }
        }}
      />
    </div>
  );
}
