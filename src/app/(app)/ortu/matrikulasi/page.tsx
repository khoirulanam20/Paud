import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrtuSekolahIds } from "@/lib/ortu-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OrtuMatrikulasiPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const schoolIds = await getOrtuSekolahIds(profile.id);
  const supabase = await createClient();

  const { data: rows } =
    schoolIds.length > 0
      ? await supabase.from("matrikulasi").select("*").in("sekolah_id", schoolIds).order("aspek")
      : { data: [] as unknown[] };

  const list = (rows ?? []) as {
    id: string;
    aspek: string;
    tujuan: string | null;
    strategi: string | null;
    indikator: string | null;
  }[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Matrikulasi</h1>
        <p className="text-muted-foreground text-sm">Panduan indikator perkembangan di sekolah anak.</p>
      </div>
      <div className="space-y-3">
        {list.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada data kurikulum.</p>
        ) : (
          list.map((m) => (
            <Card key={m.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{m.aspek}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm text-muted-foreground">
                {m.tujuan && (
                  <p>
                    <span className="font-medium text-foreground">Tujuan: </span>
                    {m.tujuan}
                  </p>
                )}
                {m.strategi && (
                  <p>
                    <span className="font-medium text-foreground">Strategi: </span>
                    {m.strategi}
                  </p>
                )}
                {m.indikator && (
                  <p>
                    <span className="font-medium text-foreground">Indikator: </span>
                    {m.indikator}
                  </p>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
