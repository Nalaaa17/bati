# Spesifikasi Desain UI/UX & Sistem Desain — Bati

Dokumen ini adalah **Single Source of Truth** untuk implementasi antarmuka aplikasi kasir **Bati**. Seluruh keputusan visual mengacu pada kebutuhan fungsional di `prd_bati_aplikasi_kasir_lokal_umkm.md` serta mematuhi aturan *anti-slop* dan standar komponen di `skill.md`.

---

## 1. Override UI Framework & Pemetaan Komponen `shadcn/ui`

Sesuai kesepakatan arsitektur UI terbaru, implementasi **beralih dari DaisyUI ke `shadcn/ui` + Tailwind CSS + Lucide Icons** (menggunakan primitif Radix UI yang aksesibel, ringan, dan bebas *style bloat*).

### 1.1 Perintah Instalasi Komponen `shadcn/ui`

Jalankan perintah berikut saat fase inisialisasi proyek Next.js:

```bash
# 1. Inisialisasi shadcn/ui (pilih style: New York / Default, baseColor: Neutral, cssVariables: Yes)
npx shadcn@latest init

# 2. Instal seluruh komponen resmi yang dibutuhkan Bati
npx shadcn@latest add button card input label badge separator switch tabs table dialog alert-dialog sheet command select scroll-area tooltip sonner
```

### 1.2 Tabel Pemetaan Elemen PRD ke `shadcn/ui`

| Elemen / Fitur di `prd.md` | Komponen `shadcn/ui` | Ikon `lucide-react` Terkait | Catatan Implementasi |
| :--- | :--- | :--- | :--- |
| Navbar Tersembunyi (Garis 3) | `Sheet` (`side="left"`) | `Menu`, `X`, `Lock` | Lebar `280px`–`300px`, menampilkan menu dinamis & status shift. |
| Modal Struk Thermal (58mm/80mm) | `Dialog` | `Printer`, `MessageCircle`, `CheckCircle2` | Dilengkapi area khusus `@media print` agar hanya struk yang tercetak. |
| Modal Verifikasi OTP WA (4 Digit) | `Dialog` | `ShieldCheck`, `Send`, `SkipForward` | Menampilkan input OTP 4 digit terpisah/monospace & tombol *Lewati Verifikasi*. |
| Modal PIN Lokal (Owner Mode) | `Dialog` | `KeyRound`, `Lock` | Keypad/input masked 4–6 digit sebelum membuka menu terkunci. |
| Konfirmasi Reset Data / Akhiri Shift / Hapus | `AlertDialog` | `AlertTriangle`, `Trash2`, `LogOut` | Mencegah penghapusan data kasir atau penutupan shift yang tidak disengaja. |
| Toggle Fitur Member, Shift, & Status Promo | `Switch` | — | Perubahan langsung tersimpan ke IndexedDB (`AppSettings` / `Promo`). |
| Pencarian Cepat Member di POS | `Command` (dalam `Dialog` / `Popover`) | `Search`, `UserCheck`, `UserPlus` | Filter instan `< 50ms` berdasarkan Nama atau No. WA (`628...`). |
| Tab Produk vs Paket Bundling / Tab Promo | `Tabs`, `TabsList`, `TabsTrigger` | `Package`, `Layers`, `Tag`, `Ticket` | Memisahkan daftar produk satuan dan bundling di POS serta 3 jenis promo. |
| Tabel Stok, Edit Harga, Member, Riwayat Shift | `Table`, `TableHeader`, `TableRow`, `TableCell` | `Plus`, `Minus`, `Pencil`, `Trash2` | Kolom angka wajib rata kanan (`text-right`) + `font-mono tabular-nums`. |
| Dropdown Jenis Usaha & Pilihan Voucher | `Select` | `ChevronDown`, `TicketPercent` | Digunakan di Onboarding Langkah 1 dan pilihan tipe diskon promo. |
| Notifikasi Aksi (Simpan, Stok Habis, Error) | `Sonner` (`<Toaster />`) | `Check`, `AlertCircle` | Posisi `bottom-right` di desktop, `top-center` di mobile agar tidak menutup tombol bayar. |
| Penanda Status (Terverifikasi, Habis, Promo) | `Badge` | `CheckCircle`, `Sparkles` (hindari overuse) | Gunakan varian `outline` / `secondary` dengan border tipis. |

---

## 2. Identitas Visual Bati

### 2.1 Arah Desain: *Clean Bright White* / Swiss Minimalism
- **Karakter:** Terinspirasi dari **Square POS** dan **Linear Light Mode** — bersih, presisi, tanpa ornamen yang mengganggu kecepatan kerja kasir.
- **Keterbacaan di Meja Kasir:** Permukaan putih bersih (`#FFFFFF`) dan abu sangat terang (`#F7F7F5`) dengan teks hitam pekat (`#111111`) memastikan layar tetap terbaca jelas di bawah lampu toko yang terang atau layar tablet/HP dengan *glare*.
- **Aksen Brand (Hitam Pekat + Emas Nusantara):**
  - **Primary Action:** Hitam pekat (`#111111`) untuk tombol utama (*"Simpan & Cetak Struk"*, *"Buka Kasir"*, *"Tambah"*). Memberikan ketegasan visual tanpa warna neon.
  - **Aksen Emas Elegan (`#B8860B` / `#C59B27`):** Mengadaptasi warna monogram huruf **"B"** bernuansa Nusantara modern (motif batik & tangkai padi). Digunakan **secara subtil dan proporsional** — hanya pada logo brand, penanda *Member Terverifikasi / Paket Bundling*, highlight step aktif onboarding, dan garis aksen tipis brand. **Dilarang** menjadikan emas sebagai warna background penuh tombol besar atau gradasi berlebihan.

### 2.2 Tipografi
- **UI Sans-Serif:** `Plus Jakarta Sans` (utama) atau `Geist Sans` — geometris modern, sangat jelas pada ukuran kecil (`12px`–`14px`).
- **Angka & Struk Monospace:** `JetBrains Mono` dengan kelas wajib `font-mono tabular-nums`.
  - **Wajib diterapkan pada:** seluruh nominal `Rp`, harga produk, total diskon, kembalian, input tunai, angka stok, kode transaksi (`TRX-2612-0001`), kode voucher (`HEMAT10`), kode OTP 4 digit, dan seluruh isi pratinjau struk.

---

## 3. Design Tokens (`app/globals.css`)

Salin dan sesuaikan token berikut pada `app/globals.css` agar seluruh komponen `shadcn/ui` otomatis mewarisi sistem warna Bati:

```css
@layer base {
  :root {
    /* Permukaan & Latar (Clean Bright White) */
    --background: 0 0% 100%;           /* #FFFFFF - Kanvas utama */
    --foreground: 0 0% 6.7%;           /* #111111 - Teks utama kontras tinggi */

    --card: 0 0% 100%;                 /* #FFFFFF - Kartu produk & panel */
    --card-foreground: 0 0% 6.7%;      /* #111111 */

    --popover: 0 0% 100%;              /* #FFFFFF - Dialog, Select, Command */
    --popover-foreground: 0 0% 6.7%;   /* #111111 */

    /* Permukaan Sekunder (Warm Off-White Swiss) */
    --secondary: 60 11% 96.1%;         /* #F7F7F5 - Panel keranjang / sidebar / header tabel */
    --secondary-foreground: 0 0% 6.7%; /* #111111 */

    --muted: 60 11% 96.1%;             /* #F7F7F5 */
    --muted-foreground: 0 0% 42%;      /* #6B6B6B - Label sekunder, alamat, metadata */

    /* Primary Action (Hitam Pekat Tegas) */
    --primary: 0 0% 6.7%;              /* #111111 */
    --primary-foreground: 0 0% 100%;   /* #FFFFFF */

    /* Accent Hover / Surface */
    --accent: 60 9% 94%;               /* #F0F0ED - Hover state item daftar */
    --accent-foreground: 0 0% 6.7%;    /* #111111 */

    /* Destructive (Merah Kasir: Stok Habis, Uang Kurang, Hapus) */
    --destructive: 0 72.2% 50.6%;      /* #DC2626 */
    --destructive-foreground: 0 0% 100%;

    /* Hairline Border & Input */
    --border: 0 0% 89.8%;              /* #E5E5E5 - Garis batas 1px solid */
    --input: 0 0% 89.8%;               /* #E5E5E5 */
    --ring: 0 0% 6.7%;                 /* #111111 - Focus ring keyboard */

    /* Radius Terkendali (Anti-Pill-Slop) */
    --radius: 0.5rem;                  /* 8px untuk card/dialog; 6px untuk button/input */

    /* Token Brand & Semantik Tambahan Bati */
    --brand-gold: 43 89% 38%;          /* #B8860B - Emas Nusantara elegan */
    --brand-gold-soft: 44 64% 95%;     /* #FAF6EB - Latar badge/highlight emas halus */
    --brand-gold-border: 44 55% 78%;   /* #E6D5A7 - Border aksen emas halus */

    --success: 142 72% 29%;            /* #15803D - Kembalian cukup, Member terverifikasi, Shift aktif */
    --success-soft: 142 76% 94%;       /* #DCFCE7 */

    --warning: 32 95% 37%;             /* #B45309 - Stok menipis (<= 5) */
    --warning-soft: 48 96% 89%;        /* #FEF3C7 */
  }
}
```

### 3.1 Skala Tipografi, Spacing, Radius & Elevation

| Kategori | Token / Kelas | Nilai & Penggunaan |
| :--- | :--- | :--- |
| **Display / Hero** | `text-3xl md:text-4xl font-bold tracking-tight` | `30px`–`36px`, Landing page & judul utama onboarding. |
| **Page Title** | `text-xl font-semibold tracking-tight` | `20px`, Judul halaman di top bar (`/stok`, `/promo`, `/shift`, dll). |
| **Section / Panel Title** | `text-sm font-semibold uppercase tracking-wider text-muted-foreground` | `12px`–`14px`, Pemisah kategori panel. |
| **Body & Nama Produk** | `text-sm font-medium leading-snug` | `14px`, Nama produk di kartu katalog & tabel. |
| **Angka Harga / Total** | `font-mono tabular-nums font-semibold` | `14px`–`24px` (Total Bayar di POS menggunakan `text-2xl font-bold`). |
| **Spacing Grid** | Base `4px` (`gap-3` / `gap-4`, padding panel `p-4` / `p-6`) | Rapat di area kasir agar banyak produk muat tanpa scroll berlebihan; lega di Landing/Onboarding. |
| **Border Radius** | `rounded-lg` (`8px`) Card/Dialog, `rounded-md` (`6px`) Button/Input, `rounded-sm` (`4px`) Badge | **Dilarang** memakai `rounded-full` untuk tombol utama atau kartu. |
| **Elevation / Shadow** | `shadow-none` + `border border-border` (default) | Shadow tipis (`shadow-sm` / `shadow-md`) **hanya** untuk elemen mengambang (`Dialog`, `Sheet`, `Popover`, `Sonner`). |

---

## 4. Spesifikasi Layout & Struktur Tiap Layar

### 4.1 Landing Page (`/`)
**Tujuan:** Meyakinkan pemilik UMKM dalam 5 detik bahwa Bati gratis, offline, dan siap pakai tanpa membuat akun, sambil langsung memperlihatkan wujud aplikasi nyata (bukan *AI slop*).

- **Aturan Anti-Slop:**
  - **Tanpa** 3-column bento grid generik, **tanpa** background gradient/glow, **tanpa** testimoni/angka statistik palsu, **tanpa** skeleton abu-abu.
- **Struktur Layout (Desktop 2 Kolom Asimetris 55% / 45%, Mobile Vertikal):**
  - **Top Header Minimal:** Logo monogram **Bati** (`40x40px`) + teks `"Bati"` (`font-semibold`) di kiri; badge status `"100% Lokal · Offline-Ready"` (`Badge variant="outline"`) di kanan.
  - **Kolom Kiri (Value Proposition & CTA):**
    - Headline lugas: *"Kasir UMKM Cepat, Offline, dan Gratis Selamanya."*
    - Sub-headline 2 baris: *"Data produk, stok, dan transaksi tersimpan aman di perangkat Anda sendiri lewat IndexedDB. Tanpa biaya langganan, tanpa internet."*
    - 3 poin ringkas dengan ikon `lucide-react` (`WifiOff`, `Database`, `Printer`) — tata letak daftar vertikal bersih, bukan kartu bento.
    - **CTA Dinamis (berdasarkan pengecekan `storeProfile` di IndexedDB):**
      - *Belum ada `storeProfile`:* Tombol primer `"Mulai / Pakai Aplikasi"` (`size="lg"`, `#111111`) → `/onboarding`.
      - *Sudah ada `storeProfile`:* Tombol primer `"Buka Kasir"` → `/pos`, didampingi tombol ghost/link merah `"Reset Data Toko"` yang memicu `AlertDialog` konfirmasi ganda (ketik nama toko atau konfirmasi 2 langkah).
  - **Kolom Kanan (Visual Produk Nyata):**
    - Kartu berbingkai `1px solid #E5E5E5` di atas latar `#F7F7F5` yang menampilkan **Pratinjau Struk Thermal Bati & Ringkasan Transaksi Nyata** (menggunakan data contoh statis yang jelas berlabel *"Contoh Tampilan Struk"* dan angka `JetBrains Mono tabular-nums`).

---

### 4.2 Onboarding 3 Langkah (`/onboarding`)
**Tujuan:** Membawa pemilik UMKM dari nol hingga siap transaksi dalam `< 3 menit`.

- **Header Onboarding:** Logo Bati + Indikator 3 Langkah horizontal (`1. Profil Usaha` → `2. Produk & Stok` → `3. Harga Jual`). Langkah aktif ditandai garis bawah/aksen emas (`--brand-gold`).
- **Langkah 1: Profil UMKM & Live Preview Struk**
  - **Kiri (Form `55%`):** Input Nama UMKM *(wajib)*, Upload Logo *(opsional, maks 2MB, preview thumbnail persegi dengan tombol hapus)*, `Select` Jenis Usaha *(Kedai Kopi, Warung Makan, Toko Kelontong, Retail, Jasa/Lainnya)*, Alamat *(opsional)*, Kontak/No. WA *(opsional)*.
  - **Kanan (Sticky Live Preview `45%`):** Kertas struk thermal simulasi (`max-w-[300px]`, latar `#FFFFFF`, border `1px solid #E5E5E5`, font `JetBrains Mono`) yang langsung memperbarui logo, nama usaha, alamat, dan kontak secara *real-time* saat pemilik mengetik.
- **Langkah 2: Input Produk & Stok Awal**
  - Bar input cepat di atas: `Input` Nama Barang + `Input` Stok Awal (numerik) + tombol `"Tambah"` (mendukung tekan `Enter` untuk langsung menambah baris dan mengembalikan fokus ke input Nama Barang).
  - Tombol sekunder `"Isi Contoh Cepat"` (`variant="outline"`) di pojok kanan atas tabel untuk mengisi 3–5 item contoh UMKM.
  - `Table` daftar produk sementara dengan kolom: Nama Barang, Stok Awal (`tabular-nums`), dan tombol hapus (`Trash2`).
  - Validasi: Tombol `"Lanjut ke Atur Harga"` nonaktif jika jumlah produk `< 1`.
- **Langkah 3: Atur Harga Jual**
  - `Table` seluruh produk dari Langkah 2 dengan kolom Nama Barang, Stok (`tabular-nums`), dan input **Harga Jual (Rp)** berawalan prefix `Rp` yang rata kanan (`font-mono tabular-nums`).
  - Tombol `"Kembali"` (`variant="outline"`) dan tombol utama `"Selesai & Masuk Kasir"` (`#111111`). Saat diklik, sistem memanggil `navigator.storage.persist()`, menyimpan `storeProfile`, `products`, `settings` default, dan membuka `shift` awal jika `enableShift === true`, lalu mengarahkan ke `/pos`.

---

### 4.3 Layar Utama Kasir / POS (`/pos`)
**Tujuan:** Layar kerja harian paling padat dan cepat; maksimal 2–3 ketukan dari pilih produk hingga cetak struk.

- **Top Bar (`h-14`, `border-b border-border`, `bg-background`):**
  - Kiri: Tombol Hamburger (`Menu` icon, `44x44px` hit area) pembuka `Sheet` Navbar + Nama UMKM.
  - Tengah: `Input` pencarian produk real-time (`Search` icon, shortcut `/` untuk fokus).
  - Kanan: Indikator status **Offline/Online** (dot kecil + teks ringkas) dan badge **Shift Aktif** (jika `enableShift === true`).

- **Workspace Split View (Desktop/Tablet Landscape: Kiri `62%` Katalog, Kanan `38%` Keranjang `min-w-[360px]`):**
  - **Panel Kiri — Katalog Produk (`bg-secondary/40`):**
    - `Tabs` di bagian atas: **Semua Produk** vs **Paket Bundling** (hanya muncul atau menampilkan badge jumlah jika ada bundling aktif).
    - Grid kartu produk (`grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3`):
      - Setiap kartu (`bg-card border border-border rounded-lg p-3 text-left hover:border-foreground/40 transition-colors`):
        - Baris 1: Nama produk (`line-clamp-2 font-medium text-sm`).
        - Baris 2: Harga jual (`font-mono tabular-nums font-semibold`). Jika ada *Promo Harga Barang* aktif: harga normal dicoret (`line-through text-muted-foreground text-xs`) dan harga promo tampil tegas di sebelahnya + `Badge` diskon kecil beraksen emas (`--brand-gold-soft`).
        - Baris 3: Sisa stok (`text-xs font-mono tabular-nums`). Stok `<= 5` berwarna amber (`--warning`); stok `0` membuat kartu `opacity-50 pointer-events-none` dengan label merah **"Habis"**.
      - *Empty State Katalog:* Jika pencarian tidak cocok atau produk kosong, tampilkan ikon `PackageOpen`, pesan jelas, dan tombol pintas ke `/harga` atau reset pencarian.

  - **Panel Kanan — Keranjang & Pembayaran (`bg-background border-l border-border flex flex-col`):**
    1. **Bar Pelanggan (Kondisional `settings.enableMember`):**
       - *Jika `enableMember === true`:* Bar kompak di bagian paling atas panel keranjang dengan 3 aksi jelas: tombol **"Pilih Member"** (membuka `Command` pencarian Nama/No. WA), **"Lewati (Umum)"**, dan ikon tombol **"+ Member Baru"** (membuka `Dialog` pendaftaran + OTP WA langsung). Jika member terpilih, tampilkan nama member + badge status verifikasi + tombol `X` untuk ganti.
       - *Jika `enableMember === false`:* Area ini **tidak dirender sama sekali**.
    2. **Daftar Item Keranjang (`ScrollArea`):**
       - Tiap baris menampilkan nama item (atau nama paket bundling), harga satuan, stepper kuantitas `−` `[qty]` `+` (`min-w-[36px] min-h-[36px]`), dan subtotal baris rata kanan (`font-mono tabular-nums`). Tombol `+` otomatis tertahan jika mencapai batas stok tersedia disertai toast informasi.
       - *Empty State Keranjang:* Pesan ringkas *"Belum ada item dipilih. Ketuk produk di sebelah kiri untuk memulai transaksi."*
    3. **Kolom Voucher & Ringkasan Angka (`border-t border-border bg-secondary/50 p-4`):**
       - Input/Select **Kode Voucher** + tombol `"Terapkan"` (validasi `minPurchase` otomatis; tampilkan pesan error merah kecil jika belum memenuhi syarat).
       - Ringkasan sejajar kiri-kanan (`font-mono tabular-nums`):
         - Subtotal
         - Total Diskon *(muncul jika `> 0`, warna hijau `--success`)*
         - **Total Bayar** (`text-xl font-bold text-foreground`)
    4. **Pembayaran Tunai & Kembalian:**
       - `Input` nominal **Uang Diterima (`Rp`)** berfokus mudah + baris tombol cepat: `Uang Pas`, `20rb`, `50rb`, `100rb`.
       - Baris **Kembalian** (`font-mono tabular-nums font-semibold`): hijau (`--success`) jika `cashReceived >= total`, atau teks peringatan merah (`--destructive`) *"Uang kurang Rp ..."* jika kurang.
    5. **Bottom Action:**
       - Tombol utama penuh lebar: **"Simpan & Cetak Struk"** (`#111111`, tinggi `48px`, `disabled` jika keranjang kosong atau uang kurang).

- **Modal Struk Setelah Checkout (`Dialog`):**
  - Menampilkan pratinjau struk thermal 58mm/80mm yang bersih (Logo jika ada, Nama UMKM, Alamat, Kontak, `trxCode`, Waktu, Nama Member jika ada, rincian item, rincian diskon/voucher, Total, Tunai, Kembalian).
  - Tombol aksi di footer modal:
    - **"Print Struk"** (`#111111`, memicu `window.print()`).
    - **"Kirim ke WA"** (`variant="outline"`, ikon `MessageCircle` — **hanya muncul jika `settings.enableMember === true`**). Membuka `https://wa.me/{nomor}?text={encoded_struk}`.
    - **"Transaksi Baru"** untuk menutup modal dan mereset keranjang.

---

### 4.4 Drawer Navbar Garis 3 (`Sheet side="left"`)
- **Header Drawer:** Logo Bati kecil + Nama UMKM + Jenis Usaha. Jika `enableShift === true`, tampilkan badge ringkas waktu mulai shift aktif.
- **Daftar Menu (Vertical Navigation, touch target min `44px`):**
  1. `Store` — **Kasir Utama** (`/pos`)
  2. `Boxes` — **Edit Stok** (`/stok`)
  3. `Tags` — **Edit Harga & Produk** (`/harga`) *(tampilkan ikon `Lock` kecil di kanan jika `ownerPin` aktif)*
  4. `Percent` — **Atur Promo** (`/promo`) *(tampilkan ikon `Lock` jika `ownerPin` aktif)*
  5. `Users` — **Kelola Member** (`/member`) *(**KONDISIONAL:** hanya dirender jika `settings.enableMember === true`)*
  6. `Clock` / `Receipt` — **Akhiri Shift** (`/shift`) *(label menyesuaikan: `"Akhiri Shift"` jika `enableShift === true`, atau `"Riwayat Hari Ini"` jika `false`)*
  7. `FileSpreadsheet` — **Cetak ke Excel (`.xlsx`)** *(aksi langsung unduh file multi-sheet tanpa pindah halaman)*
  8. `Settings` — **Pengaturan** (`/pengaturan`) *(tampilkan ikon `Lock` jika `ownerPin` aktif)*

---

### 4.5 Halaman Operasional & Pengaturan

#### A. Edit Stok (`/stok`)
- Top bar dengan pencarian nama produk & filter cepat (*Semua* / *Stok Menipis* / *Habis*).
- `Table` produk: Nama Produk, Status Stok (`Badge` Habis/Menipis/Aman), Stok Saat Ini (`Input` numerik inline `font-mono tabular-nums`), dan tombol penyesuaian cepat `-1`, `+1`, `+10`.
- Perubahan langsung tersimpan ke IndexedDB (`updatedAt` diperbarui) dengan indikator halus *"Tersimpan"* tanpa tombol Save global.

#### B. Edit Harga & Produk (`/harga`)
- Bar form tambah produk baru di atas tabel: `Input` Nama Produk, `Input` Harga Jual (`Rp`), `Input` Stok Awal, tombol `"Tambah Produk"`.
- `Table` daftar produk dengan *inline edit* Nama Produk dan Harga Jual (`font-mono tabular-nums`), serta tombol Hapus (`Trash2` → `AlertDialog`).

#### C. Atur Promo (`/promo`)
- Menggunakan `Tabs` dengan 3 tab independen:
  1. **Diskon Barang (`item_discount`):** Pilih 1 atau beberapa produk, pilih tipe `%` atau `Rp`, isi nilai diskon.
  2. **Paket Bundling (`bundling`):** Nama paket, pemilih multi-produk beserta qty komponen, dan Harga Paket Khusus (tampilkan perbandingan harga normal vs harga paket dalam `tabular-nums`).
  3. **Voucher (`voucher`):** Kode Voucher (auto-uppercase), tipe `%` atau `Rp`, nilai diskon, dan Minimal Belanja (`Rp`, opsional).
- Setiap item promo ditampilkan dalam daftar/tabel bersih dengan `Switch` **Aktif/Nonaktif**, tombol **Edit**, dan **Hapus**.

#### D. Kelola Member (`/member`) *(Hanya aktif jika `enableMember === true`)*
- Header dengan pencarian Nama / No. WA + tombol **"+ Tambah Member"**.
- `Table` daftar member: Nama, No. WA (`font-mono tabular-nums`), Status Verifikasi (`Badge` hijau *"Terverifikasi"* atau abu *"Belum Verifikasi"*), Jumlah Transaksi, dan aksi (Verifikasi Ulang / Edit / Hapus).
- **Modal Tambah/Verifikasi Member (`Dialog` OTP 4 Digit WA):**
  - *Langkah A:* Input Nama & Nomor WA (sistem otomatis menormalisasi `08...` / `+62` menjadi `628...` dan menolak duplikat).
  - *Langkah B:* Klik **"Kirim Kode Verifikasi"** → Generate 4 digit acak di memori lokal & buka `https://wa.me/...`, lalu tampilkan 4 kotak input digit OTP (`font-mono text-center text-xl`) + tombol **"Verifikasi & Simpan"**.
  - *Opsi Antrean Ramai:* Tombol teks/sekunder **"Lewati Verifikasi"** untuk langsung menyimpan member dengan `isVerified: false`.

#### E. Akhiri Shift (`/shift`)
- **Jika `settings.enableShift === true`:**
  - Grid 4 kartu metrik ringkas (`border border-border rounded-lg p-4`, angka `font-mono tabular-nums text-2xl font-bold`): **Total Omzet**, **Total Transaksi**, **Total Item Terjual**, dan **Waktu Mulai Shift**.
  - `Table` riwayat transaksi shift berjalan (No. Struk, Waktu, Member/Umum, Total Bayar, dan tombol **"Cetak Ulang Struk"**).
  - Tombol aksi utama di header/bawah: **"Konfirmasi Akhiri Shift"** (`AlertDialog` → mengarsipkan shift saat ini & membuka shift baru dari `Rp 0`) + tombol sekunder **"Export Excel (.xlsx)"**.
- **Jika `settings.enableShift === false`:**
  - Menampilkan ringkasan **Penjualan Hari Ini** dan tabel riwayat transaksi harian tanpa tombol tutup shift.

#### F. Pengaturan (`/pengaturan`)
Disusun dalam blok-blok kartu terpisah (`max-w-3xl mx-auto space-y-6`):
1. **Profil Usaha:** Edit Nama UMKM, Logo, Jenis Usaha, Alamat, dan Kontak.
2. **Fitur Modular:**
   - Baris `Switch` **Fitur Member & Struk WA** dengan deskripsi jelas efeknya pada navbar & POS.
   - Baris `Switch` **Mode Shift Kasir** dengan deskripsi alur buka-tutup shift.
3. **Keamanan Lokal (PIN Owner):** Aktifkan/ubah/hapus PIN 4–6 digit untuk mengunci menu *Edit Harga*, *Atur Promo*, dan *Pengaturan*.
4. **Backup & Restore Data Lokal:** Tombol **"Export Backup (.json)"** dan **"Import Restore (.json)"** (`AlertDialog` peringatan bahwa restore akan menimpa data saat ini).

---

## 5. Responsivitas, Micro-interactions & Aturan Cetak (`@media print`)

### 5.1 Breakpoint Layout
| Perangkat | Lebar Layar | Penyesuaian Layout Utama (`/pos` & Tabel) |
| :--- | :--- | :--- |
| **Mobile (HP Kasir)** | `< 768px` | Katalog tampil 2 kolom penuh. Keranjang menjadi **Sticky Bottom Summary Bar** (menampilkan jumlah item + Total Bayar + tombol `"Lihat Keranjang"`) yang membuka `Sheet side="bottom"` untuk pembayaran & checkout. |
| **Tablet Portrait** | `768px` – `1023px` | Katalog 3 kolom, panel keranjang dapat diakses via split ringkas atau drawer kanan agar tombol tidak sempit. |
| **Tablet Landscape & Desktop** | `>= 1024px` | Split 2 kolom tetap: Katalog `62%`–`65%` di kiri, Keranjang & Pembayaran `35%`–`38%` (`min-w-[360px]`) menempel penuh setinggi viewport (`h-[calc(100vh-3.5rem)]`). |

### 5.2 Micro-interactions Fungsional
- **Feedback Kasir Cepat:** Ketuk kartu produk di POS memberikan transisi skala halus (`active:scale-[0.98] duration-100`) dan langsung memperbarui angka keranjang tanpa animasi berlebih yang memperlambat kasir.
- **Auto-focus Terarah:** Di Onboarding Langkah 2 dan Pembayaran Tunai, fokus input diarahkan secara alami untuk mempercepat input keyboard/numpad.
- **Keyboard Accessibility:** Seluruh tombol, kartu produk, dan input memiliki `focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-1`.

### 5.3 Aturan CSS Cetak Struk Thermal (`@media print`)
Untuk mendukung printer thermal **58mm** dan **80mm** langsung dari browser:
- Bungkus elemen struk di dalam container khusus (misal `#thermal-receipt-print`).
- Pada `@media print`, sembunyikan `body *` (`visibility: hidden` atau `display: none` pada wrapper aplikasi utama), lalu tampilkan hanya `#thermal-receipt-print` dengan `width: 58mm` (atau `80mm` sesuai opsi), `margin: 0`, `padding: 2mm`, teks hitam murni `#000000`, dan font `JetBrains Mono` / monospace sistem agar hasil cetak tajam dan bebas elemen navigasi web.
