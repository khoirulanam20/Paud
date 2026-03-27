import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrtuSekolahIds } from "@/lib/ortu-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export default async function OrtuKegiatanPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const schoolIds = await getOrtuSekolahIds(profile.id);
  const supabase = await createClient();
  const { data: rows } =
    schoolIds.length > 0
      ? await supabase
          .from("kegiatan")
          .select("*")
          .in("sekolah_id", schoolIds)
          .order("tanggal_mulai", { ascending: false })
      : { data: [] as unknown[] };

  const today = new Date().toISOString().slice(0, 10);
  const list = (rows ?? []) as {
    id: string;
    nama: string;
    deskripsi: string | null;
    tanggal_mulai: string | null;
    tanggal_selesai: string | null;
  }[];

  const hariIni = list.filter((k) => {
    const start = k.tanggal_mulai;
    const end = k.tanggal_selesai ?? k.tanggal_mulai;
    if (!start) return false;
    return today >= start && today <= (end ?? start);
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Kegiatan</h1>
        <p className="text-muted-foreground text-sm">Timeline dan kegiatan anak di sekolah.</p>
      </div>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Hari ini</h2>
        {hariIni.length === 0 ? (
          <p className="text-sm text-muted-foreground">Tidak ada kegiatan terjadwal hari ini.</p>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2">
            {hariIni.map((k) => (
              <Card key={k.id}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-base">{k.nama}</CardTitle>
                </CardHeader>
                {k.deskripsi && (
                  <CardContent className="text-sm text-muted-foreground">{k.deskripsi}</CardContent>
                )}
              </Card>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-2">
        <h2 className="text-sm font-medium text-muted-foreground">Semua jadwal</h2>
        <ul className="space-y-2">
          {list.length === 0 ? (
            <li className="text-sm text-muted-foreground">Belum ada data.</li>
          ) : (
            list.map((k) => (
              <li key={k.id} className="rounded-md border p-3 text-sm">
                <span className="font-medium">{k.nama}</span>
                <p className="text-muted-foreground text-xs">
                  {k.tanggal_mulai ?? "—"} — {k.tanggal_selesai ?? "—"}
                </p>
              </li>
            ))
          )}
        </ul>
      </section>
    </div>
  );
}
