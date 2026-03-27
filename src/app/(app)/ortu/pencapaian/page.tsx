import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";

export default async function OrtuPencapaianPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();
  const { data: links } = await supabase.from("anak_orang_tua").select("anak_id").eq("user_id", profile.id);
  const anakIds = (links ?? []).map((l) => l.anak_id);

  const { data: anakRows } =
    anakIds.length > 0
      ? await supabase.from("anak").select("id, nama").in("id", anakIds)
      : { data: [] as { id: string; nama: string }[] };

  const namaById = Object.fromEntries((anakRows ?? []).map((a) => [a.id, a.nama]));

  const { data: capaian } =
    anakIds.length > 0
      ? await supabase
          .from("pencapaian")
          .select("*")
          .in("anak_id", anakIds)
          .order("created_at", { ascending: false })
      : { data: [] as unknown[] };

  const rows = (capaian ?? []) as {
    id: string;
    anak_id: string;
    deskripsi: string | null;
    foto_url: string | null;
    created_at: string;
  }[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Pencapaian</h1>
        <p className="text-muted-foreground text-sm">E-rapor perkembangan anak.</p>
      </div>
      <div className="space-y-4">
        {rows.length === 0 ? (
          <p className="text-sm text-muted-foreground">Belum ada capaian yang tercatat.</p>
        ) : (
          rows.map((r) => (
            <Card key={r.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{namaById[r.anak_id] ?? "Anak"}</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {new Date(r.created_at).toLocaleString("id-ID")}
                </p>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <p>{r.deskripsi}</p>
                {r.foto_url && (
                  <div className="relative aspect-video max-h-48 w-full overflow-hidden rounded-md border">
                    <Image src={r.foto_url} alt="Bukti" fill className="object-cover" unoptimized />
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
