import { redirect } from "next/navigation";
import { getProfile } from "@/lib/get-profile";

export default async function OrtuLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "orang_tua") redirect("/dashboard");
  return <>{children}</>;
}
