"use client";

import React from "react";
import { formatDateTime, formatRupiah } from "@/lib/format";
import type { Transaction } from "@/lib/types";

interface ThermalReceiptProps {
  storeName: string;
  address?: string;
  contact?: string;
  logoBase64?: string;
  transaction?: Transaction;
  paperWidth?: "58mm" | "80mm";
  isPreview?: boolean;
}

export function ThermalReceipt({
  storeName,
  address,
  contact,
  logoBase64,
  transaction,
  paperWidth = "58mm",
  isPreview = false,
}: ThermalReceiptProps) {
  const sampleItems = transaction?.items ?? [
    {
      type: "product" as const,
      refId: 1,
      name: "Es Kopi Susu Gula Aren",
      normalPrice: 18000,
      finalPrice: 18000,
      qty: 2,
      subtotal: 36000,
    },
    {
      type: "product" as const,
      refId: 3,
      name: "Roti Bakar Cokelat",
      normalPrice: 14000,
      finalPrice: 14000,
      qty: 1,
      subtotal: 14000,
    },
  ];

  const subtotal = transaction?.subtotal ?? 50000;
  const discountTotal = transaction?.discountTotal ?? 5000;
  const voucherCode = transaction?.voucherCode ?? (isPreview ? "HEMAT10" : null);
  const itemDiscount =
    transaction?.itemDiscountTotal ?? (voucherCode ? 0 : discountTotal);
  const voucherDiscount =
    transaction?.voucherDiscountTotal ??
    (voucherCode ? Math.max(0, discountTotal - itemDiscount) : 0);
  const total = transaction?.total ?? 45000;
  const cashReceived = transaction?.cashReceived ?? 50000;
  const change = transaction?.change ?? 5000;

  return (
    <div
      id={isPreview ? undefined : "thermal-receipt-print"}
      data-paper={paperWidth}
      className="mx-auto w-full max-w-[300px] rounded-md border border-border bg-white p-4 font-mono text-[11px] leading-relaxed text-[#111111] tabular-nums"
    >
      {/* Header Kop Struk */}
      <div className="flex flex-col items-center text-center">
        {logoBase64 ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={logoBase64}
            alt="Logo Usaha"
            className="mb-2 h-11 w-11 rounded object-contain grayscale contrast-125"
          />
        ) : null}
        <p className="text-xs font-bold uppercase tracking-wide">
          {storeName.trim() || "NAMA UMKM ANDA"}
        </p>
        {address?.trim() ? (
          <p className="mt-0.5 text-[10px] text-muted-foreground">{address}</p>
        ) : isPreview ? (
          <p className="mt-0.5 text-[10px] text-muted-foreground">
            Jl. Merdeka No. 12, Bandung
          </p>
        ) : null}
        {contact?.trim() ? (
          <p className="text-[10px] text-muted-foreground">WA: {contact}</p>
        ) : isPreview ? (
          <p className="text-[10px] text-muted-foreground">WA: 0812-3456-7890</p>
        ) : null}
      </div>

      <div className="my-2.5 border-t border-dashed border-neutral-300" />

      {/* Metadata Transaksi */}
      <div className="space-y-0.5 text-[10px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">No.</span>
          <span className="font-medium">
            {transaction?.trxCode ?? "TRX-2612-0001"}
          </span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Waktu</span>
          <span>
            {transaction
              ? formatDateTime(transaction.createdAt)
              : "26 Des 2026, 09:30"}
          </span>
        </div>
        {transaction?.memberName ? (
          <div className="flex justify-between">
            <span className="text-muted-foreground">Member</span>
            <span className="font-medium">{transaction.memberName}</span>
          </div>
        ) : null}
      </div>

      <div className="my-2.5 border-t border-dashed border-neutral-300" />

      {/* Daftar Item */}
      <div className="space-y-1.5">
        {sampleItems.map((item, idx) => (
          <div key={`${item.refId}-${idx}`}>
            <p className="font-medium">{item.name}</p>
            <div className="flex justify-between text-[10px] text-muted-foreground">
              <span>
                {item.qty} x {formatRupiah(item.finalPrice)}
              </span>
              <span className="font-medium text-foreground">
                {formatRupiah(item.subtotal)}
              </span>
            </div>
          </div>
        ))}
      </div>

      <div className="my-2.5 border-t border-dashed border-neutral-300" />

      {/* Ringkasan Bayar */}
      <div className="space-y-1 text-[11px]">
        <div className="flex justify-between">
          <span className="text-muted-foreground">Subtotal</span>
          <span>{formatRupiah(subtotal)}</span>
        </div>
        {itemDiscount > 0 ? (
          <div className="flex justify-between text-[var(--success)]">
            <span>Hemat Bundling/Produk</span>
            <span>-{formatRupiah(itemDiscount)}</span>
          </div>
        ) : null}
        {voucherDiscount > 0 ? (
          <div className="flex justify-between text-[var(--success)]">
            <span>Voucher{voucherCode ? ` (${voucherCode})` : ""}</span>
            <span>-{formatRupiah(voucherDiscount)}</span>
          </div>
        ) : null}
        <div className="flex justify-between border-t border-dashed border-neutral-300 pt-1 text-xs font-bold">
          <span>TOTAL</span>
          <span>{formatRupiah(total)}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-muted-foreground">Metode</span>
          <span className="font-semibold">
            {transaction?.paymentMethod === "qris" ? "QRIS" : "Tunai"}
          </span>
        </div>
        {transaction?.paymentMethod === "qris" ? null : (
          <>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tunai</span>
              <span>{formatRupiah(cashReceived)}</span>
            </div>
            <div className="flex justify-between font-semibold">
              <span>Kembalian</span>
              <span>{formatRupiah(change)}</span>
            </div>
          </>
        )}
      </div>

      <div className="my-2.5 border-t border-dashed border-neutral-300" />

      <p className="text-center text-[10px] text-muted-foreground">
        Terima kasih telah berbelanja!
      </p>
    </div>
  );
}
