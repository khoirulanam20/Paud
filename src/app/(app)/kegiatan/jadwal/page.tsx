import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { KegiatanManager } from "./kegiatan-manager";

export default async function KegiatanJadwalPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const [{ data: rows }, { data: matrikulasi }] = await Promise.all([
    supabase
      .from("kegiatan")
      .select("*")
      .eq("sekolah_id", profile.sekolah_id)
      .order("tanggal_mulai", { ascending: false }),
    supabase.from("matrikulasi").select("id, aspek, indikator").eq("sekolah_id", profile.sekolah_id),
  ]);

  const canMutate = profile.role === "admin_sekolah";

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Jadwal kegiatan</h1>
        <p className="text-muted-foreground text-sm">
          {canMutate ? "Kelola aktivitas terkait kurikulum." : "Lihat jadwal yang harus dilaksanakan."}
        </p>
      </div>
      <KegiatanManager
        initialRows={rows ?? []}
        sekolahId={profile.sekolah_id}
        matrikulasiOptions={matrikulasi ?? []}
        canMutate={canMutate}
      />
    </div>
  );
}
