# Panduan setup — PAUD Manager

Dokumen ini menjelaskan cara menyiapkan proyek **Next.js + Supabase** dari awal sampai bisa dipakai. Detail fitur per peran ada di [PRD.md](./PRD.md).

---

## 1. Prasyarat

- **Node.js** 20 atau lebih baru (disarankan LTS)
- **npm** (atau pnpm/yarn jika Anda menyesuaikan sendiri)
- Akun **[Supabase](https://supabase.com)** (gratis cukup untuk pengembangan)
- Git (opsional)

---

## 2. Klon / salin kode & install dependensi

Di folder proyek:

```bash
npm install
```

---

## 3. Buat proyek Supabase

1. Masuk ke [Supabase Dashboard](https://supabase.com/dashboard) → **New project**.
2. Catat **Project URL** dan **Publishable key** (di **Project Settings → API**).  
   - Nama di UI bisa “Publishable key”, “anon”, atau “default public key” — yang dipakai di frontend adalah **kunci publik** (bukan `service_role`).

---

## 4. Variabel lingkungan (Next.js)

1. Salin contoh ke file lokal:

   ```bash
   copy .env.local.example .env.local
   ```

   (Di PowerShell/Linux/Mac bisa `cp .env.local.example .env.local`.)

2. Edit **`.env.local`** dan isi:

   | Variabel | Keterangan |
   |----------|------------|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL proyek, contoh: `https://xxxxx.supabase.co` |
   | `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY` | Publishable / anon public key dari halaman API |

   **Opsional:** jika Anda lebih nyaman nama lama, bisa memakai `NEXT_PUBLIC_SUPABASE_ANON_KEY` dengan nilai yang sama (aplikasi membaca publishable dulu, lalu fallback ke anon).

   **Opsional (server saja):** `SUPABASE_SERVICE_ROLE_KEY` — diperlukan agar **Admin lembaga** bisa membuat akun baru dari menu **Pengguna**. Salin dari **Project Settings → API → service_role** (jangan dipublikasikan ke klien). Tanpa kunci ini, pengguna baru tetap bisa didaftarkan manual di Supabase Auth lalu diatur perannya di aplikasi.

3. Simpan file, lalu **restart** server dev (`Ctrl+C` lalu `npm run dev`) setiap kali mengubah `.env.local`.

---

## 5. Skema database & keamanan (RLS)

1. Di Supabase buka **SQL Editor → New query**.
2. Salin seluruh isi file migrasi:

   **`supabase/migrations/20250327120000_initial_schema.sql`**

3. Jalankan query (**Run**). Pastikan tidak ada error.

   File ini membuat tabel (`lembaga`, `sekolah`, `profiles`, `anak`, `pengajar`, dll.), **Row Level Security (RLS)**, trigger profil dari `auth.users`, serta bucket storage **`paud-assets`** beserta kebijakan dasar.

4. Jika bucket atau policy storage gagal karena sudah ada dari setup manual, sesuaikan di dashboard **Storage** atau hapus duplikat policy lalu jalankan ulang bagian yang relevan.

---

## 6. Autentikasi (Supabase Auth)

1. **Authentication → Providers → Email** pastikan aktif (default biasanya sudah on).
2. **Authentication → URL configuration** (nama menu bisa sedikit berbeda):
   - **Site URL:** `http://localhost:3000` (pengembangan).
   - **Redirect URLs:** tambahkan `http://localhost:3000/**` agar konfirmasi email / magic link tidak ditolak.

Untuk produksi, ganti Site URL ke domain deployment Anda dan tambahkan URL tersebut ke Redirect URLs.

---

## 7. Pengguna pertama & peran (lembaga admin)

Alur disederhanakan:

1. Jalankan aplikasi:

   ```bash
   npm run dev
   ```

2. Buka `http://localhost:3000` → **Daftar** akun (tab Daftar di halaman login), atau buat user di **Supabase → Authentication → Users → Add user**.

3. Setelah ada user, profil otomatis terbentuk di tabel **`profiles`** (trigger dari migrasi), default **`role` = `orang_tua`**.

4. Jadikan satu akun **pemilik lembaga** dengan menjalankan SQL di **SQL Editor** (ganti UUID dengan **User UID** dari Authentication):

   ```sql
   -- 1) Buat lembaga
   insert into public.lembaga (id, nama)
   values (gen_random_uuid(), 'Nama Yayasan Anda')
   returning id;

   -- 2) Salin id lembaga dari hasil di atas, lalu update profil Anda:
   update public.profiles
   set
     role = 'lembaga_admin',
     lembaga_id = 'PASTE_UUID_LEMBAGA_DI_SINI'
   where id = 'PASTE_UUID_USER_AUTH_DI_SINI';
   ```

5. Login lagi (atau refresh). Menu **Lembaga** (sekolah, admin sekolah, feedback) akan muncul untuk `lembaga_admin`.

Contoh komentar tambahan ada di **`supabase/seed.sql`** (bisa Anda sesuaikan lalu jalankan manual).

---

## 8. Admin sekolah & pengajar

- **Admin sekolah:** di app, masuk sebagai **lembaga admin** → **Admin sekolah** → isi **User ID** (UUID dari Supabase Auth) dan pilih **sekolah**. Itu akan mengubah `profiles.role` menjadi `admin_sekolah` dan mengisi `sekolah_id` / `lembaga_id`.
- **Pengajar:** di **Admin sekolah** (modul sekolah) tambah data **Pengajar**; untuk login guru, isi **User ID** guru lalu simpan (profil user akan diarahkan ke role `pengajar` jika update berhasil menurut RLS).
- **Orang tua:** daftar seperti biasa; admin sekolah **hubungkan** anak ke akun ortu lewat **User ID** di modul **Anak**.

---

## 9. Perintah npm yang sering dipakai

| Perintah | Fungsi |
|----------|--------|
| `npm run dev` | Server pengembangan (Turbopack) |
| `npm run build` | Build produksi |
| `npm run start` | Jalankan hasil build |
| `npm run lint` | Cek ESLint |

Build membutuhkan `.env.local` terisi (URL + kunci publik).

---

## 10. Storage (file foto)

Prefix yang dipakai aplikasi di bucket **`paud-assets`**:

- `foto-anak/`
- `foto-kegiatan/`
- `bukti-cashflow/`
- `foto-menu/`

Migrasi membuat bucket dan policy dasar. Untuk lingkungan produksi, tinjau ulang apakah objek boleh **public read** atau lebih aman memakai **signed URL** saja.

---

## 11. Troubleshooting singkat

| Gejala | Yang dicek |
|--------|------------|
| Error “Missing Supabase env” | `.env.local` ada, nama variabel benar, server dev sudah di-restart |
| Login gagal terus | URL/ key benar; Email provider on; user ada di Authentication |
| Halaman kosong / forbidden data | RLS: pastikan `profiles` punya `role` + `lembaga_id` / `sekolah_id` sesuai alur |
| Upload foto gagal | Bucket `paud-assets` ada; user sudah login; policy storage tidak bentrok |

---

## 12. Struktur file penting

| Path | Isi |
|------|-----|
| `supabase/migrations/20250327120000_initial_schema.sql` | Skema + RLS + storage |
| `supabase/seed.sql` | Contoh seed (dikomentari) |
| `.env.local.example` | Template env |
| `src/lib/supabase/env.ts` | Resolusi URL + kunci publik |
| `PRD.md` | Kebutuhan produk & peran |

---

Setelah langkah di atas selesai, Anda bisa mengoperasikan aplikasi sesuai modul di PRD (lembaga, admin sekolah, pengajar, orang tua).
