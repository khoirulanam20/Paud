-- Seed contoh (jalankan manual di SQL Editor setelah migrasi + user pertama ada)
-- Ganti :user_uuid dengan UUID dari auth.users (pemilik lembaga).

/*
insert into public.lembaga (id, nama)
values ('11111111-1111-1111-1111-111111111111', 'Yayasan Contoh')
on conflict do nothing;

insert into public.sekolah (id, lembaga_id, nama, alamat)
values (
  '22222222-2222-2222-2222-222222222222',
  '11111111-1111-1111-1111-111111111111',
  'PAUD Melati',
  'Jl. Contoh No. 1'
)
on conflict do nothing;

update public.profiles
set
  role = 'lembaga_admin',
  lembaga_id = '11111111-1111-1111-1111-111111111111'
where id = ':user_uuid';
*/
