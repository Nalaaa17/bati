# Product Requirements Document (PRD) — Bati

| Informasi Dokumen | Detail |
| :--- | :--- |
| **Nama Produk** | **Bati** (Kasir Lokal UMKM) |
| **Versi Dokumen** | 1.0 (Full MVP Specification) |
| **Tanggal** | 26 Desember 2026 |
| **Arsitektur** | Local-First Progressive Web App (PWA) |
| **Target Hosting** | Vercel (Frontend-Only, Biaya Server Rp 0) |
| **Status** | Siap Dikembangkan |

---

## 1. Latar Belakang & Ringkasan Produk

### 1.1 Masalah yang Diselesaikan
Banyak pelaku UMKM di Indonesia (warung makan, kedai kopi, toko kelontong, dan ritel skala kecil) membutuhkan pencatatan kasir yang rapi, cetak struk, serta laporan penjualan harian. Namun, mayoritas aplikasi kasir modern memiliki tiga hambatan utama:
1. **Biaya langganan bulanan** yang memberatkan usaha skala mikro.
2. **Ketergantungan penuh pada internet**, sehingga kasir macet saat Wi-Fi atau sinyal toko terganggu.
3. **Biaya server/database di sisi pengembang** jika ingin menyediakan aplikasi gratis secara masif (limit *free tier* Supabase, MySQL, dll.).

### 1.2 Solusi: Bati
**Bati** (diambil dari bahasa Sunda/Jawa yang berarti *untung/laba*) adalah aplikasi kasir (*Point of Sale*) berbasis web dengan arsitektur **Local-First**. Vercel hanya bertugas mengirimkan aset *frontend* (HTML/CSS/JS), sementara seluruh data profil toko, produk, stok, promo, member, shift, dan transaksi disimpan langsung di memori penyimpanan perangkat (*hardware*) pengguna melalui **IndexedDB**.

### 1.3 Tujuan Utama (Goals)
* **100% Gratis Selamanya:** Rp 0 biaya database bagi pengembang dan Rp 0 biaya langganan bagi UMKM.
* **Offline-First & Super Cepat:** Setelah kunjungan pertama (dan instalasi PWA), aplikasi berjalan 100% offline dengan waktu baca-tulis transaksi di bawah `100ms`.
* **Modular & Ramah Pemula:** Fitur tambahan seperti **Member** dan **Mode Shift** dapat diaktifkan atau dimatikan lewat *toggle* agar tampilan tetap sederhana bagi usaha yang dijaga pemilik sendiri.

---

## 2. Target Pengguna (User Personas)

1. **Pemilik UMKM Mandiri (Solo Owner)**
   * *Profil:* Penjaga warung, kedai minuman, atau toko kelontong yang melayani pelanggan sendiri.
   * *Kebutuhan:* Setup cepat tanpa login rumit, langsung transaksi, cetak struk/simpan PDF, dan unduh laporan Excel di akhir hari. Biasanya mematikan Mode Shift.
2. **Pemilik UMKM dengan Karyawan (Multi-Shift Owner)**
   * *Profil:* Pemilik kedai kopi atau ritel kecil yang memiliki 1–3 karyawan bergantian shift pada 1 perangkat kasir (tablet/HP/laptop).
   * *Kebutuhan:* Mode Shift aktif untuk memantau omzet per shift, PIN lokal untuk mengunci menu sensitif (Edit Harga, Atur Promo, Pengaturan), serta fitur Member & Promo untuk meningkatkan retensi pelanggan.
3. **Kasir / Karyawan**
   * *Profil:* Operator harian di meja kasir.
   * *Kebutuhan:* Antarmuka bersih, angka harga jelas dibaca, proses input pesanan hingga cetak struk atau kirim WA dalam beberapa ketukan saja.

---

## 3. Identitas Visual & Prinsip Desain

* **Logo:** Monogram huruf **"B"** bernuansa Nusantara modern (perpaduan motif batik & tangkai padi) dengan aksen emas, tanpa teks tambahan di bawahnya.
* **Arah Desain:** *Clean Bright White* / **Swiss Minimalism** (terinspirasi dari Square POS & Linear Light Mode).
* **UI Framework:** Tailwind CSS + **DaisyUI** + Lucide Icons.
* **Prinsip Utama:**
  * Latar belakang putih bersih (`#FFFFFF`) dan abu sangat terang (`#F7F7F5`) dengan *hairline border* `1px` (`#E5E5E5`).
  * Kontras teks tinggi (`#111111`) dan angka menggunakan font *monospace* (`tabular-nums`) agar nominal harga dan kembalian sejajar dan cepat dibaca.
  * Sentuhan aksen emas elegan untuk elemen identitas brand, serta warna semantik tegas (hijau untuk status aktif/kembalian, merah untuk stok menipis/habis dan aksi destruktif).

---

## 4. Arsitektur Teknis & Tech Stack

| Lapisan | Teknologi | Fungsi & Alasan Pemilihan |
| :--- | :--- | :--- |
| **Framework** | Next.js (App Router) + TypeScript | Performa tinggi, struktur rapi, *deployment* instan ke Vercel. |
| **Styling** | Tailwind CSS + DaisyUI | Komponen UI konsisten (*drawer*, modal, *toggle*, tabel) tanpa *bloat*. |
| **Database Lokal** | IndexedDB via **Dexie.js** | Kapasitas besar (ratusan MB–GB di *hardware* perangkat), mendukung *query* terstruktur dan penyimpanan gambar Base64/Blob. |
| **Storage Safety** | Persistent Storage API (`navigator.storage.persist()`) | Meminta izin browser agar data kasir tidak dihapus otomatis saat memori perangkat menipis. |
| **Offline Engine** | PWA (Service Worker + `manifest.json`) | Memungkinkan *Add to Home Screen* dan akses 100% offline. |
| **Export Excel** | SheetJS (`xlsx`) | Membuat file `.xlsx` multi-sheet langsung di browser tanpa server. |
| **Integrasi WA** | Click-to-Chat (`https://wa.me/...`) | Mengirim struk & kode OTP lokal lewat WA admin di perangkat kasir (gratis, tanpa API berbayar, 0% risiko *banned*). |

---

## 5. Spesifikasi Fungsional & Alur Pengguna (User Flow)

### 5.1 Landing Page (`/`)
* **Konten:** Logo **Bati**, penjelasan singkat keunggulan (Gratis, Offline-Ready, Data Aman di Perangkat Sendiri), pratinjau visual struk/kasir, dan tombol utama **"Mulai / Pakai Aplikasi"**.
* **Logika Pengalihan Otomatis:**
  * Saat halaman dimuat, sistem mengecek tabel `storeProfile` di IndexedDB.
  * Jika data profil **belum ada**, tombol utama mengarah ke **Onboarding Langkah 1**.
  * Jika data profil **sudah ada**, teks tombol berubah menjadi **"Buka Kasir"** (dan langsung mengarah ke `/pos`). Tersedia pula opsi sekunder **"Reset Data Toko"** dengan modal konfirmasi ganda.

---

### 5.2 Onboarding — Setup Awal 3 Langkah (`/onboarding`)
Dirancang agar UMKM bisa siap berjualan dalam waktu kurang dari 3 menit:

#### Langkah 1: Profil UMKM / Usaha
* **Field Input:**
  * Nama UMKM / Usaha *(Wajib)*.
  * Upload Logo Usaha *(Opsional, maks. 2MB, dikonversi ke Base64 dan disimpan di IndexedDB)*.
  * Jenis Usaha *(Dropdown: Kedai Kopi, Warung Makan, Toko Kelontong, Retail, Jasa/Lainnya)*.
  * Alamat Usaha *(Opsional)*.
  * Kontak / No. WhatsApp *(Opsional)*.
* **Fitur Tambahan:** Pratinjau **Kop Struk secara *Live*** di sisi kanan layar agar pemilik langsung melihat tampilan struknya.

#### Langkah 2: Input Produk & Stok Awal
* **Field Input Cepat:** Nama Barang + Jumlah Stok Awal (tekan `Enter` untuk langsung menambah baris ke tabel).
* **Aksi:** Hapus baris produk, atau tombol **"Isi Contoh Cepat"** untuk keperluan uji coba.
* **Validasi:** Minimal 1 produk harus ditambahkan sebelum lanjut ke Langkah 3.

#### Langkah 3: Atur Harga Jual
* Menampilkan seluruh produk dari Langkah 2 dalam bentuk tabel rapi.
* Pemilik mengisi **Harga Jual (Rp)** untuk masing-masing produk.
* Klik **"Selesai & Masuk Kasir"** → Sistem menyimpan `storeProfile`, `products`, `settings` (default), dan membuka `shift` pertama (jika Mode Shift aktif), lalu masuk ke **Tampilan Utama Kasir**.

---

### 5.3 Tampilan Utama Kasir / POS (`/pos`)

#### A. Tahap Awal Pesanan (Dinamis sesuai Toggle Fitur Member)
* **Jika `settings.enableMember === true`:**
  * Di bagian atas panel pesanan (atau modal singkat sebelum input pesanan baru), tersedia bar pemilihan pelanggan dengan 3 aksi:
    1. **Pilih Member:** Pencarian cepat berdasarkan Nama atau Nomor WA dari tabel `members`.
    2. **Lewati:** Melanjutkan transaksi sebagai Pelanggan Umum (*Guest*).
    3. **Tambah Member Langsung:** Membuka modal pendaftaran member baru (termasuk alur verifikasi OTP WA) tanpa meninggalkan halaman kasir.
* **Jika `settings.enableMember === false`:**
  * Bar pemilihan member disembunyikan sepenuhnya; kasir langsung mengklik produk untuk pesanan.

#### B. Katalog Produk & Keranjang Pesanan
* **Panel Kiri (Katalog):**
  * Pencarian produk *real-time* di *top bar*.
  * Kartu produk menampilkan Nama, Harga (jika sedang promo, harga normal dicoret dan harga promo ditampilkan menonjol), serta sisa stok.
  * Produk dengan stok `0` otomatis dinonaktifkan (*disabled*) dengan penanda **"Habis"**.
  * Tersedia tab/bagian khusus untuk memilih **Paket Bundling** yang sedang aktif.
* **Panel Kanan (Keranjang & Pembayaran):**
  * Daftar item pesanan dengan tombol `−` / `+` untuk ubah kuantitas (tervalidasi agar tidak melebihi stok tersedia).
  * **Kolom Voucher:** Kasir dapat memilih atau mengetik kode voucher aktif; sistem otomatis memvalidasi minimal belanja dan menghitung potongan.
  * **Ringkasan Angka:** Subtotal, Total Diskon (Promo Barang + Bundling + Voucher), dan **Total Bayar**.
  * **Pembayaran Tunai:** Input nominal uang diterima + tombol cepat (*Uang Pas*, `20rb`, `50rb`, `100rb`) + kalkulasi **Kembalian** otomatis (menampilkan peringatan merah jika uang kurang).

#### C. Aksi Checkout (Bagian Bawah Panel Pesanan)
1. **Tombol Utama — "Simpan & Cetak Struk":**
   * Menyimpan data transaksi ke tabel `transactions`.
   * Otomatis memotong stok di tabel `products` (termasuk seluruh produk komponen jika item berupa *bundling*).
   * Membuka **Modal Struk** (format 58mm/80mm berisi Logo, Nama UMKM, Alamat, Kontak, No. Struk, Waktu, Nama Member jika ada, rincian item, rincian promo/voucher, Total, Tunai, Kembalian) dengan tombol **"Print Struk"** (`window.print()`).
2. **Tombol Sekunder — "Kirim ke WA":** *(Hanya muncul jika `settings.enableMember === true`)*
   * Muncul pada layar checkout / modal struk setelah transaksi tersimpan.
   * Menyusun teks struk berformat rapi dan membuka `https://wa.me/{nomor_member}?text={encoded_struk}` menggunakan WhatsApp admin di perangkat kasir.

---

### 5.4 Navbar Tersembunyi (Menu Garis 3 / Hamburger di Pojok Kiri Atas)

Saat ikon garis 3 diklik, muncul *drawer* navigasi dari sisi kiri dengan daftar menu berikut:

#### 1. Kasir Utama (`/pos`)
Kembali ke layar transaksi utama.

#### 2. Edit Stok (`/stok`)
* Tabel seluruh produk dengan tampilan stok saat ini.
* Tombol penyesuaian cepat (`-1`, `+1`, `+10`) dan input angka langsung (*inline edit*).
* Setiap perubahan langsung tersimpan otomatis ke IndexedDB tanpa tombol simpan berulang.

#### 3. Edit Harga & Produk (`/harga`)
* Form tambah produk baru (Nama, Harga, Stok Awal).
* Tabel daftar produk dengan *inline edit* untuk Nama Produk dan Harga Jual (Rp), serta tombol Hapus Produk.

#### 4. Atur Promo (`/promo`)
Mendukung 3 jenis promo yang dapat diaktifkan/dinonaktifkan secara independen:
* **Promo Harga Barang (`item_discount`):** Pilih 1 atau beberapa produk, tentukan tipe potongan (**Persentase `%`** atau **Nominal `Rp`**), dan nilai diskon.
* **Promo Bundling (`bundling`):** Buat nama paket (misal *"Paket Kopi + Roti"*), pilih kombinasi produk beserta jumlahnya, lalu tentukan **Harga Paket Khusus**. Saat terjual di POS, stok masing-masing produk di dalam paket otomatis terpotong.
* **Voucher (`voucher`):** Buat Kode Voucher (misal `HEMAT10`), tipe potongan (`%` atau `Rp`), nilai diskon, dan **Minimal Belanja (Rp)** (opsional).
* Setiap promo memiliki *toggle* **Aktif/Nonaktif** serta aksi Edit & Hapus.

#### 5. Kelola Member (`/member`) *(Kondisional: hanya tampil jika `enableMember === true`)*
* **CRUD Lengkap:**
  * **Lihat & Cari Member:** Daftar seluruh member beserta status verifikasi (`Terverifikasi` / `Belum Verifikasi`), nomor WA, dan jumlah transaksi.
  * **Tambah Member (dengan Verifikasi OTP WA Lokal):**
    1. Kasir input **Nama** dan **Nomor WA** (sistem otomatis menormalisasi awalan `08...` menjadi `628...` dan menolak nomor duplikat).
    2. Klik **"Kirim Kode Verifikasi"** → JavaScript men-*generate* kode acak **4 digit** di memori lokal, lalu membuka `wa.me` berisi pesan: *"Halo Kak [Nama], kode verifikasi member [Nama UMKM] Anda adalah: *[KODE]*. Mohon sebutkan ke kasir."*
    3. Pelanggan membacakan kode yang masuk ke WA mereka → Kasir menginput 4 digit kode di layar Bati.
    4. Jika cocok, member tersimpan dengan `isVerified: true`.
    5. Tersedia tombol **"Lewati Verifikasi"** (untuk kondisi antrean ramai) agar member tetap tersimpan dengan `isVerified: false`.
  * **Edit Member:** Ubah nama atau nomor WA (jika nomor berubah, status verifikasi di-reset dan dapat diverifikasi ulang).
  * **Hapus Member:** Menghapus data member dari IndexedDB (riwayat transaksi lama tetap tersimpan).

#### 6. Akhiri Shift (`/shift`)
* **Jika `settings.enableShift === true`:**
  * Menampilkan kartu metrik shift berjalan: **Total Omzet**, **Total Transaksi**, **Total Item Terjual**, dan **Waktu Mulai Shift**.
  * Tabel riwayat transaksi pada shift aktif dilengkapi tombol **Cetak Ulang Struk**.
  * Tombol **"Konfirmasi Akhiri Shift"**: Mengarsipkan shift saat ini (`status: 'closed'`, mencatat `closedAt` dan total akhir), lalu otomatis membuka shift baru dari Rp 0.
* **Jika `settings.enableShift === false`:**
  * Menampilkan ringkasan **Penjualan Hari Ini** dan riwayat transaksi harian tanpa tombol tutup shift.

#### 7. Cetak ke Excel (`.xlsx`)
* Aksi langsung dari navbar (atau halaman Shift) menggunakan **SheetJS (`xlsx`)**.
* Menghasilkan 1 file Excel `Laporan_[NamaUMKM]_[YYYY-MM-DD].xlsx` berisi multi-sheet:
  1. `Ringkasan Shift` (Rekap omzet & transaksi per shift).
  2. `Riwayat Transaksi` (No. Struk, Waktu, Member, Subtotal, Diskon/Promo, Total, Tunai, Kembalian).
  3. `Detail Item Terjual` (Breakdown per produk terjual untuk analisis produk terlaris).
  4. `Stok Produk` (Nama produk, harga normal, sisa stok terkini).
  5. `Data Member` *(otomatis disertakan jika `enableMember === true`)*.

#### 8. Pengaturan (`/pengaturan`)
* **Edit Profil Usaha:** Ubah Nama UMKM, Logo, Jenis Usaha, Alamat, dan Kontak.
* **Toggle Fitur Member (`Aktif` / `Nonaktif`):** Mengontrol visibilitas menu *Kelola Member* di navbar, pilihan member di awal POS, dan tombol *Kirim ke WA*.
* **Toggle Mode Shift (`Aktif` / `Nonaktif`):** Mengaktifkan atau mematikan alur buka-tutup shift.
* **PIN Lokal (Owner Mode):** Opsional 4–6 digit PIN yang disimpan lokal untuk mengunci akses ke menu *Edit Harga*, *Atur Promo*, dan *Pengaturan*.
* **Backup & Restore Lokal:** Tombol **Export Backup (`.json`)** dan **Import Restore (`.json`)** seluruh tabel IndexedDB untuk jaring pengaman saat ganti perangkat.

---

## 6. Skema Database Lokal (IndexedDB / Dexie.js)

```typescript
// Ringkasan Struktur Tabel Dexie.js (Database: BatiLocalDB)

export interface StoreProfile {
  id: 'main'; // Singleton
  name: string;
  businessType: string;
  address: string;
  contact: string;
  logoBase64: string; // Kosong jika tanpa logo
  updatedAt: string;
}

export interface AppSettings {
  id: 'main'; // Singleton
  enableMember: boolean; // Default: false
  enableShift: boolean;  // Default: true
  ownerPin: string | null; // Disimpan sebagai hash/string lokal
}

export interface Product {
  id?: number; // Auto-increment
  name: string;
  price: number;
  stock: number;
  createdAt: string;
  updatedAt: string;
}

export interface Promo {
  id?: number; // Auto-increment
  type: 'item_discount' | 'bundling' | 'voucher';
  name: string;
  code?: string; // Khusus voucher (uppercase, unik)
  discountType?: 'percent' | 'fixed'; // Untuk item_discount & voucher
  discountValue?: number;
  bundlePrice?: number; // Khusus bundling
  bundleItems?: Array<{ productId: number; qty: number }>; // Khusus bundling
  targetProductIds?: number[]; // Khusus item_discount
  minPurchase?: number; // Khusus voucher
  isActive: boolean;
  createdAt: string;
}

export interface Member {
  id?: number; // Auto-increment
  name: string;
  phone: string; // Unik, format '628xxxxxxxxxx'
  isVerified: boolean;
  createdAt: string;
}

export interface Shift {
  id?: number; // Auto-increment
  status: 'open' | 'closed';
  startedAt: string;
  endedAt: string | null;
  totalRevenue: number;
  totalTransactions: number;
  totalItems: number;
}

export interface Transaction {
  id?: number; // Auto-increment
  trxCode: string; // Unik, misal 'TRX-2612-0001'
  shiftId: number | null;
  memberId: number | null;
  memberName?: string;
  memberPhone?: string;
  items: Array<{
    type: 'product' | 'bundling';
    refId: number;
    name: string;
    normalPrice: number;
    finalPrice: number;
    qty: number;
    subtotal: number;
  }>;
  subtotal: number;
  discountTotal: number;
  voucherCode?: string | null;
  total: number;
  cashReceived: number;
  change: number;
  createdAt: string;
}
```

---

## 7. Aturan Bisnis & Penanganan Edge Cases

1. **Prioritas & Kombinasi Promo:**
   * Jika sebuah produk memiliki *Promo Harga Barang* aktif, harga promo otomatis diterapkan saat dimasukkan ke keranjang.
   * *Voucher* dihitung dari subtotal keranjang setelah diskon barang/bundling, dengan syarat memenuhi `minPurchase`. Maksimal 1 voucher per transaksi.
2. **Stok Bundling:**
   * Paket *bundling* hanya bisa diklik di POS jika seluruh produk penyusunnya memiliki stok yang mencukupi. Saat checkout, stok masing-masing produk penyusun langsung dipotong sesuai kuantitas paket.
3. **Normalisasi Nomor WA:**
   * Input `0812-3456-7890` atau `+62 812 3456 7890` otomatis dibersihkan dari spasi/tanda baca dan disimpan sebagai `6281234567890` agar link `wa.me` selalu valid.
4. **Kondisi Offline saat Kirim WA:**
   * Transaksi tetap tersimpan sukses di IndexedDB dan struk tetap bisa dicetak secara offline. Jika kasir menekan *"Kirim ke WA"* saat offline, browser tetap membuka aplikasi WhatsApp dan pesan akan otomatis terkirim oleh WhatsApp begitu sinyal kembali.
5. **Pencegahan Kehilangan Data:**
   * Aplikasi otomatis memanggil `navigator.storage.persist()` saat selesai onboarding dan menampilkan pengingat berkala agar pemilik melakukan *Export Excel* atau *Backup JSON* secara rutin.

---

## 8. Kebutuhan Non-Fungsional (NFR)

* **Performa:** Penyimpanan transaksi + pemotongan stok di IndexedDB `< 100ms`; pencarian produk/member `< 50ms`.
* **Ketersediaan Offline:** 100% fitur inti (POS, Stok, Harga, Promo, Shift, Cetak Struk, Export Excel, Backup JSON) berfungsi penuh tanpa internet setelah kunjungan pertama.
* **Responsivitas:** Layout adaptif untuk Smartphone (layar vertikal), Tablet Kasir (split 2 kolom), dan Desktop/Laptop.
* **Kompatibilitas Cetak:** CSS `@media print` khusus untuk kertas struk thermal **58mm** dan **80mm** tanpa memunculkan elemen navigasi web.
* **Privasi:** Zero-telemetry untuk data bisnis; tidak ada data omzet, produk, atau nomor pelanggan yang dikirim ke server mana pun.

---

## 9. Roadmap Pengembangan

| Fase | Fokus Utama | Deliverable |
| :--- | :--- | :--- |
| **Fase 1: Core MVP** | Fondasi & Transaksi Dasar | Setup Next.js + Tailwind + DaisyUI + Dexie.js, Landing Page, Onboarding 3 Langkah, Layar POS + Cetak Struk Thermal, Menu Garis 3 (Edit Stok, Edit Harga, Export Excel, Edit Profil). |
| **Fase 2: Modul Modular** | Member, WA & Promo | Toggle Fitur Member, CRUD Member + Verifikasi OTP WA Lokal, Pilihan Member di Awal POS, Tombol Kirim Struk ke WA, dan Modul Atur Promo (Diskon Barang, Bundling, Voucher). |
| **Fase 3: Operasional & PWA** | Shift, Keamanan & Offline | Toggle Mode Shift, Halaman Akhiri Shift, PIN Lokal (Owner Mode), Backup/Restore JSON, dan konfigurasi PWA penuh (*Service Worker* + *Manifest*). |
| **Fase 4: Ekspansi (Opsional)** | Cloud Sync Gratis | Integrasi opsional *Batch Sync* ke Google Sheets milik pengguna saat Closing Shift (via Apps Script / Google Sheets API scope `drive.file`). |