"use client";

import { useEffect, useRef } from "react";
import { StatusTiket } from "@/lib/enums";
import { LABEL_STATUS, WARNA_STATUS } from "@/lib/state-machine";
import { formatTanggalWaktu, cn, getProxyUrl } from "@/lib/utils";
import {
  Clock,
  CheckCircle2,
  XCircle,
  AlertTriangle,
  Pause,
  Loader2,
  Ban,
  ShieldCheck,
  MessageSquareWarning,
  FileCheck2,
  Download,
  FileImage,
  FileText,
} from "lucide-react";

const IKON_STATUS: Record<StatusTiket, React.ComponentType<{ className?: string }>> = {
  MASUK: Clock,
  DIPROSES: Loader2,
  TERTUNDA: Pause,
  MENUNGGU_KONFIRMASI: CheckCircle2,
  KOMPLAIN: MessageSquareWarning,
  DIBATALKAN: Ban,
  DITUTUP: ShieldCheck,
};

export interface LampiranOutputItem {
  url: string;
  namaFile: string;
  mimeType?: string;
  ukuranBytes?: number;
  diunggahOleh?: string;
  diunggahPada?: string;
}

interface RiwayatEntry {
  status: StatusTiket;
  tanggal: string;
  catatan?: string;
  oleh?: string;
  lampiran?: LampiranOutputItem[];
}

interface TimelineStatusProps {
  riwayat: RiwayatEntry[];
  lampiranOutput?: LampiranOutputItem[];
  className?: string;
}

export function TimelineStatus({ riwayat, lampiranOutput, className }: TimelineStatusProps) {
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Scroll to the newest status smoothly when riwayat updates
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [riwayat]);

  if (!riwayat || riwayat.length === 0) return null;

  return (
    <div className={cn("space-y-0 relative", className)}>
      {riwayat.map((entry, index) => {
        const Icon = IKON_STATUS[entry.status];
        const warna = WARNA_STATUS[entry.status];
        const isLast = index === riwayat.length - 1;

        // Tentukan lampiran yang akan ditampilkan untuk entri status ini
        // Fallback: Jika entri bernilai MENUNGGU_KONFIRMASI / DITUTUP tetapi belum memiliki entry.lampiran, gunakan lampiranOutput tiket
        const filesToDisplay = entry.lampiran && entry.lampiran.length > 0
          ? entry.lampiran
          : (["MENUNGGU_KONFIRMASI", "DITUTUP"].includes(entry.status) && lampiranOutput && lampiranOutput.length > 0
              ? lampiranOutput
              : null);

        return (
          <div key={index} className="flex gap-3">
            {/* Timeline line + dot */}
            <div className="flex flex-col items-center">
              <div
                className={cn(
                  "flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                  isLast ? warna.bg : "bg-[var(--muted)]"
                )}
              >
                <Icon
                  className={cn(
                    "h-4 w-4",
                    isLast ? warna.text : "text-[var(--muted-foreground)]"
                  )}
                />
              </div>
              {index < riwayat.length - 1 && (
                <div className="w-px flex-1 bg-[var(--border)] min-h-[24px]" />
              )}
            </div>

            {/* Content */}
            <div className="pb-6 pt-1 flex-1 min-w-0">
              <p
                className={cn(
                  "text-sm font-medium",
                  isLast ? "text-[var(--foreground)]" : "text-[var(--muted-foreground)]"
                )}
              >
                {LABEL_STATUS[entry.status]}
              </p>
              <p className="text-xs text-[var(--muted-foreground)] mt-0.5 font-medium">
                {formatTanggalWaktu(entry.tanggal)}
              </p>
              
              {(entry.catatan || (filesToDisplay && filesToDisplay.length > 0)) && (
                <div className={cn(
                  "text-sm mt-1.5 rounded-lg px-3 py-2 border space-y-2",
                  entry.status === "TERTUNDA" ? "bg-amber-50 dark:bg-amber-900/10 border-amber-200 dark:border-amber-900/50 text-amber-900 dark:text-amber-200" :
                  entry.status === "MENUNGGU_KONFIRMASI" || entry.status === "DITUTUP" ? "bg-emerald-50 dark:bg-emerald-900/10 border-emerald-200 dark:border-emerald-900/50 text-emerald-900 dark:text-emerald-200" :
                  entry.status === "KOMPLAIN" || entry.status === "DIBATALKAN" ? "bg-red-50 dark:bg-red-900/10 border-red-200 dark:border-red-900/50 text-red-900 dark:text-red-200" :
                  "bg-[var(--muted)]/50 border-transparent text-[var(--foreground)]"
                )}>
                  {entry.catatan && (
                    <div>
                      {["TERTUNDA", "MENUNGGU_KONFIRMASI", "DITUTUP", "KOMPLAIN", "DIBATALKAN"].includes(entry.status) && (
                        <span className="block text-[10px] uppercase tracking-wider font-bold opacity-60 mb-1">
                          {entry.status === "TERTUNDA" ? "Alasan Penundaan:" : 
                           entry.status === "KOMPLAIN" ? "Keluhan Pelapor:" : 
                           entry.status === "DIBATALKAN" ? "Alasan Dibatalkan:" : 
                           entry.status === "DITUTUP" ? "Catatan Penutupan Tiket:" :
                           "Catatan Operator:"}
                        </span>
                      )}
                      <span className={["TERTUNDA", "MENUNGGU_KONFIRMASI", "KOMPLAIN", "DITUTUP", "DIBATALKAN"].includes(entry.status) ? "font-medium" : ""}>
                        {entry.catatan}
                      </span>
                    </div>
                  )}

                  {/* Render berkas lampiran yang diunggah operator */}
                  {filesToDisplay && filesToDisplay.length > 0 && (
                    <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800/60 space-y-2">
                      <span className="block text-[11px] uppercase tracking-wider font-extrabold text-emerald-800 dark:text-emerald-300">
                        Lampiran Berkas:
                      </span>
                      {filesToDisplay.map((file, fIdx) => {
                        const isImage = /\.(jpg|jpeg|png|webp)$/i.test(file.namaFile);
                        const ukuranKB = file.ukuranBytes ? Math.round(file.ukuranBytes / 1024) : null;
                        return (
                          <div
                            key={fIdx}
                            className="flex items-center justify-between p-2.5 sm:p-3 rounded-xl bg-white dark:bg-slate-900 border border-emerald-300 dark:border-emerald-800 shadow-sm gap-2"
                          >
                            <div className="flex items-center gap-2.5 overflow-hidden min-w-0 flex-1">
                              <div className="p-2 rounded-lg bg-emerald-100 dark:bg-emerald-950 text-emerald-600 dark:text-emerald-400 shrink-0">
                                {isImage ? <FileImage className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                              </div>
                              <div className="truncate min-w-0 flex-1">
                                <p className="font-bold text-xs sm:text-sm text-slate-800 dark:text-slate-100 truncate">
                                  {file.namaFile}
                                </p>
                                {ukuranKB && <p className="text-[11px] font-medium text-slate-400 mt-0.5">{ukuranKB} KB</p>}
                              </div>
                            </div>
                            <a
                              href={getProxyUrl(file.url)}
                              target="_blank"
                              rel="noopener noreferrer"
                              download
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 sm:px-4 sm:py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 active:scale-95 text-white text-xs sm:text-sm font-bold shrink-0 transition-all shadow-sm cursor-pointer"
                            >
                              <Download className="w-3.5 h-3.5 sm:w-4 sm:h-4" /> Unduh
                            </a>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        );
      })}
      
      {/* Invisible element to act as scroll target */}
      <div ref={endRef} className="h-0 w-full" />
    </div>
  );
}
