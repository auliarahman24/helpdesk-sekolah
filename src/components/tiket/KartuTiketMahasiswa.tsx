import Link from "next/link";
import { ChevronRight, FileText } from "lucide-react";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { formatTanggalWaktu } from "@/lib/utils";
import type { StatusTiket } from "@/lib/enums";

interface KartuTiketMahasiswaProps {
  id: string;
  nomorTiket: string;
  namaLayanan: string;
  status: StatusTiket;
  dibuat: string | Date;
  diperbarui: string | Date;
}

export function KartuTiketMahasiswa({ id, nomorTiket, namaLayanan, status, dibuat }: KartuTiketMahasiswaProps) {
  return (
    <Link href={`/tiket/${id}`} className="block group">
      <div className="rounded-xl border border-[var(--border)] bg-[var(--card)] hover:border-brand-500/50 hover:shadow-md transition-all p-4 flex items-center justify-between gap-3 overflow-hidden relative">
        {/* Left side: Icon + Text content */}
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {/* Circular Document Icon Container */}
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400">
            <FileText className="h-5 w-5" />
          </div>
          
          {/* Text data stack */}
          <div className="flex-1 min-w-0">
            <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
              {nomorTiket}
            </span>
            <h3 className="font-semibold text-sm text-[var(--foreground)] line-clamp-1 group-hover:text-brand-600 dark:group-hover:text-brand-400 transition-colors mt-0.5">
              {namaLayanan}
            </h3>
            
            {/* Status & Date */}
            <div className="flex items-center flex-wrap gap-2 mt-1.5">
              <BadgeStatus status={status} />
              <span className="text-[11px] text-[var(--muted-foreground)]">
                {formatTanggalWaktu(dibuat)}
              </span>
            </div>
          </div>
        </div>

        {/* Right side: Chevron */}
        <ChevronRight className="h-5 w-5 text-[var(--muted-foreground)] shrink-0 group-hover:translate-x-0.5 transition-transform" />
      </div>
    </Link>
  );
}
