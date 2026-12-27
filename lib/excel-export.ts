import * as XLSX from "xlsx";
import { db } from "./db";
import { getDefaultCategory } from "./categories";
import { formatDateTime } from "./format";

function safeCell(val: string): string {
  if (/^[=+\-@]/.test(val)) {
    return `'${val}`;
  }
  return val;
}

export async function exportBatiExcel(): Promise<string> {
  const [storeProfile, settings, shifts, transactions, products, members] =
    await Promise.all([
      db.storeProfile.get("main"),
      db.settings.get("main"),
      db.shifts.toArray(),
      db.transactions.orderBy("id").reverse().toArray(),
      db.products.toArray(),
      db.members.toArray(),
    ]);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Ringkasan (Shift & Total)
  const shiftRows =
    shifts.length > 0
      ? shifts.map((s) => ({
          "ID Shift": s.id,
          Status: s.status === "open" ? "Aktif" : "Ditutup",
          "Waktu Buka": formatDateTime(s.startedAt),
          "Waktu Tutup": s.endedAt ? formatDateTime(s.endedAt) : "-",
          "Jumlah Transaksi": s.totalTransactions,
          "Item Terjual": s.totalItems,
          "Total Omzet (Rp)": s.totalRevenue,
        }))
      : [
          {
            "ID Shift": "-",
            Status: "Harian",
            "Waktu Buka": "-",
            "Waktu Tutup": "-",
            "Jumlah Transaksi": transactions.length,
            "Item Terjual": transactions.reduce(
              (acc, t) => acc + t.items.reduce((s, i) => s + i.qty, 0),
              0
            ),
            "Total Omzet (Rp)": transactions.reduce((acc, t) => acc + t.total, 0),
          },
        ];
  const wsRingkasan = XLSX.utils.json_to_sheet(shiftRows);
  XLSX.utils.book_append_sheet(wb, wsRingkasan, "Ringkasan");

  // Sheet 2: Riwayat Transaksi
  const trxRows = transactions.map((t) => ({
    "No. Struk": safeCell(t.trxCode),
    Waktu: formatDateTime(t.createdAt),
    "ID Shift": t.shiftId ?? "-",
    Member: safeCell(t.memberName ?? "Umum"),
    "Subtotal (Rp)": t.subtotal,
    "Diskon Produk/Bundling (Rp)":
      t.itemDiscountTotal ?? (t.voucherCode ? 0 : t.discountTotal),
    "Diskon Voucher (Rp)":
      t.voucherDiscountTotal ??
      (t.voucherCode ? t.discountTotal : 0),
    Voucher: safeCell(t.voucherCode ?? "-"),
    "Total Bayar (Rp)": t.total,
    Metode: t.paymentMethod === "qris" ? "QRIS" : "Tunai",
    "Tunai (Rp)": t.cashReceived,
    "Kembalian (Rp)": t.change,
  }));
  const wsTrx = XLSX.utils.json_to_sheet(
    trxRows.length > 0
      ? trxRows
      : [{ "No. Struk": "Belum ada transaksi" }]
  );
  XLSX.utils.book_append_sheet(wb, wsTrx, "Riwayat Transaksi");

  // Sheet 3: Detail Item Terjual
  const itemRows: Array<Record<string, string | number>> = [];
  for (const t of transactions) {
    for (const item of t.items) {
      itemRows.push({
        "No. Struk": safeCell(t.trxCode),
        Waktu: formatDateTime(t.createdAt),
        "Nama Item": safeCell(item.name),
        Tipe: item.type === "bundling" ? "Bundling" : "Produk",
        Qty: item.qty,
        "Harga Normal (Rp)": item.normalPrice,
        "Harga Jual (Rp)": item.finalPrice,
        "Subtotal (Rp)": item.subtotal,
      });
    }
  }
  const wsItems = XLSX.utils.json_to_sheet(
    itemRows.length > 0 ? itemRows : [{ "No. Struk": "Belum ada item terjual" }]
  );
  XLSX.utils.book_append_sheet(wb, wsItems, "Detail Item Terjual");

  // Sheet 4: Sisa Stok
  const fallbackCat = getDefaultCategory(storeProfile?.businessType);
  const stockRows = products.map((p) => ({
    "Nama Produk": safeCell(p.name),
    Kategori: safeCell(p.category?.trim() || fallbackCat),
    "Harga Normal (Rp)": p.price,
    "Sisa Stok": p.stock,
    Status: p.stock <= 0 ? "Habis" : "Tersedia",
  }));
  const wsStok = XLSX.utils.json_to_sheet(
    stockRows.length > 0 ? stockRows : [{ "Nama Produk": "Belum ada produk" }]
  );
  XLSX.utils.book_append_sheet(wb, wsStok, "Sisa Stok");

  // Sheet 4 (Opsional): Data Member jika fitur member aktif
  if (settings?.enableMember && members.length > 0) {
    const memberRows = members.map((m) => ({
      Nama: safeCell(m.name),
      "No. WhatsApp": safeCell(m.phone),
      Status: m.isVerified ? "Terverifikasi" : "Belum Verifikasi",
      "Terdaftar Sejak": formatDateTime(m.createdAt),
    }));
    const wsMembers = XLSX.utils.json_to_sheet(memberRows);
    XLSX.utils.book_append_sheet(wb, wsMembers, "Data Member");
  }

  const safeName = (storeProfile?.name || "Bati_UMKM").replace(
    /[^a-zA-Z0-9_-]+/g,
    "_"
  );
  const dateStr = new Date().toISOString().slice(0, 10);
  const filename = `Laporan_${safeName}_${dateStr}.xlsx`;

  XLSX.writeFile(wb, filename);
  return filename;
}
