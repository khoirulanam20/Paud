import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { SaranaManager } from "../sarana/sarana-manager";

export default async function SaranaPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("sarana")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("nama");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Sarana</h1>
        <p className="text-muted-foreground text-sm">Inventaris fasilitas.</p>
      </div>
      <SaranaManager initialRows={data ?? []} sekolahId={profile.sekolah_id} />
    </div>
  );
}
