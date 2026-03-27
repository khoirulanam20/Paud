import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { AnakManager } from "./anak-manager";

export default async function AnakPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("anak")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("nama");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Data anak</h1>
        <p className="text-muted-foreground text-sm">Murid dan pemetaan akun orang tua.</p>
      </div>
      <AnakManager initialRows={data ?? []} sekolahId={profile.sekolah_id} />
    </div>
  );
}
