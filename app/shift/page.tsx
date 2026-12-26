"use client";

import React, { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Clock,
  Eye,
  FileSpreadsheet,
  LogOut,
  MessageCircle,
  Play,
  Printer,
  Receipt,
} from "lucide-react";
import { BatiShell } from "@/components/bati-shell";
import { ThermalReceipt } from "@/components/thermal-receipt";
import { PinVerifyDialog } from "@/components/pin-verify-dialog";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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
import { exportBatiExcel } from "@/lib/excel-export";
import {
  buildWaReceiptText,
  formatDateTime,
  formatRupiah,
  formatTimeOnly,
} from "@/lib/format";
import type { Transaction } from "@/lib/types";
import { toast } from "sonner";

export default function ShiftPage() {
  const router = useRouter();
  const {
    storeProfile,
    settings,
    activeShift,
    shifts,
    transactions,
    closeActiveShift,
    openNewShift,
  } = useBati();

  const [reprintTrx, setReprintTrx] = useState<Transaction | null>(null);
  const [detailTrx, setDetailTrx] = useState<Transaction | null>(null);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [shiftPinAction, setShiftPinAction] = useState<"close" | "open" | null>(
    null
  );
  const [todayPrefix, setTodayPrefix] = useState("");

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      setTodayPrefix(new Date().toISOString().slice(0, 10));
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  const latestClosedShift = useMemo(() => {
    const closed = shifts.filter((s) => s.status === "closed");
    return closed.length > 0 ? closed[closed.length - 1] : null;
  }, [shifts]);

  const visibleTransactions = useMemo(() => {
    if (settings.enableShift) {
      if (activeShift) {
        return transactions.filter((t) => t.shiftId === activeShift.id);
      }
      if (latestClosedShift) {
        return transactions.filter((t) => t.shiftId === latestClosedShift.id);
      }
      return [];
    }
    if (!todayPrefix) return transactions;
    return transactions.filter((t) => t.createdAt.startsWith(todayPrefix));
  }, [
    settings.enableShift,
    activeShift,
    latestClosedShift,
    transactions,
    todayPrefix,
  ]);

  const summary = useMemo(() => {
    if (settings.enableShift) {
      if (activeShift) {
        return {
          revenue: activeShift.totalRevenue,
          count: activeShift.totalTransactions,
          items: activeShift.totalItems,
          startedAt: formatTimeOnly(activeShift.startedAt),
        };
      }
      if (latestClosedShift) {
        return {
          revenue: latestClosedShift.totalRevenue,
          count: latestClosedShift.totalTransactions,
          items: latestClosedShift.totalItems,
          startedAt: "Shift Ditutup",
        };
      }
      return {
        revenue: 0,
        count: 0,
        items: 0,
        startedAt: "Belum Ada Shift",
      };
    }
    return {
      revenue: visibleTransactions.reduce((acc, t) => acc + t.total, 0),
      count: visibleTransactions.length,
      items: visibleTransactions.reduce(
        (acc, t) => acc + t.items.reduce((s, i) => s + i.qty, 0),
        0
      ),
      startedAt: "Hari Ini",
    };
  }, [
    settings.enableShift,
    activeShift,
    latestClosedShift,
    visibleTransactions,
  ]);

  const handleRequestCloseShift = () => {
    if (settings.shiftPin) {
      setShiftPinAction("close");
    } else {
      setConfirmCloseOpen(true);
    }
  };

  const handleRequestOpenNewShift = () => {
    if (settings.shiftPin) {
      setShiftPinAction("open");
    } else {
      void handleOpenNewShift();
    }
  };

  const handleCloseShift = async () => {
    await closeActiveShift();
    setConfirmCloseOpen(false);
    toast.success("Shift ditutup dan diarsipkan.");
  };

  const handleOpenNewShift = async () => {
    await openNewShift();
    toast.success("Shift baru dibuka dari Rp 0.");
    router.push("/pos");
  };

  const handleExportExcelUi = async () => {
    try {
      const filename = await exportBatiExcel();
      toast.success(`Berhasil mengunduh ${filename}`);
    } catch {
      toast.error("Gagal mengekspor laporan Excel.");
    }
  };

  const handleSendWaDetail = (trx: Transaction) => {
    const store = storeProfile ?? {
      id: "main" as const,
      name: "Kedai Bati",
      businessType: "FnB",
      address: "",
      contact: "",
      logoBase64: "",
      updatedAt: "",
    };
    const text = buildWaReceiptText(store, trx);
    const url = trx.memberPhone
      ? `https://wa.me/${trx.memberPhone}?text=${encodeURIComponent(text)}`
      : `https://wa.me/?text=${encodeURIComponent(text)}`;
    window.open(url, "_blank", "noopener,noreferrer");
  };

  return (
    <BatiShell
      title={settings.enableShift ? "Akhiri Shift" : "Penjualan Hari Ini"}
    >
      <div className="mx-auto max-w-5xl p-4 sm:p-6 space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-bold tracking-tight">
              {settings.enableShift
                ? "Ringkasan Shift Berjalan"
                : "Penjualan Hari Ini"}
            </h1>
            <p className="text-sm text-muted-foreground">
              {settings.enableShift
                ? "Pantau omzet shift saat ini dan tutup shift saat pergantian kasir."
                : "Rekap seluruh transaksi hari ini (Mode Shift nonaktif)."}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button variant="outline" onClick={handleExportExcelUi}>
              <FileSpreadsheet className="mr-1.5 h-4 w-4 text-[var(--success)]" />
              Export Excel (.xlsx)
            </Button>

            {settings.enableShift ? (
              activeShift ? (
                <>
                  <Button onClick={handleRequestCloseShift}>
                    <LogOut className="mr-1.5 h-4 w-4" />
                    Konfirmasi Akhiri Shift
                  </Button>
                  <AlertDialog
                    open={confirmCloseOpen}
                    onOpenChange={setConfirmCloseOpen}
                  >
                    <AlertDialogContent>
                      <AlertDialogHeader>
                        <AlertDialogTitle>Akhiri shift sekarang?</AlertDialogTitle>
                        <AlertDialogDescription>
                          Shift berjalan dengan total omzet{" "}
                          <strong className="font-mono">
                            {formatRupiah(summary.revenue)}
                          </strong>{" "}
                          ({summary.count} transaksi) akan diarsipkan sebagai
                          shift tertutup.
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter>
                        <AlertDialogCancel>Batal</AlertDialogCancel>
                        <AlertDialogAction onClick={handleCloseShift}>
                          Ya, Akhiri Shift
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                </>
              ) : (
                <Button onClick={handleRequestOpenNewShift}>
                  <Play className="mr-1.5 h-4 w-4" />
                  Buka Shift Baru
                </Button>
              )
            ) : null}
          </div>
        </div>

        {/* 4 Kartu Metrik */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Total Omzet</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {formatRupiah(summary.revenue)}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Total Transaksi</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {summary.count}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">Item Terjual</p>
            <p className="mt-1 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              {summary.items}
            </p>
          </div>
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="text-xs text-muted-foreground">
              {settings.enableShift ? "Mulai Shift" : "Periode"}
            </p>
            <p className="mt-1 flex items-center gap-1.5 font-mono text-xl font-bold tabular-nums sm:text-2xl">
              <Clock className="h-4 w-4 text-[var(--success)]" />
              {summary.startedAt}
            </p>
          </div>
        </div>

        {/* Tabel Riwayat Transaksi */}
        <div className="rounded-lg border border-border bg-card overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-secondary/60">
                <TableHead>No. Struk</TableHead>
                <TableHead>Waktu</TableHead>
                <TableHead>Pelanggan</TableHead>
                <TableHead>Metode</TableHead>
                <TableHead className="text-right">Total Bayar</TableHead>
                <TableHead className="w-36 text-right">Struk</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {visibleTransactions.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={6} className="py-12 text-center">
                    <Receipt className="mx-auto mb-2 h-7 w-7 text-muted-foreground/50" />
                    <p className="text-sm text-muted-foreground">
                      Belum ada transaksi pada periode ini.
                    </p>
                  </TableCell>
                </TableRow>
              ) : (
                visibleTransactions.map((trx) => (
                  <TableRow key={trx.id}>
                    <TableCell className="font-mono text-xs font-semibold tabular-nums">
                      {trx.trxCode}
                    </TableCell>
                    <TableCell className="text-xs text-muted-foreground">
                      {formatDateTime(trx.createdAt)}
                    </TableCell>
                    <TableCell>
                      {trx.memberName ? (
                        <Badge variant="outline" className="text-[11px]">
                          {trx.memberName}
                        </Badge>
                      ) : (
                        <span className="text-xs text-muted-foreground">
                          Umum
                        </span>
                      )}
                    </TableCell>
                    <TableCell>
                      <Badge
                        variant="outline"
                        className="font-mono text-[11px] uppercase"
                      >
                        {trx.paymentMethod === "qris" ? "QRIS" : "Tunai"}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-mono font-semibold tabular-nums">
                      {formatRupiah(trx.total)}
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setDetailTrx(trx)}
                        >
                          <Eye className="mr-1.5 h-3.5 w-3.5" />
                          Detail
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setReprintTrx(trx)}
                        >
                          <Printer className="mr-1.5 h-3.5 w-3.5" />
                          Cetak Ulang
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Dialog Detail Transaksi */}
        <Dialog
          open={Boolean(detailTrx)}
          onOpenChange={(open) => {
            if (!open) setDetailTrx(null);
          }}
        >
          <DialogContent className="sm:max-w-[460px]">
            <DialogHeader>
              <DialogTitle>Detail Transaksi</DialogTitle>
            </DialogHeader>
            {detailTrx ? (
              <div className="space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-2 rounded-md border border-border bg-secondary/40 p-3 text-xs">
                  <div>
                    <span className="text-muted-foreground">No. Struk</span>
                    <p className="font-mono font-semibold tabular-nums">
                      {detailTrx.trxCode}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Waktu</span>
                    <p className="font-medium">
                      {formatDateTime(detailTrx.createdAt)}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Pelanggan</span>
                    <p className="font-medium">
                      {detailTrx.memberName || "Umum"}
                    </p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">
                      Metode Pembayaran
                    </span>
                    <p className="font-mono font-semibold uppercase">
                      {detailTrx.paymentMethod === "qris" ? "QRIS" : "Tunai"}
                    </p>
                  </div>
                </div>

                <div className="max-h-48 overflow-y-auto divide-y divide-border rounded-md border border-border px-3">
                  {detailTrx.items.map((item, idx) => (
                    <div
                      key={`${item.refId}-${idx}`}
                      className="flex items-center justify-between py-2 text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-medium truncate">{item.name}</p>
                        <p className="font-mono text-muted-foreground tabular-nums">
                          {item.qty} x {formatRupiah(item.finalPrice)}
                        </p>
                      </div>
                      <span className="font-mono font-semibold tabular-nums shrink-0">
                        {formatRupiah(item.subtotal)}
                      </span>
                    </div>
                  ))}
                </div>

                {(() => {
                  const itemDisc =
                    detailTrx.itemDiscountTotal ??
                    (detailTrx.voucherCode ? 0 : detailTrx.discountTotal);
                  const voucherDisc =
                    detailTrx.voucherDiscountTotal ??
                    (detailTrx.voucherCode
                      ? Math.max(0, detailTrx.discountTotal - itemDisc)
                      : 0);
                  return (
                    <div className="space-y-1 rounded-md border border-border bg-secondary/40 p-3 text-xs font-mono tabular-nums">
                      <div className="flex justify-between text-muted-foreground">
                        <span className="font-sans">Subtotal</span>
                        <span>{formatRupiah(detailTrx.subtotal)}</span>
                      </div>
                      {itemDisc > 0 ? (
                        <div className="flex justify-between text-[var(--success)]">
                          <span className="font-sans">
                            Hemat Bundling / Diskon Produk
                          </span>
                          <span>-{formatRupiah(itemDisc)}</span>
                        </div>
                      ) : null}
                      {voucherDisc > 0 ? (
                        <div className="flex justify-between text-[var(--success)]">
                          <span className="font-sans">
                            Voucher
                            {detailTrx.voucherCode
                              ? ` (${detailTrx.voucherCode})`
                              : ""}
                          </span>
                          <span>-{formatRupiah(voucherDisc)}</span>
                        </div>
                      ) : null}
                      <div className="flex justify-between border-t border-border pt-1.5 text-sm font-bold text-foreground">
                        <span className="font-sans">Total Bayar</span>
                        <span>{formatRupiah(detailTrx.total)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span className="font-sans">Tunai Diterima</span>
                        <span>{formatRupiah(detailTrx.cashReceived)}</span>
                      </div>
                      <div className="flex justify-between text-muted-foreground">
                        <span className="font-sans">Kembalian</span>
                        <span>{formatRupiah(detailTrx.change)}</span>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : null}
            <DialogFooter className="flex-wrap gap-2">
              {detailTrx && settings.enableMember ? (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => handleSendWaDetail(detailTrx)}
                >
                  <MessageCircle className="mr-1.5 h-4 w-4 text-[var(--success)]" />
                  Kirim ke WA
                </Button>
              ) : null}
              <Button
                type="button"
                onClick={() => {
                  if (detailTrx) {
                    const trx = detailTrx;
                    setDetailTrx(null);
                    setReprintTrx(trx);
                  }
                }}
              >
                <Printer className="mr-1.5 h-4 w-4" />
                Cetak Ulang Struk
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>

        {/* Dialog Cetak Ulang Struk */}
        <Dialog
          open={Boolean(reprintTrx)}
          onOpenChange={(open) => {
            if (!open) setReprintTrx(null);
          }}
        >
          <DialogContent className="sm:max-w-[380px]">
            <DialogHeader>
              <DialogTitle>Cetak Ulang Struk</DialogTitle>
            </DialogHeader>
            {reprintTrx ? (
              <div className="max-h-[55vh] overflow-y-auto rounded-md bg-secondary p-3">
                <ThermalReceipt
                  storeName={storeProfile?.name || "Kedai Bati"}
                  address={storeProfile?.address}
                  contact={storeProfile?.contact}
                  logoBase64={storeProfile?.logoBase64}
                  transaction={reprintTrx}
                />
              </div>
            ) : null}
            <DialogFooter>
              <Button variant="outline" onClick={() => setReprintTrx(null)}>
                Tutup
              </Button>
              <Button onClick={() => window.print()}>
                <Printer className="mr-1.5 h-4 w-4" />
                Print Struk
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
        {/* Dialog Verifikasi Sandi Shift */}
        <PinVerifyDialog
          open={Boolean(shiftPinAction)}
          onOpenChange={(open) => {
            if (!open) setShiftPinAction(null);
          }}
          pinType="shift"
          title={
            shiftPinAction === "close"
              ? "Masukkan Sandi Shift untuk Akhiri Shift"
              : "Masukkan Sandi Shift untuk Buka Shift Baru"
          }
          description="Sandi Shift diperlukan untuk memulai atau menutup sesi kasir."
          onVerified={() => {
            if (shiftPinAction === "close") {
              setShiftPinAction(null);
              setConfirmCloseOpen(true);
            } else if (shiftPinAction === "open") {
              setShiftPinAction(null);
              void handleOpenNewShift();
            }
          }}
        />
      </div>
    </BatiShell>
  );
}
