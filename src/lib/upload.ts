import type { SupabaseClient } from "@supabase/supabase-js";

export const STORAGE_BUCKET = "paud-assets";

export async function uploadPublicFile(
  supabase: SupabaseClient,
  path: string,
  file: File
): Promise<{ publicUrl: string | null; error: Error | null }> {
  const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, file, {
    upsert: true,
  });
  if (error) return { publicUrl: null, error };
  const { data } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
  return { publicUrl: data.publicUrl, error: null };
}
