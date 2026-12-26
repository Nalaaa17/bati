import type { StoreProfile, Transaction } from "./types";

export function formatRupiah(amount: number): string {
  const safe = Number.isFinite(amount) ? Math.round(amount) : 0;
  return `Rp ${safe.toLocaleString("id-ID")}`;
}

export function formatDateTime(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function formatTimeOnly(isoString: string): string {
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleTimeString("id-ID", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function normalizeWaPhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (!digits) return "";
  if (digits.startsWith("62")) return digits;
  if (digits.startsWith("0")) return `62${digits.slice(1)}`;
  if (digits.startsWith("8")) return `62${digits}`;
  return digits;
}

export function buildWaReceiptText(
  store: StoreProfile,
  trx: Transaction
): string {
  const lines: string[] = [
    `*${store.name}*`,
    store.address ? store.address : "",
    store.contact ? `Telp/WA: ${store.contact}` : "",
    "--------------------------------",
    `No: ${trx.trxCode}`,
    `Waktu: ${formatDateTime(trx.createdAt)}`,
    trx.memberName ? `Member: ${trx.memberName}` : "",
    "--------------------------------",
    ...trx.items.map(
      (item) =>
        `${item.name} x${item.qty} = ${formatRupiah(item.subtotal)}`
    ),
    "--------------------------------",
    `Subtotal: ${formatRupiah(trx.subtotal)}`,
  ];

  const itemDisc =
    trx.itemDiscountTotal ??
    (trx.voucherCode ? 0 : trx.discountTotal);
  const voucherDisc =
    trx.voucherDiscountTotal ??
    (trx.voucherCode ? Math.max(0, trx.discountTotal - itemDisc) : 0);

  if (itemDisc > 0) {
    lines.push(`Hemat Bundling/Produk: -${formatRupiah(itemDisc)}`);
  }
  if (voucherDisc > 0) {
    lines.push(
      `Voucher${trx.voucherCode ? ` (${trx.voucherCode})` : ""}: -${formatRupiah(voucherDisc)}`
    );
  }

  lines.push(
    `*Total: ${formatRupiah(trx.total)}*`,
    `Metode: ${trx.paymentMethod === "qris" ? "QRIS" : "Tunai"}`,
    ...(trx.paymentMethod === "qris"
      ? []
      : [
          `Tunai: ${formatRupiah(trx.cashReceived)}`,
          `Kembalian: ${formatRupiah(trx.change)}`,
        ]),
    "--------------------------------",
    "Terima kasih telah berbelanja!"
  );

  return lines.filter(Boolean).join("\n");
}
