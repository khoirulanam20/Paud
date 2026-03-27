import { redirect } from "next/navigation";
import { getProfile } from "@/lib/get-profile";

export default async function KegiatanLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || !["admin_sekolah", "pengajar"].includes(profile.role)) redirect("/dashboard");
  return <>{children}</>;
}
