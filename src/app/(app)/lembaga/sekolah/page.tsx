import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";

export default async function LembagaSekolahPage() {
  const profile = await getProfile();
  if (!profile?.lembaga_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("sekolah")
    .select("*")
    .eq("lembaga_id", profile.lembaga_id)
    .order("nama");

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Manajemen Sekolah</h1>
        <p className="text-muted-foreground text-sm">Unit sekolah di bawah lembaga Anda.</p>
      </div>
      <div className="rounded-md border">
        <h2 className="border-b px-4 py-3 text-sm font-medium">Sekolah</h2>
        <ul className="divide-y">
          {(data ?? []).map((row) => (
            <li key={row.id} className="flex flex-col gap-0.5 px-4 py-3 text-sm">
              <span className="font-medium">{row.nama}</span>
              <span className="text-muted-foreground font-mono text-xs">{row.alamat ?? "—"}</span>
            </li>
          ))}
        </ul>
      </div> 
    </div>
  );
}
