"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import {
  BarChart3,
  ClipboardList,
  Users,
  Building2,
  Wrench,
  Settings,
  PlusCircle,
  BookOpen,
  LayoutDashboard,
  ChevronLeft,
  Shield,
  LogOut,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { LABEL_PERAN } from "@/lib/utils";
import { useSidebar } from "@/lib/store";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";

interface NavItem {
  label: string;
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  separator?: string;
}

const NAV_PER_ROLE: Record<string, NavItem[]> = {
  administrator: [
    { label: "Dasbor Analitik", href: "/kelola/analitik", icon: BarChart3 },
    { label: "Pemantauan Tiket", href: "/kelola/pemantauan", icon: ClipboardList },
    { label: "Pengguna", href: "/kelola/pengguna", icon: Users, separator: "Master Data" },
    { label: "Unit Kerja", href: "/kelola/unit-kerja", icon: Building2 },
    { label: "Layanan", href: "/kelola/layanan", icon: Wrench },
    { label: "Pengaturan", href: "/pengaturan", icon: Settings, separator: "Sistem" },
  ],
  operator: [
    { label: "Ruang Kerja", href: "/tiket", icon: ClipboardList },
    { label: "Statistik Unit", href: "/tiket/statistik", icon: BarChart3 },
    { label: "Pengaturan", href: "/pengaturan", icon: Settings },
  ],
  pengguna: [
    { label: "Tiket Saya", href: "/tiket", icon: ClipboardList },
    { label: "Ajukan Layanan", href: "/tiket/baru", icon: PlusCircle },
    { label: "Pengaturan", href: "/pengaturan", icon: Settings },
  ],
};

export function Sidebar() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const { isOpen, toggle } = useSidebar();
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const peran = session?.user?.peran || "pengguna";
  const navItems = NAV_PER_ROLE[peran] || [];

  // Auto-close on mobile when route changes or initial load
  const { close } = useSidebar();
  
  useEffect(() => {
    const handleResize = () => {
      if (window.innerWidth < 768 && isOpen) {
        close();
      }
    };
    
    // Check initially
    handleResize();
    
    // Add event listener
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []); // Run once on mount

  useEffect(() => {
    if (window.innerWidth < 768) {
      close();
    }
  }, [pathname]);

  return (
    <>
      {/* Mobile Overlay */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-30 bg-black/50 backdrop-blur-sm md:hidden transition-opacity"
          onClick={toggle}
        />
      )}
      <aside
        className={cn(
          "fixed left-0 top-0 z-40 h-screen bg-[var(--header-bg)] text-white transition-all duration-300 ease-in-out flex flex-col",
          isOpen ? "translate-x-0 w-64" : "-translate-x-full md:translate-x-0 md:w-64"
        )}
      >
      {/* Logo */}
      <div className="flex h-16 items-center gap-3 px-4">
        {/* Logo sekolah resmi */}
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white p-1">
          <img
            src="/logo-kemendikbud.png"
            alt="Logo Helpdesk Sekolah"
            className="h-full w-full object-contain"
          />
        </div>
        <div className="animate-fade-in overflow-hidden md:block" style={{ display: isOpen ? 'block' : undefined }}>
          <h1 className="text-sm font-bold text-white truncate">
            Helpdesk Sekolah
          </h1>
          <p className="text-[10px] text-blue-200 truncate">
            Sistem Layanan Pengaduan
          </p>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-1">
        {navItems.map((item, idx) => {
          const exactMatchExists = navItems.some(nav => pathname === nav.href);
          let isActive = exactMatchExists 
            ? pathname === item.href 
            : (pathname === item.href || (item.href !== "/" && pathname.startsWith(item.href + "/")));
            
          // Khusus Admin: Sorot "Pemantauan Tiket" jika sedang melihat detail tiket
          if (peran === "administrator" && item.href === "/kelola/pemantauan" && pathname.startsWith("/tiket/")) {
            isActive = true;
          }

          return (
            <div key={item.href}>
              {/* Separator */}
              {item.separator && (isOpen || true) && (
                <div className="pt-4 pb-2 px-3">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-blue-200/80">
                    {item.separator}
                  </p>
                </div>
              )}

              <Link
                href={item.href}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 group",
                  isActive
                    ? "bg-gradient-to-r from-brand-600 to-brand-500 text-white shadow-[0_4px_12px_rgba(0,74,153,0.25)]"
                    : "text-blue-100 hover:bg-white/10 hover:text-white"
                )}
              >
                <item.icon
                  className={cn(
                    "h-5 w-5 shrink-0 transition-colors",
                    isActive
                      ? "text-white"
                      : "text-blue-200 group-hover:text-white"
                  )}
                />
                <span className="truncate animate-fade-in md:block" style={{ display: isOpen ? 'block' : undefined }}>{item.label}</span>
              </Link>
            </div>
          );
        })}
      </nav>

      {/* User info */}
      {/* User info & Exit */}
      {session?.user && (
        <div className="mt-auto p-4 hidden md:block">
          <div className="flex items-center gap-3 mb-4 md:flex" style={{ display: isOpen ? 'flex' : undefined }}>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#025199] text-xs font-bold">
              {session.user.name
                ?.split(" ")
                .map((n) => n[0])
                .join("")
                .toUpperCase()
                .slice(0, 2)}
            </div>
            <div className="overflow-hidden flex-1">
              <p className="text-sm font-medium text-white truncate">
                {session.user.name}
              </p>
              <p className="text-[11px] text-blue-200 truncate">
                {LABEL_PERAN[peran]}
              </p>
            </div>
          </div>
          <button
            onClick={() => setLogoutDialogOpen(true)}
            className="flex w-full items-center justify-center gap-2 rounded-lg bg-white/10 py-2.5 text-sm font-medium text-white transition-colors hover:bg-red-500/80 hover:text-white md:flex"
            style={{ display: isOpen ? 'flex' : undefined }}
          >
            <LogOut className="h-4 w-4" />
            <span>Keluar</span>
          </button>
        </div>
      )}

      <DialogKonfirmasi
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        judul="Keluar Sesi"
        deskripsi="Apakah Anda yakin ingin keluar dari sistem? Anda harus masuk kembali untuk mengakses akun Anda."
        labelKonfirmasi="Ya, Keluar"
        variant="destructive"
        onKonfirmasi={() => signOut({ callbackUrl: "/masuk" })}
      />
    </aside>
    </>
  );
}
