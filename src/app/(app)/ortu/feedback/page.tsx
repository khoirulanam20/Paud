import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrtuSekolahIds } from "@/lib/ortu-context";
import { Badge } from "@/components/ui/badge";
import { FeedbackForm } from "./feedback-form";

export default async function OrtuFeedbackPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const schoolIds = await getOrtuSekolahIds(profile.id);
  const supabase = await createClient();

  const { data: schoolMeta } =
    schoolIds.length > 0
      ? await supabase.from("sekolah").select("id, nama, lembaga_id").in("id", schoolIds)
      : { data: [] as { id: string; nama: string; lembaga_id: string }[] };

  const lembagaId = schoolMeta?.[0]?.lembaga_id ?? null;

  const { data: mine } = await supabase
    .from("kritik_saran")
    .select("id, isi, status, created_at, sekolah:sekolah_id ( nama )")
    .eq("user_id", profile.id)
    .order("created_at", { ascending: false });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Kritik & saran</h1>
        <p className="text-muted-foreground text-sm">Sampaikan masukan ke sekolah atau lembaga.</p>
      </div>

      <FeedbackForm
        schools={schoolMeta ?? []}
        defaultSekolahId={schoolIds[0] ?? ""}
        lembagaId={lembagaId}
      />

      <div className="space-y-2">
        <h2 className="text-sm font-medium">Riwayat Anda</h2>
        <ul className="space-y-3">
          {(mine ?? []).length === 0 ? (
            <li className="text-sm text-muted-foreground">Belum ada kiriman.</li>
          ) : (
            (mine ?? []).map((row) => {
              const sekolah = Array.isArray(row.sekolah) ? row.sekolah[0] : row.sekolah;
              return (
                <li key={row.id} className="rounded-md border p-3 text-sm">
                  <div className="mb-1 flex flex-wrap gap-2">
                    <Badge variant="secondary">{row.status}</Badge>
                    <span className="text-xs text-muted-foreground">
                      {new Date(row.created_at).toLocaleString("id-ID")}
                    </span>
                  </div>
                  <p>{row.isi}</p>
                  {sekolah?.nama && (
                    <p className="mt-1 text-xs text-muted-foreground">{sekolah.nama}</p>
                  )}
                </li>
              );
            })
          )}
        </ul>
      </div>
    </div>
  );
}
