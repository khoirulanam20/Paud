import { redirect } from "next/navigation";
import { getProfile } from "@/lib/get-profile";

export default async function SekolahAdminLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "admin_sekolah") redirect("/dashboard");
  return <>{children}</>;
}
