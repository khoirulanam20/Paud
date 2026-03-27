import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { MenuManager } from "./menu-manager";

export default async function MenuPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("menu_makanan")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("tanggal", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Menu makanan</h1>
        <p className="text-muted-foreground text-sm">Jadwal menu dan info gizi.</p>
      </div>
      <MenuManager initialRows={data ?? []} sekolahId={profile.sekolah_id} />
    </div>
  );
}
