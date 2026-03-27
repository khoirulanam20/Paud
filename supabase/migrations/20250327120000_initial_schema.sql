-- PAUD/Daycare — skema awal + RLS + storage bucket
-- Jalankan di Supabase SQL Editor atau: supabase db push

create extension if not exists "pgcrypto";

-- Enums
do $$ begin
  create type public.user_role as enum (
    'lembaga_admin',
    'admin_sekolah',
    'pengajar',
    'orang_tua'
  );
exception when duplicate_object then null;
end $$;

do $$ begin
  create type public.cashflow_jenis as enum ('pemasukan', 'pengeluaran');
exception when duplicate_object then null;
end $$;

-- Organisasi
create table if not exists public.lembaga (
  id uuid primary key default gen_random_uuid(),
  nama text not null,
  created_at timestamptz not null default now()
);

create table if not exists public.sekolah (
  id uuid primary key default gen_random_uuid(),
  lembaga_id uuid not null references public.lembaga (id) on delete cascade,
  nama text not null,
  alamat text,
  created_at timestamptz not null default now()
);

create index if not exists sekolah_lembaga_id_idx on public.sekolah (lembaga_id);

-- Profil (1:1 auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text,
  full_name text,
  role public.user_role not null default 'orang_tua',
  lembaga_id uuid references public.lembaga (id) on delete set null,
  sekolah_id uuid references public.sekolah (id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists profiles_lembaga_id_idx on public.profiles (lembaga_id);
create index if not exists profiles_sekolah_id_idx on public.profiles (sekolah_id);

-- Anak & mapping orang tua
create table if not exists public.anak (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  nama text not null,
  tanggal_lahir date,
  foto_url text,
  created_at timestamptz not null default now()
);

create index if not exists anak_sekolah_id_idx on public.anak (sekolah_id);

create table if not exists public.anak_orang_tua (
  anak_id uuid not null references public.anak (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  primary key (anak_id, user_id)
);

create index if not exists anak_orang_tua_user_id_idx on public.anak_orang_tua (user_id);

-- Pengajar
create table if not exists public.pengajar (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  user_id uuid references public.profiles (id) on delete set null,
  nama text not null,
  nik text,
  jabatan text,
  created_at timestamptz not null default now()
);

create index if not exists pengajar_sekolah_id_idx on public.pengajar (sekolah_id);

-- Sarana
create table if not exists public.sarana (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  nama text not null,
  kondisi text,
  keterangan text,
  created_at timestamptz not null default now()
);

-- Menu makanan
create table if not exists public.menu_makanan (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  tanggal date not null,
  judul text not null,
  deskripsi text,
  gizi_info text,
  foto_url text,
  created_at timestamptz not null default now()
);

create index if not exists menu_makanan_sekolah_tanggal_idx
  on public.menu_makanan (sekolah_id, tanggal);

-- Matrikulasi / kurikulum
create table if not exists public.matrikulasi (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  aspek text not null,
  tujuan text,
  strategi text,
  indikator text,
  created_at timestamptz not null default now()
);

-- Kegiatan
create table if not exists public.kegiatan (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  matrikulasi_id uuid references public.matrikulasi (id) on delete set null,
  nama text not null,
  deskripsi text,
  tanggal_mulai date,
  tanggal_selesai date,
  created_at timestamptz not null default now()
);

-- Pencapaian
create table if not exists public.pencapaian (
  id uuid primary key default gen_random_uuid(),
  anak_id uuid not null references public.anak (id) on delete cascade,
  kegiatan_id uuid references public.kegiatan (id) on delete set null,
  matrikulasi_id uuid references public.matrikulasi (id) on delete set null,
  pengajar_id uuid references public.pengajar (id) on delete set null,
  deskripsi text,
  foto_url text,
  created_at timestamptz not null default now()
);

create index if not exists pencapaian_anak_id_idx on public.pencapaian (anak_id);

-- Cashflow
create table if not exists public.cashflow (
  id uuid primary key default gen_random_uuid(),
  sekolah_id uuid not null references public.sekolah (id) on delete cascade,
  jenis public.cashflow_jenis not null,
  jumlah numeric(14, 2) not null,
  keterangan text,
  tanggal date not null default (current_date),
  bukti_url text,
  created_at timestamptz not null default now()
);

-- Kritik & saran
create table if not exists public.kritik_saran (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  sekolah_id uuid references public.sekolah (id) on delete cascade,
  lembaga_id uuid references public.lembaga (id) on delete cascade,
  isi text not null,
  status text not null default 'open',
  created_at timestamptz not null default now()
);

-- Trigger: profil dari auth.users
create or replace function public.handle_new_user ()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'orang_tua'
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user ();

-- Helpers RLS (hindari rekursi policy pada profiles)
create or replace function public.current_profile_role ()
returns public.user_role
language sql
stable
security definer
set search_path = public
as $$
  select role from public.profiles where id = auth.uid();
$$;

create or replace function public.current_lembaga_id ()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select lembaga_id from public.profiles where id = auth.uid();
$$;

create or replace function public.current_sekolah_id ()
returns uuid
language sql
stable
security definer
set search_path = public
as $$
  select sekolah_id from public.profiles where id = auth.uid();
$$;

create or replace function public.is_parent_of_anak (p_anak_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.anak_orang_tua
    where anak_id = p_anak_id and user_id = auth.uid()
  );
$$;

create or replace function public.parent_sekolah_ids ()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select distinct a.sekolah_id
  from public.anak_orang_tua aot
  join public.anak a on a.id = aot.anak_id
  where aot.user_id = auth.uid();
$$;

-- RLS
alter table public.lembaga enable row level security;
alter table public.sekolah enable row level security;
alter table public.profiles enable row level security;
alter table public.anak enable row level security;
alter table public.anak_orang_tua enable row level security;
alter table public.pengajar enable row level security;
alter table public.sarana enable row level security;
alter table public.menu_makanan enable row level security;
alter table public.matrikulasi enable row level security;
alter table public.kegiatan enable row level security;
alter table public.pencapaian enable row level security;
alter table public.cashflow enable row level security;
alter table public.kritik_saran enable row level security;

-- profiles
create policy "profiles_select_self_or_managed"
  on public.profiles for select
  using (
    id = auth.uid()
    or (
      public.current_profile_role () = 'lembaga_admin'
      and lembaga_id = public.current_lembaga_id ()
      and public.current_lembaga_id () is not null
    )
    or (
      public.current_profile_role () = 'admin_sekolah'
      and sekolah_id = public.current_sekolah_id ()
      and public.current_sekolah_id () is not null
    )
  );

create policy "profiles_update_self"
  on public.profiles for update
  using (id = auth.uid ())
  with check (id = auth.uid ());

create policy "profiles_update_lembaga_admin"
  on public.profiles for update
  using (
    public.current_profile_role () = 'lembaga_admin'
    and public.current_lembaga_id () is not null
    and (
      lembaga_id is null
      or lembaga_id = public.current_lembaga_id ()
    )
  )
  with check (
    lembaga_id = public.current_lembaga_id ()
    and (
      sekolah_id is null
      or exists (
        select 1 from public.sekolah s
        where s.id = sekolah_id
          and s.lembaga_id = public.current_lembaga_id ()
      )
    )
  );

create policy "profiles_update_admin_sekolah"
  on public.profiles for update
  using (
    public.current_profile_role () = 'admin_sekolah'
    and public.current_sekolah_id () is not null
    and (
      sekolah_id is null
      or sekolah_id = public.current_sekolah_id ()
    )
  )
  with check (
    sekolah_id = public.current_sekolah_id ()
  );

-- lembaga
create policy "lembaga_select"
  on public.lembaga for select
  using (
    public.current_profile_role () = 'lembaga_admin' and id = public.current_lembaga_id ()
    or public.current_profile_role () = 'admin_sekolah' and id = (
      select lembaga_id from public.sekolah where id = public.current_sekolah_id ()
    )
    or public.current_profile_role () = 'pengajar' and id = (
      select lembaga_id from public.sekolah where id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and id in (
        select s.lembaga_id from public.sekolah s
        where s.id in (select public.parent_sekolah_ids ())
      )
    )
  );

create policy "lembaga_all_admin"
  on public.lembaga for all
  using (
    public.current_profile_role () = 'lembaga_admin'
    and id = public.current_lembaga_id ()
  )
  with check (
    public.current_profile_role () = 'lembaga_admin'
    and id = public.current_lembaga_id ()
  );

-- sekolah
create policy "sekolah_select"
  on public.sekolah for select
  using (
    (
      public.current_profile_role () = 'lembaga_admin'
      and lembaga_id = public.current_lembaga_id ()
    )
    or (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and id in (select public.parent_sekolah_ids ())
    )
  );

create policy "sekolah_insert"
  on public.sekolah for insert
  with check (
    public.current_profile_role () = 'lembaga_admin'
    and lembaga_id = public.current_lembaga_id ()
  );

create policy "sekolah_update_delete"
  on public.sekolah for update
  using (
    public.current_profile_role () = 'lembaga_admin'
    and lembaga_id = public.current_lembaga_id ()
  )
  with check (
    public.current_profile_role () = 'lembaga_admin'
    and lembaga_id = public.current_lembaga_id ()
  );

-- Generic sekolah-scoped: admin_sekolah + pengajar read/write sesuai tabel
-- anak
create policy "anak_select"
  on public.anak for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and public.is_parent_of_anak (id)
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "anak_mutate_admin_sekolah"
  on public.anak for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

-- anak_orang_tua
create policy "anak_orang_tua_select"
  on public.anak_orang_tua for select
  using (
    user_id = auth.uid ()
    or (
      public.current_profile_role () = 'admin_sekolah'
      and exists (
        select 1 from public.anak a
        where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
      )
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and exists (
        select 1 from public.anak a
        join public.sekolah s on s.id = a.sekolah_id
        where a.id = anak_id and s.lembaga_id = public.current_lembaga_id ()
      )
    )
  );

create policy "anak_orang_tua_mutate_admin"
  on public.anak_orang_tua for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and exists (
      select 1 from public.anak a
      where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
    )
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and exists (
      select 1 from public.anak a
      where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
    )
  );

-- pengajar
create policy "pengajar_select"
  on public.pengajar for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "pengajar_mutate_admin"
  on public.pengajar for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

-- sarana, menu, matrikulasi, kegiatan, cashflow — admin_sekolah full; pengajar read
create policy "sarana_select"
  on public.sarana for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and sekolah_id in (select public.parent_sekolah_ids ())
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "sarana_mutate_admin"
  on public.sarana for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

create policy "menu_makanan_select"
  on public.menu_makanan for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and sekolah_id in (select public.parent_sekolah_ids ())
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "menu_makanan_mutate_admin"
  on public.menu_makanan for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

create policy "matrikulasi_select"
  on public.matrikulasi for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and sekolah_id in (select public.parent_sekolah_ids ())
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "matrikulasi_mutate_admin"
  on public.matrikulasi for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

create policy "kegiatan_select"
  on public.kegiatan for select
  using (
    (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'orang_tua'
      and sekolah_id in (select public.parent_sekolah_ids ())
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "kegiatan_mutate_admin"
  on public.kegiatan for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

create policy "cashflow_select"
  on public.cashflow for select
  using (
    (
      public.current_profile_role () = 'admin_sekolah'
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
    )
  );

create policy "cashflow_mutate_admin"
  on public.cashflow for all
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

-- pencapaian
create policy "pencapaian_select"
  on public.pencapaian for select
  using (
    public.is_parent_of_anak (anak_id)
    or (
      public.current_profile_role () in ('admin_sekolah', 'pengajar')
      and exists (
        select 1 from public.anak a
        where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
      )
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and exists (
        select 1 from public.anak a
        join public.sekolah s on s.id = a.sekolah_id
        where a.id = anak_id and s.lembaga_id = public.current_lembaga_id ()
      )
    )
  );

create policy "pencapaian_insert_pengajar_admin"
  on public.pencapaian for insert
  with check (
    (
      public.current_profile_role () = 'pengajar'
      and exists (
        select 1 from public.anak a
        where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
      )
    )
    or (
      public.current_profile_role () = 'admin_sekolah'
      and exists (
        select 1 from public.anak a
        where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
      )
    )
  );

create policy "pencapaian_update_delete_pengajar_admin"
  on public.pencapaian for update
  using (
    public.current_profile_role () in ('pengajar', 'admin_sekolah')
    and exists (
      select 1 from public.anak a
      where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
    )
  )
  with check (
    public.current_profile_role () in ('pengajar', 'admin_sekolah')
    and exists (
      select 1 from public.anak a
      where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
    )
  );

create policy "pencapaian_delete_pengajar_admin"
  on public.pencapaian for delete
  using (
    public.current_profile_role () in ('pengajar', 'admin_sekolah')
    and exists (
      select 1 from public.anak a
      where a.id = anak_id and a.sekolah_id = public.current_sekolah_id ()
    )
  );

-- kritik_saran
create policy "kritik_saran_select"
  on public.kritik_saran for select
  using (
    user_id = auth.uid ()
    or (
      public.current_profile_role () = 'admin_sekolah'
      and sekolah_id = public.current_sekolah_id ()
    )
    or (
      public.current_profile_role () = 'lembaga_admin'
      and (
        lembaga_id = public.current_lembaga_id ()
        or sekolah_id in (select id from public.sekolah where lembaga_id = public.current_lembaga_id ())
      )
    )
  );

create policy "kritik_saran_insert_ortu"
  on public.kritik_saran for insert
  with check (
    public.current_profile_role () = 'orang_tua'
    and user_id = auth.uid ()
  );

create policy "kritik_saran_update_status_admin"
  on public.kritik_saran for update
  using (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  )
  with check (
    public.current_profile_role () = 'admin_sekolah'
    and sekolah_id = public.current_sekolah_id ()
  );

-- Storage bucket paud-assets
insert into storage.buckets (id, name, public)
values ('paud-assets', 'paud-assets', true)
on conflict (id) do update set public = excluded.public;

create policy "storage_paud_select"
  on storage.objects for select
  using (bucket_id = 'paud-assets');

create policy "storage_paud_insert_authenticated"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'paud-assets');

create policy "storage_paud_update_authenticated"
  on storage.objects for update
  to authenticated
  using (bucket_id = 'paud-assets')
  with check (bucket_id = 'paud-assets');

create policy "storage_paud_delete_authenticated"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'paud-assets');
