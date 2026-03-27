import { createClient } from "@/lib/supabase/server";

/** Sekolah unik dari anak yang terhubung ke user_id orang tua */
export async function getOrtuSekolahIds(userId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data: links } = await supabase.from("anak_orang_tua").select("anak_id").eq("user_id", userId);
  const anakIds = (links ?? []).map((l) => l.anak_id);
  if (anakIds.length === 0) return [];
  const { data: anakRows } = await supabase.from("anak").select("sekolah_id").in("id", anakIds);
  const set = new Set((anakRows ?? []).map((a) => a.sekolah_id));
  return [...set];
}
