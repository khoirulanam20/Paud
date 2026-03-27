import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";

export default async function LembagaFeedbackPage() {
  const profile = await getProfile();
  if (!profile?.lembaga_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data: schools } = await supabase.from("sekolah").select("id").eq("lembaga_id", profile.lembaga_id);
  const schoolIds = (schools ?? []).map((s) => s.id);

  const { data: bySchool } =
    schoolIds.length > 0
      ? await supabase
          .from("kritik_saran")
          .select(
            "id, isi, status, created_at, user_id, sekolah_id, profiles ( email, full_name ), sekolah:sekolah_id ( nama )"
          )
          .in("sekolah_id", schoolIds)
          .order("created_at", { ascending: false })
      : { data: [] as unknown[] };

  const { data: byLembaga } = await supabase
    .from("kritik_saran")
    .select(
      "id, isi, status, created_at, user_id, sekolah_id, profiles ( email, full_name ), sekolah:sekolah_id ( nama )"
    )
    .eq("lembaga_id", profile.lembaga_id)
    .order("created_at", { ascending: false });

  type FeedbackRow = {
    id: string;
    isi: string;
    status: string;
    created_at: string;
    profiles: { email: string | null; full_name: string | null } | null;
    sekolah: { nama: string } | null;
  };

  const seen = new Set<string>();
  const list: FeedbackRow[] = [];
  for (const row of [...(bySchool ?? []), ...(byLembaga ?? [])] as FeedbackRow[]) {
    if (seen.has(row.id)) continue;
    seen.add(row.id);
    list.push(row);
  }
  list.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Kritik & saran</h1>
        <p className="text-muted-foreground text-sm">Masukan orang tua untuk evaluasi.</p>
      </div>
      <ScrollArea className="h-[min(70vh,600px)] rounded-md border">
        <ul className="divide-y p-2">
          {list.length === 0 ? (
            <li className="py-8 text-center text-sm text-muted-foreground">Belum ada masukan.</li>
          ) : (
            list.map((row) => (
              <li key={row.id} className="space-y-2 py-4">
                <div className="flex flex-wrap items-center gap-2">
                  <Badge variant={row.status === "open" ? "default" : "secondary"}>{row.status}</Badge>
                  <span className="text-xs text-muted-foreground">
                    {new Date(row.created_at).toLocaleString("id-ID")}
                  </span>
                  {row.sekolah?.nama && (
                    <span className="text-xs text-muted-foreground">{row.sekolah.nama}</span>
                  )}
                </div>
                <p className="text-sm">{row.isi}</p>
                <p className="text-xs text-muted-foreground">
                  Dari: {row.profiles?.full_name || row.profiles?.email || "—"}
                </p>
              </li>
            ))
          )}
        </ul>
      </ScrollArea>
    </div>
  );
}
