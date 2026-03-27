import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { PencapaianForm } from "./pencapaian-form";

export default async function PencapaianInputPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data: pengajarRow } = await supabase
    .from("pengajar")
    .select("id")
    .eq("user_id", profile.id)
    .maybeSingle();

  const pengajarId = pengajarRow?.id ?? null;

  const [{ data: anakList }, { data: kegiatanList }, { data: matrikulasiList }] = await Promise.all([
    supabase.from("anak").select("id, nama").eq("sekolah_id", profile.sekolah_id).order("nama"),
    supabase.from("kegiatan").select("id, nama").eq("sekolah_id", profile.sekolah_id).order("nama"),
    supabase.from("matrikulasi").select("id, aspek, indikator").eq("sekolah_id", profile.sekolah_id),
  ]);

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Input pencapaian</h1>
        <p className="text-muted-foreground text-sm">
          Catat capaian anak berdasarkan kegiatan dan indikator.
        </p>
      </div>
      {!pengajarId && profile.role === "pengajar" && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
          Akun Anda belum dihubungkan ke baris pengajar. Minta admin sekolah mengisi User ID di data pengajar.
        </p>
      )}
      <PencapaianForm
        anakList={anakList ?? []}
        kegiatanList={kegiatanList ?? []}
        matrikulasiList={matrikulasiList ?? []}
        pengajarId={pengajarId}
        sekolahId={profile.sekolah_id}
      />
    </div>
  );
}
