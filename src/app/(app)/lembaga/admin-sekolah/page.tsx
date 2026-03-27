import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { AssignAdminForm } from "./assign-admin-form";

export default async function AdminSekolahPage() {
  const profile = await getProfile();
  if (!profile?.lembaga_id) redirect("/dashboard");

  const supabase = await createClient();
  const [{ data: sekolahList }, { data: adminsRaw }] = await Promise.all([
    supabase.from("sekolah").select("id, nama").eq("lembaga_id", profile.lembaga_id).order("nama"),
    supabase
      .from("profiles")
      .select("id, email, full_name, sekolah_id")
      .eq("lembaga_id", profile.lembaga_id)
      .eq("role", "admin_sekolah"),
  ]);

  const namaSekolah: Record<string, string> = Object.fromEntries(
    (sekolahList ?? []).map((s) => [s.id, s.nama])
  );
  const admins = (adminsRaw ?? []).map((a) => ({
    ...a,
    sekolah_nama: a.sekolah_id ? namaSekolah[a.sekolah_id] : null,
  }));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Admin sekolah</h1>
        <p className="text-muted-foreground text-sm">
          Tetapkan pengguna yang sudah mendaftar menjadi admin cabang. Gunakan User ID dari Supabase
          Authentication (Users → copy UUID).
        </p>
      </div>
      <AssignAdminForm lembagaId={profile.lembaga_id} sekolahList={sekolahList ?? []} />
      <div className="rounded-md border">
        <h2 className="border-b px-4 py-3 text-sm font-medium">Admin aktif</h2>
        <ul className="divide-y">
          {(admins ?? []).length === 0 ? (
            <li className="px-4 py-6 text-center text-sm text-muted-foreground">Belum ada admin sekolah.</li>
          ) : (
            (admins ?? []).map((row) => (
              <li key={row.id} className="flex flex-col gap-0.5 px-4 py-3 text-sm">
                <span className="font-medium">{row.full_name || row.email || row.id}</span>
                <span className="text-muted-foreground text-xs">
                  {row.sekolah_nama ?? (row.sekolah_id ? row.sekolah_id : "—")}
                </span>
              </li>
            ))
          )}
        </ul>
      </div>
    </div>
  );
}
