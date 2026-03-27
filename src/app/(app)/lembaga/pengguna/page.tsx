import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { PenggunaManager } from "./pengguna-manager";

export default async function LembagaPenggunaPage() {
  const profile = await getProfile();
  if (!profile?.lembaga_id) redirect("/dashboard");

  const supabase = await createClient();
  const [{ data: sekolahList }, { data: profilesRaw }] = await Promise.all([
    supabase.from("sekolah").select("id, nama").eq("lembaga_id", profile.lembaga_id).order("nama"),
    supabase
      .from("profiles")
      .select("id, email, full_name, role, sekolah_id")
      .eq("lembaga_id", profile.lembaga_id)
      .order("full_name", { ascending: true, nullsFirst: false }),
  ]);

  const namaSekolah: Record<string, string> = Object.fromEntries(
    (sekolahList ?? []).map((s) => [s.id, s.nama])
  );
  const rows = (profilesRaw ?? []).map((p) => ({
    id: p.id,
    email: p.email,
    full_name: p.full_name,
    role: p.role,
    sekolah_id: p.sekolah_id,
    sekolah_nama: p.sekolah_id ? (namaSekolah[p.sekolah_id] ?? null) : null,
  }));

  const hasServiceRole = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengguna</h1>
        <p className="text-muted-foreground text-sm">
          Kelola nama, peran, dan unit sekolah. Melepas pengguna hanya memutus ikatan dengan lembaga (akun Auth tetap
          ada).
        </p>
      </div>
      <PenggunaManager
        initialRows={rows}
        sekolahList={sekolahList ?? []}
        currentUserId={profile.id}
        hasServiceRole={hasServiceRole}
      />
    </div>
  );
}
