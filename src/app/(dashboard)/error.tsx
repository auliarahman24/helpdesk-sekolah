"use client";

import { useEffect } from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[DASHBOARD_ERROR]", error);
  }, [error]);

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center animate-fade-in px-4">
      <div className="h-20 w-20 rounded-full bg-red-100 dark:bg-red-900/20 flex items-center justify-center">
        <AlertTriangle className="h-10 w-10 text-red-500" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-[var(--foreground)]">Terjadi Kesalahan</h2>
        <p className="text-sm text-[var(--muted-foreground)] mt-2 max-w-md">
          Sistem mengalami gangguan saat memproses permintaan Anda. Silakan coba lagi atau hubungi administrator.
        </p>
        {error.digest && (
          <p className="text-xs text-[var(--muted-foreground)] mt-3 font-mono bg-[var(--muted)]/50 inline-block px-3 py-1 rounded-md">
            Kode Error: {error.digest}
          </p>
        )}
      </div>
      <Button onClick={reset} className="gap-2 font-semibold">
        <RefreshCw className="h-4 w-4" />
        Coba Lagi
      </Button>
    </div>
  );
}
