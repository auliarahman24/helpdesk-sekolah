"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import {
  Menu,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/lib/store";
import { NotifikasiDropdown } from "@/components/layout/NotifikasiDropdown";

export function Topbar() {
  const { data: session } = useSession();
  const { toggle } = useSidebar();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center gap-4 bg-[#001b35] md:bg-[var(--background)]/90 text-white md:text-[var(--foreground)] px-4 md:px-6 transition-colors duration-300 border-none md:border-b md:border-[var(--border)] backdrop-blur-md shadow-none">
      {/* Mobile menu */}
      <Button
        variant="ghost"
        size="icon"
        className="md:hidden text-white md:text-[var(--foreground)] hover:bg-white/10 md:hover:bg-[var(--muted)]"
        onClick={toggle}
        aria-label="Menu"
      >
        <Menu className="h-5 w-5" />
      </Button>

      {/* Center Logo on mobile view */}
      <div className="flex-1 flex md:hidden justify-center">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white p-0.5">
            <img
              src="/logo-kemendikbud.png"
              alt="Logo Helpdesk Sekolah"
              className="h-full w-full object-contain"
            />
          </div>
          <div className="text-left leading-none">
            <div className="text-xs font-bold text-white">Helpdesk Sekolah</div>
            <div className="text-[8px] text-blue-200">Sistem Layanan Pengaduan</div>
          </div>
        </div>
      </div>

      {/* Breadcrumb area */}
      <div className="hidden md:block flex-1" />

      {/* Actions */}
      <div className="flex items-center gap-4">
        {/* User welcome greeting on desktop */}
        {session?.user && (
          <div className="hidden md:flex items-center gap-3">
            <div className="text-right">
              <span className="text-[10px] text-[var(--muted-foreground)] block uppercase tracking-wider font-semibold leading-tight">Selamat datang,</span>
              <span className="text-sm font-bold text-[var(--foreground)] leading-tight">{session.user.name}</span>
            </div>
            {/* Silhouette user avatar circle */}
            <div className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 border border-[var(--border)]">
              <User className="h-4 w-4" />
            </div>
          </div>
        )}

        {/* Notifikasi — live dropdown dengan SWR polling */}
        <NotifikasiDropdown />
      </div>
    </header>
  );
}
