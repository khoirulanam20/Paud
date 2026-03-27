/**
 * Supabase Dashboard (versi baru) memakai "Publishable key" → NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY.
 * Nama lama di banyak tutorial: NEXT_PUBLIC_SUPABASE_ANON_KEY (isi sama).
 */
/** URL + kunci publik (aman di client / server untuk RLS). */
export function getSupabasePublicEnv(): { url: string; key: string } {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) {
    throw new Error(
      "Missing Supabase env: set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY (atau NEXT_PUBLIC_SUPABASE_ANON_KEY)"
    );
  }
  return { url, key };
}
