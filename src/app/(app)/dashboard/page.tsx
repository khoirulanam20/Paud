import { createClient } from "@/lib/supabase/server";
import { getProfile } from "@/lib/get-profile";
import { redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button-variants";
import { cn } from "@/lib/utils";

export default async function DashboardPage() {
  const profile = await getProfile();
  if (!profile) redirect("/login");

  const supabase = await createClient();

  if (profile.role === "lembaga_admin" && !profile.lembaga_id) {
    return (
      <div className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900 dark:border-amber-900 dark:bg-amber-950 dark:text-amber-100">
        Akun lembaga Anda belum memiliki <code className="rounded bg-black/5 px-1">lembaga_id</code>. Jalankan seed SQL
        atau perbarui baris <code className="rounded bg-black/5 px-1">profiles</code> di Supabase.
      </div>
    );
  }

  if (profile.role === "lembaga_admin" && profile.lembaga_id) {
    const [{ count: schoolCount }, { data: schools }] = await Promise.all([
      supabase
        .from("sekolah")
        .select("*", { count: "exact", head: true })
        .eq("lembaga_id", profile.lembaga_id),
      supabase.from("sekolah").select("id").eq("lembaga_id", profile.lembaga_id),
    ]);
    const ids = (schools ?? []).map((s) => s.id);
    let teacherCount = 0;
    let studentCount = 0;
    if (ids.length) {
      const [t, a] = await Promise.all([
        supabase.from("pengajar").select("*", { count: "exact", head: true }).in("sekolah_id", ids),
        supabase.from("anak").select("*", { count: "exact", head: true }).in("sekolah_id", ids),
      ]);
      teacherCount = t.count ?? 0;
      studentCount = a.count ?? 0;
    }
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Lembaga</h1>
          <p className="text-muted-foreground text-sm">Ringkasan di bawah naungan yayasan Anda.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Sekolah</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{schoolCount ?? 0}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Guru</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{teacherCount}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Murid</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{studentCount}</CardContent>
          </Card>
        </div>
        <Link className={cn(buttonVariants({ variant: "outline" }))} href="/lembaga/sekolah">
          Kelola sekolah
        </Link>
      </div>
    );
  }

  if (profile.role === "admin_sekolah" && profile.sekolah_id) {
    const sid = profile.sekolah_id;
    const [{ count: anak }, { count: guru }, { count: sarana }] = await Promise.all([
      supabase.from("anak").select("*", { count: "exact", head: true }).eq("sekolah_id", sid),
      supabase.from("pengajar").select("*", { count: "exact", head: true }).eq("sekolah_id", sid),
      supabase.from("sarana").select("*", { count: "exact", head: true }).eq("sekolah_id", sid),
    ]);
    return (
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Dashboard Admin Sekolah</h1>
          <p className="text-muted-foreground text-sm">Operasional cabang Anda.</p>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Anak</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{anak ?? 0}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Pengajar</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{guru ?? 0}</CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Sarana</CardTitle>
            </CardHeader>
            <CardContent className="text-3xl font-semibold">{sarana ?? 0}</CardContent>
          </Card>
        </div>
      </div>
    );
  }

  if (profile.role === "pengajar") {
    return (
      <div className="space-y-4">
        <h1 className="text-2xl font-semibold tracking-tight">Dashboard Pengajar</h1>
        <p className="text-muted-foreground text-sm">Lihat jadwal kegiatan dan input capaian anak.</p>
        <div className="flex flex-wrap gap-2">
          <Link className={cn(buttonVariants())} href="/kegiatan/jadwal">
            Kegiatan
          </Link>
          <Link className={cn(buttonVariants({ variant: "outline" }))} href="/pencapaian/input">
            Input pencapaian
          </Link>
        </div>
      </div>
    );
  }

  /* orang_tua */
  const { data: links } = await supabase
    .from("anak_orang_tua")
    .select("anak_id")
    .eq("user_id", profile.id);
  const anakIds = (links ?? []).map((l) => l.anak_id);
  const { data: anakRows } =
    anakIds.length > 0
      ? await supabase.from("anak").select("id, nama, sekolah_id").in("id", anakIds)
      : { data: [] };
  const anakList = anakRows ?? [];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">Beranda</h1>
        <p className="text-muted-foreground text-sm">Profil anak dan akses cepat.</p>
      </div>
      {anakList.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            Belum ada anak terhubung ke akun Anda. Hubungi admin sekolah untuk pemetaan akun.
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {anakList.map((a) => (
            <Card key={a.id}>
              <CardHeader>
                <CardTitle>{a.nama}</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-wrap gap-2">
                <Link
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                  href="/ortu/kegiatan"
                >
                  Kegiatan
                </Link>
                <Link
                  className={cn(buttonVariants({ size: "sm", variant: "outline" }))}
                  href="/ortu/pencapaian"
                >
                  Pencapaian
                </Link>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
