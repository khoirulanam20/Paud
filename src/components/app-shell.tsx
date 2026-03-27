"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/database";
import { navForRole } from "@/lib/nav";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import { LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { Sheet, SheetContent } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";
import type { NavItem } from "@/lib/nav";

function ShellNavLinks({
  items,
  pathname,
  mobile,
  onNavigate,
}: {
  items: NavItem[];
  pathname: string;
  mobile?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <nav className={cn("flex gap-1", mobile ? "flex-col" : "flex-col px-2")}>
      {items.map(({ href, label, icon: Icon }) => {
        const active = pathname === href || pathname.startsWith(href + "/");
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active
                ? "bg-primary text-primary-foreground"
                : "text-muted-foreground hover:bg-muted hover:text-foreground"
            )}
          >
            <Icon className="size-4 shrink-0" />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

export function AppShell({
  profile,
  children,
}: {
  profile: Profile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const items = navForRole(profile.role);
  const bottomNavRoles = profile.role === "pengajar" || profile.role === "orang_tua";

  async function signOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/login");
    router.refresh();
  }

  return (
    <div className="flex min-h-[100dvh] flex-col md:flex-row">
      <aside className="hidden w-56 shrink-0 border-r bg-card md:flex md:flex-col">
        <div className="flex h-14 items-center border-b px-4">
          <Link href="/dashboard" className="font-semibold tracking-tight">
            PAUD Manager
          </Link>
        </div>
        <ScrollArea className="flex-1 py-4">
          <ShellNavLinks items={items} pathname={pathname} />
        </ScrollArea>
        <div className="border-t p-4">
          <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
          <p className="text-xs capitalize text-muted-foreground">{profile.role.replace("_", " ")}</p>
          <Button variant="ghost" size="sm" className="mt-2 w-full justify-start gap-2 px-2" onClick={signOut}>
            <LogOut className="size-4" />
            Keluar
          </Button>
        </div>
      </aside>

      <header className="flex h-14 items-center justify-between border-b px-4 md:hidden">
        <span className="font-semibold">PAUD</span>
        <Sheet open={open} onOpenChange={setOpen}>
          <Button
            variant="outline"
            size="icon"
            aria-label="Menu"
            type="button"
            onClick={() => setOpen(true)}
          >
            <Menu className="size-4" />
          </Button>
          <SheetContent side="left" className="w-64">
            <div className="mb-4 font-semibold">Menu</div>
            <ShellNavLinks
              items={items}
              pathname={pathname}
              mobile
              onNavigate={() => setOpen(false)}
            />
            <Separator className="my-4" />
            <Button variant="outline" className="w-full gap-2" onClick={signOut}>
              <LogOut className="size-4" />
              Keluar
            </Button>
          </SheetContent>
        </Sheet>
      </header>

      <main
        className={cn(
          "flex-1 overflow-auto p-4 pb-24 md:pb-4",
          bottomNavRoles && "md:pb-4"
        )}
      >
        {children}
      </main>

      {bottomNavRoles && (
        <nav className="fixed bottom-0 left-0 right-0 z-40 flex border-t bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden">
          {items.slice(0, 6).map(({ href, label, icon: Icon }) => {
            const active = pathname === href || pathname.startsWith(href + "/");
            return (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex flex-1 flex-col items-center gap-0.5 py-2 text-[10px] font-medium",
                  active ? "text-primary" : "text-muted-foreground"
                )}
              >
                <Icon className="size-5" />
                <span className="line-clamp-1 px-0.5 text-center">{label}</span>
              </Link>
            );
          })}
        </nav>
      )}
    </div>
  );
}
