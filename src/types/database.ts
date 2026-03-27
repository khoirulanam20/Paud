export type UserRole =
  | "lembaga_admin"
  | "admin_sekolah"
  | "pengajar"
  | "orang_tua";

export type CashflowJenis = "pemasukan" | "pengeluaran";

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  role: UserRole;
  lembaga_id: string | null;
  sekolah_id: string | null;
  created_at: string;
}

export interface Lembaga {
  id: string;
  nama: string;
  created_at: string;
}

export interface Sekolah {
  id: string;
  lembaga_id: string;
  nama: string;
  alamat: string | null;
  created_at: string;
}

export interface Anak {
  id: string;
  sekolah_id: string;
  nama: string;
  tanggal_lahir: string | null;
  foto_url: string | null;
  created_at: string;
}

export interface Pengajar {
  id: string;
  sekolah_id: string;
  user_id: string | null;
  nama: string;
  nik: string | null;
  jabatan: string | null;
  created_at: string;
}

export interface Sarana {
  id: string;
  sekolah_id: string;
  nama: string;
  kondisi: string | null;
  keterangan: string | null;
  created_at: string;
}

export interface MenuMakanan {
  id: string;
  sekolah_id: string;
  tanggal: string;
  judul: string;
  deskripsi: string | null;
  gizi_info: string | null;
  foto_url: string | null;
  created_at: string;
}

export interface Matrikulasi {
  id: string;
  sekolah_id: string;
  aspek: string;
  tujuan: string | null;
  strategi: string | null;
  indikator: string | null;
  created_at: string;
}

export interface Kegiatan {
  id: string;
  sekolah_id: string;
  matrikulasi_id: string | null;
  nama: string;
  deskripsi: string | null;
  tanggal_mulai: string | null;
  tanggal_selesai: string | null;
  created_at: string;
}

export interface Pencapaian {
  id: string;
  anak_id: string;
  kegiatan_id: string | null;
  matrikulasi_id: string | null;
  pengajar_id: string | null;
  deskripsi: string | null;
  foto_url: string | null;
  created_at: string;
}

export interface Cashflow {
  id: string;
  sekolah_id: string;
  jenis: CashflowJenis;
  jumlah: number;
  keterangan: string | null;
  tanggal: string;
  bukti_url: string | null;
  created_at: string;
}

export interface KritikSaran {
  id: string;
  user_id: string;
  sekolah_id: string | null;
  lembaga_id: string | null;
  isi: string;
  status: string;
  created_at: string;
}
