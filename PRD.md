Tentu, ini adalah **Product Requirements Document (PRD)** yang komprehensif untuk aplikasi pengelolaan PAUD/Daycare Anda, yang disusun berdasarkan skema database SQL yang Anda berikan dan kebutuhan fitur yang Anda sebutkan.

---

# Product Requirements Document (PRD): Sistem Manajemen PAUD/Daycare

## 1. Ringkasan Proyek
Aplikasi berbasis web ini dirancang untuk mendigitalisasi operasional PAUD/Daycare, mulai dari level yayasan (Lembaga), operasional harian (Sekolah/Pengajar), hingga pelaporan ke orang tua (Anak). Sistem ini akan menjadi *single source of truth* untuk data akademik, fasilitas, dan keuangan.

## 2. Stakeholder & Peran
| Peran | Deskripsi |
| :--- | :--- |
| **Lembaga (Owner/Yayasan)** | Mengawasi satu atau lebih sekolah, mengelola admin sekolah, dan melihat feedback global. |
| **Admin Sekolah** | Penanggung jawab operasional di satu cabang sekolah (data murid, guru, sarana, keuangan). |
| **Pengajar (Guru)** | Mengelola aktivitas harian, input capaian perkembangan anak, dan melihat kurikulum. |
| **Anak (Orang Tua)** | Memantau perkembangan anak, menu makanan, jadwal kegiatan, dan memberikan masukan. |

## 3. Tech Stack
* **Frontend:** Next.js (App Router)
* **Styling & UI:** Tailwind CSS & shadcn/ui
* **Backend/Database:** Supabase (PostgreSQL & Auth)
* **State Management:** TanStack Query (React Query)
* **Form Handling:** React Hook Form + Zod (untuk validasi)

---

## 4. Persyaratan Fungsional (Functional Requirements)

### 4.1 Modul Lembaga (Yayasan)
* **Dashboard:** Ringkasan jumlah sekolah, total guru, total murid, dan tren keuangan di bawah naungan lembaga.
* **Manajemen Sekolah:** CRUD (Create, Read, Update, Delete) data unit sekolah yang bernaung di bawah yayasan.
* **Input Admin Sekolah:** Membuat akun `user` dengan role 'Admin' yang terikat pada `sekolah_id` tertentu.
* **Kritik & Saran:** Melihat daftar masukan dari orang tua untuk evaluasi performa sekolah.

### 4.2 Modul Admin Sekolah
* **Manajemen Anak (Orang Tua):** Input data murid baru, termasuk upload foto dan mapping ke akun orang tua (`user_id`).
* **Manajemen Pengajar:** Input profil guru, NIK, jabatan, dan pembuatan akun login guru.
* **Manajemen Sarana:** Inventarisasi fasilitas sekolah (kondisi gedung, mainan, dll).
* **Menu Makanan:** Input jadwal menu mingguan/harian beserta informasi gizi.
* **Manajemen Kegiatan:** Penjadwalan aktivitas sekolah yang terhubung dengan kurikulum (`matrikulasi`).
* **Cashflow:** Pencatatan pemasukan (SPP/Pendaftaran) dan pengeluaran operasional sekolah.

### 4.3 Modul Pengajar (Guru)
* **Kegiatan Anak:** Melihat jadwal kegiatan yang harus dilaksanakan.
* **Matrikulasi:** Melihat panduan indikator perkembangan berdasarkan aspek yang telah ditentukan (tujuan & strategi).
* **Pencapaian Anak:** Input laporan perkembangan anak berdasarkan kegiatan. Pengajar bisa mengunggah foto bukti kegiatan anak.

### 4.4 Modul Anak (Orang Tua)
* **Dashboard:** Profil anak dan notifikasi terbaru.
* **Timeline Kegiatan:** Melihat foto dan deskripsi kegiatan yang diikuti anak hari ini.
* **E-Rapor (Pencapaian):** Melihat capaian perkembangan anak berdasarkan indikator matrikulasi.
* **Info Menu:** Melihat menu makanan yang disajikan sekolah hari ini.
* **Kritik & Saran:** Form untuk mengirim masukan langsung ke pihak lembaga dan sekolah.

---

## 5. Arsitektur Informasi & Sitemap (Next.js)

```text
/ (Root) -> Login Page
├── /dashboard (Shared Dashboard based on Role)
├── /lembaga
│   ├── /sekolah (List & Manage Sekolah)
│   ├── /admin-sekolah (Manage Admins)
│   └── /feedback (Review Kritik/Saran)
├── /sekolah
│   ├── /anak (Manage Student Data)
│   ├── /pengajar (Manage Teachers)
│   ├── /sarana (Inventory)
│   ├── /cashflow (Financial Tracking)
│   └── /menu (Food Menu Management)
├── /kegiatan
│   ├── /jadwal (Calendar/List)
│   └── /matrikulasi (Curriculum Standards)
└── /pencapaian
    ├── /input (For Teachers)
    └── /view (For Parents)
```

---

## 6. Desain Antarmuka (shadcn/ui)
Guna memastikan UI yang bersih dan profesional:
* **Data Tables:** Digunakan pada semua menu manajemen (Anak, Pengajar, Sekolah) dengan fitur filter dan search.
* **Cards:** Digunakan pada Dashboard untuk menampilkan *Quick Stats* (Jumlah murid, saldo kas).
* **Forms (Sheet/Dialog):** Input data menggunakan Dialog atau Drawer dari shadcn/ui untuk menjaga user tetap di konteks halaman yang sama.
* **Navigation:** Sidebar persisten di desktop dan Bottom Nav untuk tampilan mobile (khusus Orang Tua/Guru).

---

## 7. Analisis Database (Berdasarkan SQL)
Database Anda sudah sangat solid. Berikut adalah catatan integrasi untuk Supabase:
* **Storage Bucket:** Buat bucket bernama `paud-assets` untuk menyimpan folder: `/foto-anak`, `/foto-kegiatan`, `/bukti-cashflow`, dan `/foto-menu`.
* **Row Level Security (RLS):** * `lembaga` hanya bisa melihat data miliknya.
    * `sekolah` hanya bisa memodifikasi data yang memiliki `sekolah_id` yang sesuai.
    * `anak/orangtua` hanya bisa membaca data (kegiatan, pencapaian) yang memiliki `anak_id` mereka.


---

## 8. Alur Pengguna (User Flow) Contoh: Input Pencapaian
1.  **Guru** masuk ke menu **Kegiatan**.
2.  Pilih kegiatan yang sedang berlangsung (misal: "Mewarnai").
3.  Klik tombol **"Input Capaian"**.
4.  Pilih nama **Anak**, pilih **Indikator** (dari tabel matrikulasi), tulis deskripsi **Capaian**, dan upload **Foto**.
5.  Data tersimpan di tabel `pencapaian`.
6.  **Orang Tua** menerima update di dashboard mereka dan bisa melihat foto serta progres anak tersebut.

---

## 9. Rencana Implementasi (Next Steps)
1.  **Setup Supabase:** Eksekusi file `Paud.sql` di SQL Editor Supabase.
2.  **Auth Integration:** Konfigurasi login menggunakan email di Next.js middleware untuk proteksi route berdasarkan `role`.
3.  **CRUD Dasar:** Mulai dengan pembuatan layout Dashboard dan CRUD tabel `lembaga` serta `sekolah`.
4.  **Fitur Utama:** Implementasi fitur `pencapaian` dan `cashflow`.


1. Lembaga:
- Dashboard
- Mengelola sekolah
- Input Admin sekolah
- Menu kritik dan saran
2. (Admin) Sekolah:
- Dashboard
- Mengelola data anak (orangtua) baru
- Mengelola sarana
- Mengelola pengajar 
- Mengelola Menu makanan
- Mengelola Kegiatan
- Mengelola Cashflow
3. Anak (orangtua)
- Dashboard
- Menu Kegiatan
- Menu Matrikulasi
- Menu Pencapaian
- Menu kritik dan saran
- Menu Menu Makanan
4. Pengajar
- Dashboard
- Menu Kegiatan Anak 
- Menu Matrikulasi 
- Menu Pencapaian Anak

dibuat menggunakan next.js, supabase untuk DB dan ui.shadcn untuk tampilannya. buatkan PRD lengkap dan detail

---

## 10. User stories & acceptance criteria (ringkas)

### Lembaga (yayasan)
- **US-L1:** Sebagai admin lembaga, saya ingin melihat ringkasan jumlah sekolah, guru, dan murid agar memantau skala operasi.
  - *AC:* Dashboard menampilkan angka agregat untuk semua `sekolah` di `lembaga_id` saya; tanpa data dari lembaga lain.
- **US-L2:** Sebagai admin lembaga, saya ingin CRUD unit sekolah.
  - *AC:* Bisa tambah/edit/hapus baris `sekolah` dengan `lembaga_id` yang benar; RLS mencegah akses lintas lembaga.
- **US-L3:** Sebagai admin lembaga, saya ingin menetapkan admin sekolah dari pengguna yang sudah terdaftar.
  - *AC:* Dengan UUID pengguna dari Supabase Auth, profil diperbarui ke `role = admin_sekolah`, `sekolah_id` dan `lembaga_id` terisi benar.
- **US-L4:** Sebagai admin lembaga, saya ingin membaca kritik/saran orang tua.
  - *AC:* Daftar masukan untuk sekolah di bawah naungan saya dan yang ditujukan ke `lembaga_id` saya.

### Admin sekolah
- **US-A1:** Mengelola data anak, memetakan orang tua (`anak_orang_tua`), mengelola pengajar, sarana, menu, kegiatan, matrikulasi, cashflow.
  - *AC:* Semua operasi terikat `sekolah_id` admin; unggah file menuju bucket `paud-assets` pada path yang disepakati.

### Pengajar
- **US-G1:** Melihat jadwal kegiatan dan matrikulasi (baca).
- **US-G2:** Mencatat pencapaian anak dengan opsi foto.
  - *AC:* Baris `pencapaian` tersimpan; `pengajar_id` terisi jika akun dihubungkan ke baris `pengajar`.

### Orang tua
- **US-O1:** Melihat kegiatan (termasuk sorotan hari ini), matrikulasi, pencapaian anak, menu hari ini, mengirim kritik/saran.
  - *AC:* Hanya data anak yang terhubung melalui `anak_orang_tua` dan sekolah terkait.

## 11. Matriks izin (ringkas)

| Entitas | lembaga_admin | admin_sekolah | pengajar | orang_tua |
| :--- | :---: | :---: | :---: | :---: |
| lembaga (milik sendiri) | CRUD | R | R | R (via sekolah anak) |
| sekolah (di bawah lembaga) | CRUD | R/U terbatas pada cabang | R cabang | R cabang anak |
| anak | R agregat | CRUD | R | R (anak sendiri) |
| pengajar | R agregat | CRUD | R rekan | — |
| sarana, menu, kegiatan, matrikulasi | R via sekolah | CRUD | R | R (sekolah anak) |
| pencapaian | R via anak | C/R/U/D | C/R/U/D | R (anak sendiri) |
| cashflow | R via sekolah | CRUD | — | — |
| kritik_saran | R | R/U status (sekolah sendiri) | — | C, R (milik sendiri) |

Detail teknis diimplementasikan lewat **RLS** pada PostgreSQL (sumber kebenaran), middleware Next.js hanya membantu pengalaman navigasi.

## 12. Non-functional requirements (NFR)

- **Keamanan:** Autentikasi Supabase; tidak menyimpan secret di client; bucket storage dengan kebijakan akses terkontrol (publik baca untuk MVP pada bucket `paud-assets` — sesuaikan untuk produksi).
- **Privasi anak:** Akses data anak dan pencapaian dibatasi per keluarga dan staf sekolah yang berwenang menurut RLS.
- **Ketersediaan:** Bergantung pada SLA Supabase dan hosting Next.js.
- **Backup:** Gunakan backup otomatis Supabase; dokumentasikan jadwal restore untuk produksi.
- **I18n & locale:** UI berbahasa Indonesia; format tanggal/angka `id-ID` di mana relevan.

## 13. Implementasi repositori (referensi)

- **Migrasi SQL:** `supabase/migrations/20250327120000_initial_schema.sql` — jalankan di Supabase SQL Editor.
- **Seed contoh:** `supabase/seed.sql` (komentar) — sesuaikan UUID pengguna.
- **Aplikasi web:** Next.js App Router, shadcn/ui, TanStack Query, React Hook Form + Zod, Supabase SSR.
- **Variabel lingkungan:** salin `.env.local.example` ke `.env.local` dan isi `NEXT_PUBLIC_SUPABASE_URL` serta `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY` — nilainya sama).

## 14. Rilis fase

- **MVP (saat ini):** Auth, peran, CRUD inti per modul, pencapaian dengan unggahan foto, cashflow dengan bukti, kritik/saran.
- **Fase 2 (opsional):** Notifikasi push/email, undangan admin berbasis email tanpa paste UUID, laporan PDF, multi-bahasa, audit log admin.