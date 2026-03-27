import type { UserRole } from "@/types/database";
import {
  ContactRound,
  GraduationCap,
  LayoutDashboard,
  MessageSquareWarning,
  School,
  Users,
  UtensilsCrossed,
  Wallet,
  Boxes,
  CalendarDays,
  BookOpen,
  Trophy,
  Baby,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon };

export function navForRole(role: UserRole): NavItem[] {
  switch (role) {
    case "lembaga_admin":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/lembaga/sekolah", label: "Sekolah", icon: School },
        { href: "/lembaga/pengguna", label: "Pengguna", icon: ContactRound },
        { href: "/lembaga/admin-sekolah", label: "Admin sekolah", icon: Users },
        { href: "/lembaga/feedback", label: "Kritik & saran", icon: MessageSquareWarning },
      ];
    case "admin_sekolah":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/sekolah/anak", label: "Anak", icon: Baby },
        { href: "/sekolah/pengajar", label: "Pengajar", icon: GraduationCap },
        { href: "/sekolah/sarana", label: "Sarana", icon: Boxes },
        { href: "/sekolah/menu", label: "Menu makanan", icon: UtensilsCrossed },
        { href: "/kegiatan/jadwal", label: "Kegiatan", icon: CalendarDays },
        { href: "/kegiatan/matrikulasi", label: "Matrikulasi", icon: BookOpen },
        { href: "/sekolah/cashflow", label: "Cashflow", icon: Wallet },
      ];
    case "pengajar":
      return [
        { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
        { href: "/kegiatan/jadwal", label: "Kegiatan", icon: CalendarDays },
        { href: "/kegiatan/matrikulasi", label: "Matrikulasi", icon: BookOpen },
        { href: "/pencapaian/input", label: "Pencapaian", icon: Trophy },
      ];
    case "orang_tua":
      return [
        { href: "/dashboard", label: "Beranda", icon: LayoutDashboard },
        { href: "/ortu/kegiatan", label: "Kegiatan", icon: CalendarDays },
        { href: "/ortu/matrikulasi", label: "Matrikulasi", icon: BookOpen },
        { href: "/ortu/pencapaian", label: "Pencapaian", icon: Trophy },
        { href: "/ortu/menu", label: "Menu", icon: UtensilsCrossed },
        { href: "/ortu/feedback", label: "Kritik & saran", icon: MessageSquareWarning },
      ];
    default:
      return [{ href: "/dashboard", label: "Dashboard", icon: LayoutDashboard }];
  }
}

export { School };
