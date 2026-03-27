import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { PengajarManager } from "../pengajar/pengajar-manager";

export default async function PengajarPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("pengajar")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("nama");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pengajar</h1>
        <p className="text-muted-foreground text-sm">Profil guru dan akun login (UUID pengguna).</p>
      </div>
      <PengajarManager initialRows={data ?? []} sekolahId={profile.sekolah_id} />
    </div>
  );
}
