import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getOrtuSekolahIds } from "@/lib/ortu-context";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Image from "next/image";

export default async function OrtuMenuPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const schoolIds = await getOrtuSekolahIds(profile.id);
  const today = new Date().toISOString().slice(0, 10);
  const supabase = await createClient();

  const { data: menus } =
    schoolIds.length > 0
      ? await supabase
          .from("menu_makanan")
          .select("*")
          .in("sekolah_id", schoolIds)
          .eq("tanggal", today)
          .order("judul")
      : { data: [] as unknown[] };

  const list = (menus ?? []) as {
    id: string;
    judul: string;
    deskripsi: string | null;
    gizi_info: string | null;
    foto_url: string | null;
  }[];

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Menu hari ini</h1>
        <p className="text-muted-foreground text-sm">{today}</p>
      </div>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">Belum ada menu untuk tanggal ini.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {list.map((m) => (
            <Card key={m.id}>
              <CardHeader className="pb-2">
                <CardTitle className="text-base">{m.judul}</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                {m.deskripsi && <p className="text-muted-foreground">{m.deskripsi}</p>}
                {m.gizi_info && <p className="text-xs text-muted-foreground">Gizi: {m.gizi_info}</p>}
                {m.foto_url && (
                  <div className="relative aspect-video max-h-40 w-full overflow-hidden rounded-md border">
                    <Image src={m.foto_url} alt="" fill className="object-cover" unoptimized />
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
