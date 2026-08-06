"use client";

import { Providers } from "@/components/providers";
import { Sidebar } from "@/components/layout/Sidebar";
import { Topbar } from "@/components/layout/Topbar";
import { MobileNav } from "@/components/layout/MobileNav";
import { RoleGuard } from "@/components/layout/RoleGuard";
import { useSidebar } from "@/lib/store";
import { cn } from "@/lib/utils";

function DashboardShell({ children }: { children: React.ReactNode }) {
  const { isOpen } = useSidebar();

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <Sidebar />
      <div
        className={cn(
          "transition-all duration-300 ease-in-out",
          "md:ml-64"
        )}
      >
        <Topbar />
        <main className="p-4 md:p-6 lg:p-8 pb-24 md:pb-8 min-h-[calc(100vh-4rem)]">
          {children}
        </main>
      </div>
      <MobileNav />
    </div>
  );
}

export default function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <Providers>
      <RoleGuard>
        <DashboardShell>{children}</DashboardShell>
      </RoleGuard>
    </Providers>
  );
}
