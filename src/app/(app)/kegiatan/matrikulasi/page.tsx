import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { MatrikulasiManager } from "./matrikulasi-manager";

export default async function MatrikulasiPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("matrikulasi")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("aspek");

  const canMutate = profile.role === "admin_sekolah";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Matrikulasi</h1>
        <p className="text-muted-foreground text-sm">Indikator dan strategi pembelajaran.</p>
      </div>
      <MatrikulasiManager initialRows={data ?? []} sekolahId={profile.sekolah_id} canMutate={canMutate} />
    </div>
  );
}
