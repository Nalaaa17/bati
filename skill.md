# Panduan Wajib AI Agent & Tata Kelola Skill — Bati

Dokumen ini adalah **aturan wajib** bagi setiap AI Agent (dan kontributor) yang merancang, menulis, mengedit, atau meninjau kode aplikasi **Bati**. Seluruh fase pengembangan harus mematuhi dokumen ini tanpa terkecuali.

---

## 1. Hierarki Dokumen & Sumber Kebenaran

Setiap sesi pengembangan wajib merujuk pada tiga dokumen utama di root proyek dengan urutan otoritas berikut:

1. **`prd_bati_aplikasi_kasir_lokal_umkm.md`** (`prd.md`) — Kontrak fungsional, alur pengguna (*user flow*), skema database lokal (`BatiLocalDB` / Dexie.js), aturan bisnis, dan kebutuhan non-fungsional.
2. **`skill.md`** *(dokumen ini)* — Tata kelola skill terinstall, larangan *AI slop*, standar komponen `shadcn/ui`, dan *delivery gate*.
3. **`design.md`** — Spesifikasi visual final (*Single Source of Truth*) untuk design tokens (`globals.css`), tipografi, pemetaan komponen `shadcn/ui`, dan struktur layout setiap layar.

> **Catatan Override Penting:** Apabila terdapat perbedaan antara `prd.md` dengan `design.md` terkait UI framework (contoh: `prd.md` menyebut DaisyUI sedangkan `design.md` menetapkan `shadcn/ui`), maka **`design.md` dan `skill.md` yang berlaku**.

---

## 2. Aturan Wajib Penggunaan Skill Terinstall

Sebelum merancang antarmuka, menulis komponen React/Next.js, atau mengubah styling, AI Agent **wajib**:

1. **Memeriksa Direktori Skill Aktif:**
   - Periksa folder skill lokal proyek jika ada (`.agent/skills/`, `.claude/skills/`).
   - Periksa direktori skill global environment (`~/.gemini/config/skills/` atau `C:\Users\DELL\.gemini\config\skills\`).
2. **Memuat `SKILL.md` yang Relevan:**
   - Untuk pekerjaan UI, layout, copywriting, atau review komentar kode, baca dan patuhi instruksi dari skill yang terpasang:
     - `anti-ui-slop`
     - `antislop` (beserta sub-skill: `antislop-ui`, `antislop-human`, `antislop-layoutmobile`, `antislop-copywriting`, `antislop-code`)
     - `ui-design` / `ui-radar` / `uizze-ui` (jika membutuhkan referensi pola layar nyata)
3. **Aturan Prioritas Konflik:**
   - Jika kebiasaan default AI bertentangan dengan aturan di dalam skill terinstall, `skill.md`, atau `design.md`, **aturan skill dan `design.md` selalu menang**.
   - Dalam ekosistem `antislop`: `design.md` bertindak sebagai **sumber arah desain** (*soul, palette, typography, layout*), sedangkan `antislop` & `anti-ui-slop` bertindak sebagai **filter kualitas dan antipola**.

---

## 3. Skill Utama yang Wajib Diterapkan

### 3.1 `anti-ui-slop` & `antislop` (Zero AI-Slop Policy)

Aplikasi kasir UMKM harus terasa seperti **alat kerja profesional yang dibangun oleh desainer produk** (seperti Square POS & Linear Light Mode), bukan template generik buatan AI.

#### Larangan Keras (Hard Gates)
- **Dilarang** menggunakan gradasi neon, gradasi biru-ungu/biru-cyan generik, *radial glow orbs*, atau latar belakang *mesh gradient* tanpa alasan fungsional.
- **Dilarang** menggunakan *glassmorphism* berlebihan (`backdrop-blur` pada semua kartu, sidebar, dan modal sekaligus).
- **Dilarang** menggunakan pola *generic 3-column bento feature cards* atau seksi marketing klise pada Landing Page.
- **Dilarang** menggunakan *drop shadow* tebal dan mengambang pada semua komponen; gunakan batas garis tipis (`1px solid #E5E5E5`) sebagai pemisah utama.
- **Dilarang** menggunakan emoji acak sebagai ikon UI (misalnya `🛒`, `💰`, `📦`, `⚙️` di tombol/menu). Wajib gunakan **Lucide Icons** yang konsisten.
- **Dilarang** memalsukan data pada Landing Page atau preview: tidak boleh ada testimoni fiktif, angka statistik pengguna karangan, atau *grey skeleton bars* sebagai pengganti preview produk nyata.
- **Dilarang** menyisipkan tombol atau kontrol mati (*inert controls*). Setiap tombol, tautan, dan input yang tampil di layar harus berfungsi nyata atau disembunyikan jika belum aktif berdasarkan pengaturan (`enableMember`, `enableShift`).

#### Kewajiban Craftsmanship & Liveliness
- **Hierarki Tipografi Tajam:** Gunakan skala ukuran, berat huruf (*weight*), dan *whitespace* yang disengaja untuk membedakan label, judul, dan angka transaksi.
- **Angka Wajib `tabular-nums`:** Seluruh nominal harga (`Rp`), subtotal, diskon, kembalian, jumlah stok, kode promo, kode transaksi (`TRX-...`), dan pratinjau struk wajib menggunakan font monospace (`JetBrains Mono`) dengan `font-variant-numeric: tabular-nums` agar kolom angka sejajar sempurna.
- **Kontras & Aksesibilitas (`antislop-human`):**
  - Teks utama (`#111111`) di atas latar putih (`#FFFFFF`) / abu terang (`#F7F7F5`) untuk keterbacaan optimal di bawah lampu warung/toko.
  - Kontras teks minimal **4.5:1** (WCAG AA).
  - Seluruh elemen interaktif wajib mendukung navigasi keyboard (`focus-visible` ring jelas) dan memiliki ukuran target sentuh minimal **`44x44px`** pada perangkat mobile/tablet kasir.
- **Kelengkapan State Nyata:** Setiap tampilan data (katalog produk, daftar member, riwayat shift, promo) wajib menangani state **Loading**, **Empty** (dengan CTA yang jelas), **Error**, dan **Success** secara eksplisit.
- **Copywriting Kasir (`antislop-copywriting`):** Gunakan Bahasa Indonesia yang ringkas, lugas, dan langsung pada aksi (contoh: *"Simpan & Cetak Struk"*, *"Uang Pas"*, *"Stok Habis"*). Hindari kalimat berbunga-bunga ala marketing AI.
- **Kebersihan Komentar Kode (`antislop-code`):** Jangan menulis komentar klise yang menjelaskan *apa* yang sudah jelas di kode (misal `// Render button`). Tulis komentar singkat hanya untuk menjelaskan *mengapa* suatu logika bisnis atau *edge case* diperlukan.

---

### 3.2 Standar `shadcn/ui` (Wajib untuk Seluruh Komponen UI)

Seluruh komponen antarmuka wajib dibangun di atas **`shadcn/ui`** (Radix UI Primitives + Tailwind CSS + Lucide Icons) dengan token CSS variables yang didefinisikan di `app/globals.css`.

- **Gunakan Komponen Resmi `shadcn/ui`:**
  - Navigasi drawer kiri (Navbar Garis 3) → `Sheet`
  - Modal Struk, Modal Verifikasi OTP WA, Modal PIN Owner, Modal Konfirmasi Reset → `Dialog` / `AlertDialog`
  - Toggle Fitur Member, Toggle Mode Shift, Toggle Status Promo → `Switch`
  - Pencarian Member & Pencarian Produk cepat → `Command` / `Input`
  - Daftar Stok, Edit Harga, Riwayat Shift, Member → `Table`
  - Tab Katalog Produk vs Paket Bundling / Tab Jenis Promo → `Tabs`
  - Notifikasi aksi cepat (tersimpan, stok habis, OTP cocok) → `Sonner`
- **Dilarang Membuat Primitif UI dari Nol:** Jangan membuat modal, drawer, dropdown, select, atau toast custom dengan `div` + `fixed inset-0` manual apabila komponennya sudah tersedia di `shadcn/ui`.
- **Konsistensi Radius & Token:** Jangan menulis nilai hex warna mentah (`#...`) berulang di dalam class komponen jika sudah ada token semantik di `globals.css` (`bg-background`, `bg-card`, `text-foreground`, `border-border`, `bg-primary`, dll.).

---

## 4. Workflow Eksekusi per Fase Coding

Setiap kali memulai tugas implementasi fitur (Fase 1, Fase 2, Fase 3, atau Fase 4 dari `prd.md`), AI Agent wajib menjalankan alur kerja berikut:

```
1. Baca Kontrak Fitur
   └─ Cek prd_bati_aplikasi_kasir_lokal_umkm.md (skema Dexie.js, validasi, edge case)
2. Baca Spesifikasi Visual
   └─ Cek design.md (layout layar terkait, pemetaan shadcn/ui, tokens, responsivitas)
3. Cek Skill & Antislop
   └─ Pastikan komponen shadcn/ui sudah terpasang; terapkan aturan skill.md
4. Implementasi & State Handling
   └─ Bangun UI + logika IndexedDB + tangani state empty/loading/error/success
5. Verifikasi & Delivery Gate
   └─ Jalankan pengecekan checklist sebelum melaporkan selesai
```

### Delivery Gate (Wajib Dicek Sebelum Menyelesaikan Tugas UI)
Sebelum menyatakan sebuah halaman atau fitur selesai dikerjakan, verifikasi seluruh poin berikut:
- [ ] **Satu Aksen Utama + Emas Brand Terkendali:** Tidak ada warna liar di luar palet `design.md`.
- [ ] **Radius & Border Konsisten:** Seluruh radius mengikuti skala di `design.md` (`4px` / `6px` / `8px`), pemisahan utama menggunakan `1px solid` hairline border.
- [ ] **0 Emoji di UI Chrome:** Seluruh ikon berasal dari `lucide-react`.
- [ ] **Angka `tabular-nums`:** Semua harga, stok, diskon, kembalian, dan struk memakai font monospace + `tabular-nums`.
- [ ] **State Lengkap:** Empty state, error state (misal uang bayar kurang, stok habis, nomor WA duplikat), dan loading state sudah ditangani.
- [ ] **Kondisional Modular Berfungsi:** Fitur Member (`enableMember`) dan Shift (`enableShift`) benar-benar menyembunyikan/menampilkan elemen sesuai `AppSettings`.
- [ ] **Responsif & Print-Ready:** Teruji di lebar mobile (`390px`), tablet kasir (`768px`/`1024px`), desktop (`1280px+`), serta `@media print` untuk struk 58mm/80mm jika menyentuh fitur struk.
