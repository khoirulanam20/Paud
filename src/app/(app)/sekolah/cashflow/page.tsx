import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { CashflowManager } from "../cashflow/cashflow-manager";

export default async function CashflowPage() {
  const profile = await getProfile();
  if (!profile?.sekolah_id) redirect("/dashboard");

  const supabase = await createClient();
  const { data } = await supabase
    .from("cashflow")
    .select("*")
    .eq("sekolah_id", profile.sekolah_id)
    .order("tanggal", { ascending: false });

  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Cashflow</h1>
        <p className="text-muted-foreground text-sm">Pemasukan dan pengeluaran.</p>
      </div>
      <CashflowManager initialRows={data ?? []} sekolahId={profile.sekolah_id} />
    </div>
  );
}
