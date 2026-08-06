"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import {
  ClipboardList,
  Plus,
  User,
  Settings,
  BarChart3,
  Users,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  isSpecial?: boolean;
}

const MOBILE_NAV: Record<string, NavItem[]> = {
  administrator: [
    { label: "Analitik", href: "/kelola/analitik", icon: BarChart3 },
    { label: "Tiket", href: "/kelola/pemantauan", icon: ClipboardList },
    { label: "Pengguna", href: "/kelola/pengguna", icon: Users },
    { label: "Pengaturan", href: "/pengaturan", icon: Settings },
  ],
  operator: [
    { label: "Tiket", href: "/tiket", icon: ClipboardList },
    { label: "Statistik", href: "/tiket/statistik", icon: BarChart3 },
    { label: "Pengaturan", href: "/pengaturan", icon: Settings },
  ],
  pengguna: [
    { label: "Tiket", href: "/tiket", icon: ClipboardList },
    { label: "Ajukan Layanan", href: "/tiket/baru", icon: Plus, isSpecial: true },
    { label: "Profil", href: "/pengaturan", icon: User },
  ],
};

export function MobileNav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const peran = session?.user?.peran || "pengguna";
  
  // Administrator uses the Sidebar drawer on mobile, no need for MobileNav
  if (peran === "administrator") return null;

  const items = MOBILE_NAV[peran] || [];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-[var(--border)] bg-[var(--card)]/95 backdrop-blur-lg md:hidden safe-area-bottom">
      <div className="flex items-end justify-around px-2 py-2">
        {items.map((item) => {
          const isActive =
            pathname === item.href ||
            (item.href !== "/" && pathname.startsWith(item.href));
          
          if (item.isSpecial) {
            return (
              <Link
                key={item.href}
                href={item.href}
                className="flex flex-col items-center -mt-6 pb-1 relative z-10"
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-600 text-white shadow-lg shadow-brand-500/40 hover:bg-brand-700 active:scale-95 transition-all">
                  <Plus className="h-6 w-6" />
                </div>
                <span className="text-[10px] font-bold text-brand-600 mt-1">{item.label}</span>
              </Link>
            );
          }

          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex flex-col items-center gap-0.5 rounded-lg px-3 py-1 text-[11px] font-medium transition-colors",
                isActive
                  ? "text-brand-600"
                  : "text-[var(--muted-foreground)]"
              )}
            >
              <item.icon
                className={cn(
                  "h-5 w-5",
                  isActive && "text-brand-600"
                )}
              />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
