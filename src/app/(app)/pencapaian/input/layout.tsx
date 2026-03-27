import { redirect } from "next/navigation";
import { getProfile } from "@/lib/get-profile";

export default async function PencapaianInputLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || !["pengajar", "admin_sekolah"].includes(profile.role)) redirect("/dashboard");
  return <>{children}</>;
}
