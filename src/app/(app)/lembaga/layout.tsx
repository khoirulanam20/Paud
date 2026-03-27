import { redirect } from "next/navigation";
import { getProfile } from "@/lib/get-profile";

export default async function LembagaLayout({ children }: { children: React.ReactNode }) {
  const profile = await getProfile();
  if (!profile || profile.role !== "lembaga_admin") redirect("/dashboard");
  return <>{children}</>;
}
