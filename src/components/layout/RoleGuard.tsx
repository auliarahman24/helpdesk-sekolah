"use client";

import { useSession } from "next-auth/react";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";

export function RoleGuard({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  useEffect(() => {
    if (status === "loading") return;

    if (status === "unauthenticated") {
      router.push(`/masuk?callbackUrl=${encodeURIComponent(pathname)}`);
      return;
    }

    if (session?.user) {
      const peran = session.user.peran;

      // 1. /kelola/* HANYA untuk administrator
      if (pathname.startsWith("/kelola") && peran !== "administrator") {
        router.replace("/tiket");
        return;
      }

      // 2. /tiket HANYA untuk operator dan pengguna (admin dilempar ke /kelola/pemantauan)
      if (pathname === "/tiket" && peran === "administrator") {
        router.replace("/kelola/pemantauan");
        return;
      }

      // 3. /tiket/baru HANYA untuk pengguna
      if (pathname === "/tiket/baru" && peran !== "pengguna") {
        router.replace("/tiket");
        return;
      }

      // 4. /tiket/statistik HANYA untuk operator
      if (pathname === "/tiket/statistik" && peran !== "operator") {
        router.replace("/tiket");
        return;
      }
    }
  }, [session, status, pathname, router]);

  // Tampilkan loading spinner jika sedang mengecek sesi atau sedang redirect
  if (status === "loading" || status === "unauthenticated") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  // Jika kondisi fail (saat useEffect mau redirect), tahan render children
  const peran = session?.user?.peran;
  if (
    (pathname.startsWith("/kelola") && peran !== "administrator") ||
    (pathname === "/tiket" && peran === "administrator") ||
    (pathname === "/tiket/baru" && peran !== "pengguna") ||
    (pathname === "/tiket/statistik" && peran !== "operator")
  ) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  return <>{children}</>;
}
