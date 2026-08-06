"use client";

import { useEffect, useState } from "react";
import { formatTanggalWaktu, waktuRelatif } from "@/lib/utils";

/**
 * Komponen wrapper untuk rendering tanggal yang aman dari hydration mismatch.
 *
 * Masalah: fungsi seperti `waktuRelatif()` dan `formatTanggalWaktu()`
 * menggunakan `new Date()` yang menghasilkan output berbeda antara
 * server render time dan client hydration time.
 *
 * Solusi: Render placeholder di server, lalu swap ke tanggal aktual
 * setelah client mounting selesai (useEffect).
 */

interface ClientDateProps {
  date: string | Date;
  mode?: "relatif" | "lengkap";
  className?: string;
}

export function ClientDate({ date, mode = "lengkap", className }: ClientDateProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) {
    // Server render: tampilkan placeholder aman yang tidak berubah
    return (
      <span className={className} suppressHydrationWarning>
        —
      </span>
    );
  }

  const formatted = mode === "relatif" ? waktuRelatif(date) : formatTanggalWaktu(date);

  return (
    <span className={className} suppressHydrationWarning>
      {formatted}
    </span>
  );
}
