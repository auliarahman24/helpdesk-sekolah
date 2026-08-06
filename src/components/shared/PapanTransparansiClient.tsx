"use client";

import { useEffect, useState } from "react";
import useSWR from "swr";
import { Clock, Activity } from "lucide-react";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { StatusTiket } from "@/lib/enums";
import { WARNA_STATUS } from "@/lib/state-machine";
import { maskNama } from "@/lib/utils";

interface TicketPublik {
  nomorTiket: string;
  namaLayanan: string;
  namaUnitKerja: string;
  status: string;
  dibuat: string;
  penggunaNama: string;
}

interface Props {
  initialTickets: TicketPublik[];
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Helper waktu relatif client-side untuk menghindari perbedaan SSR vs Hydration
function getWaktuRelatif(dateStr: string) {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 30) return `${diffDays} hari lalu`;
  
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export default function PapanTransparansiClient({ initialTickets }: Props) {
  const [mounted, setMounted] = useState(false);
  const [highlightedTickets, setHighlightedTickets] = useState<string[]>([]);
  const [cachedTickets, setCachedTickets] = useState<TicketPublik[]>(initialTickets);

  // SWR Polling setiap 20 detik, memanfaatkan server-side memory caching
  const { data } = useSWR("/api/tiket/publik", fetcher, {
    fallbackData: { tickets: initialTickets },
    refreshInterval: 20000, // Poll setiap 20 detik
    revalidateOnFocus: true,
  });

  const currentTickets: TicketPublik[] = data?.tickets || cachedTickets;

  useEffect(() => {
    setMounted(true);
  }, []);

  // Efek highlight ketika tiket baru terdeteksi
  useEffect(() => {
    if (!data?.tickets || data.tickets.length === 0) return;

    // Ambil list nomor tiket lama dari cache state
    const oldIds = new Set(cachedTickets.map((t) => t.nomorTiket));
    const newIds = data.tickets
      .map((t: TicketPublik) => t.nomorTiket)
      .filter((id: string) => !oldIds.has(id));

    if (newIds.length > 0) {
      setHighlightedTickets(newIds);
      
      // Hapus efek highlight setelah 4 detik
      const timer = setTimeout(() => {
        setHighlightedTickets([]);
      }, 4000);
      
      setCachedTickets(data.tickets);
      return () => clearTimeout(timer);
    }
  }, [data?.tickets, cachedTickets]);

  // Render static mockup server-side untuk menghindari pergeseran tata letak (layout shift)
  if (!mounted) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {initialTickets.map((t) => (
          <div
            key={t.nomorTiket}
            className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm"
          >
            <div className="flex items-start sm:items-center gap-4">
              <span className="h-2.5 w-2.5 rounded-full shrink-0 mt-2 sm:mt-0 bg-slate-400" />
              <div>
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <span className="font-mono font-bold text-brand-600 dark:text-brand-400 text-sm tracking-tight">{t.nomorTiket}</span>
                  <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">{t.namaUnitKerja}</span>
                </div>
                <p className="font-bold text-slate-800 dark:text-slate-100 leading-tight mt-1 text-sm md:text-base">{t.namaLayanan}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {currentTickets.length > 0 ? (
        currentTickets.map((t) => {
          const isNew = highlightedTickets.includes(t.nomorTiket);
          const statusWarna = WARNA_STATUS[t.status as StatusTiket];
          
          return (
            <div
              key={t.nomorTiket}
              className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-5 bg-white dark:bg-slate-900 border rounded-2xl shadow-sm hover:shadow-md hover:border-brand-350 dark:hover:border-brand-800 transition-all duration-500 hover:scale-[1.01] ${
                isNew
                  ? "border-emerald-500 bg-emerald-50/10 dark:bg-emerald-950/10 ring-2 ring-emerald-500/20 animate-fade-in"
                  : "border-slate-100 dark:border-slate-800/80"
              }`}
            >
              <div className="flex items-start sm:items-center gap-4">
                {/* Indikator status berbentuk bulatan */}
                <span
                  className={`h-2.5 w-2.5 rounded-full shrink-0 mt-2 sm:mt-0 ${
                    statusWarna?.dot || "bg-slate-400"
                  } ${isNew ? "animate-ping" : ""}`}
                  aria-hidden="true"
                />

                <div>
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-mono font-bold text-brand-600 dark:text-brand-400 text-sm tracking-tight">
                      {t.nomorTiket}
                    </span>
                    <span className="text-slate-300 dark:text-slate-700 hidden sm:inline">•</span>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                      {t.namaUnitKerja}
                    </span>
                    {isNew && (
                      <span className="px-1.5 py-0.5 text-[9px] font-black uppercase bg-emerald-500 text-white rounded-md animate-pulse ml-2">
                        Baru
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-slate-800 dark:text-slate-100 leading-tight mt-1 text-sm md:text-base">
                    {t.namaLayanan}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between sm:justify-end gap-3 border-t sm:border-t-0 pt-3 sm:pt-0 border-slate-50 dark:border-slate-800/50">
                <BadgeStatus
                  status={t.status as StatusTiket}
                  showDot={false}
                  className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5"
                />
                <span className="text-xs text-slate-400 dark:text-slate-500 font-semibold flex items-center gap-1 shrink-0">
                  <Clock className="w-3.5 h-3.5 opacity-55" />
                  {getWaktuRelatif(t.dibuat)}
                </span>
              </div>
            </div>
          );
        })
      ) : (
        <div className="col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-2xl py-16 text-center text-slate-400 dark:text-slate-500 shadow-sm">
          <div className="flex flex-col items-center justify-center gap-3">
            <Activity className="h-10 w-10 opacity-30" />
            <p className="font-medium text-sm">Belum ada tiket yang tersedia untuk publik.</p>
          </div>
        </div>
      )}
    </div>
  );
}
