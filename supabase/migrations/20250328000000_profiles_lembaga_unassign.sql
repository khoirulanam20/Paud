-- Izinkan admin lembaga melepas pengguna dari yayasan (tanpa menghapus akun Auth)
create policy "profiles_lembaga_admin_unassign"
  on public.profiles for update
  using (
    public.current_profile_role () = 'lembaga_admin'
    and public.current_lembaga_id () is not null
    and public.profiles.lembaga_id = public.current_lembaga_id ()
    and public.profiles.id <> auth.uid ()
  )
  with check (
    lembaga_id is null
    and sekolah_id is null
    and role = 'orang_tua'::public.user_role
  );
