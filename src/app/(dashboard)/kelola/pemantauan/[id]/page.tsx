"use client";

import { useState, useEffect, useCallback } from "react";
import { Loader2, Search, RotateCcw, ChevronLeft, ChevronRight } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { BadgePrioritas } from "@/components/tiket/BadgePrioritas";
import { formatTanggalWaktu } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";
import type { StatusTiket, Prioritas } from "@/lib/enums";
import { useRouter } from "next/navigation";

interface TiketItem { id: string; nomorTiket: string; namaLayanan: string; namaUnitKerja: string; status: StatusTiket; prioritas: Prioritas; penggunaNama: string; dibuat: string; }

export default function PemantauanPage() {
  const [tiket, setTiket] = useState<TiketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const router = useRouter();

  useEffect(() => { fetch("/api/tiket?limit=100").then(r => r.json()).then(d => setTiket(d.tiket || [])).catch(() => toast.error("Gagal")).finally(() => setLoading(false)); }, []);

  // Reset page when search query changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  const filtered = tiket.filter(t => t.nomorTiket.toLowerCase().includes(search.toLowerCase()) || t.namaLayanan.toLowerCase().includes(search.toLowerCase()) || t.penggunaNama.toLowerCase().includes(search.toLowerCase()));
  const totalPages = Math.max(1, Math.ceil(filtered.length / itemsPerPage));
  const paginated = filtered.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Pemantauan Tiket</h1><p className="text-sm text-[var(--muted-foreground)]">Pantau seluruh tiket dari semua unit kerja.</p></div>
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
          <Input 
            placeholder="Cari tiket berdasarkan nomor, nama layanan, atau pelapor..." 
            className="pl-11 h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-brand-500 font-semibold text-sm" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
        {search !== "" && (
          <button
            onClick={() => setSearch("")}
            className="w-full md:w-auto h-12 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm shadow-sm shrink-0"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        )}
      </div>
      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" /></div> : (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">No. Tiket</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Layanan</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Unit</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Pengguna</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Prioritas</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 dark:text-slate-500 font-medium">Tidak ada tiket ditemukan.</td>
                  </tr>
                ) : (
                  paginated.map(t => (
                    <tr key={t.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors cursor-pointer" onClick={() => router.push(`/tiket/${t.id}`)}>
                      <td className="px-6 py-4.5 font-mono text-xs font-bold text-brand-600 dark:text-brand-400">{t.nomorTiket}</td>
                      <td className="px-6 py-4.5 font-semibold text-slate-800 dark:text-slate-200">{t.namaLayanan}</td>
                      <td className="px-6 py-4.5 text-slate-500 dark:text-slate-400 font-semibold text-xs">{t.namaUnitKerja}</td>
                      <td className="px-6 py-4.5 font-semibold text-slate-700 dark:text-slate-350">{t.penggunaNama}</td>
                      <td className="px-6 py-4.5"><BadgeStatus status={t.status} /></td>
                      <td className="px-6 py-4.5"><BadgePrioritas prioritas={t.prioritas} /></td>
                      <td className="px-6 py-4.5 text-xs text-slate-400 dark:text-slate-500 font-semibold">{formatTanggalWaktu(t.dibuat)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
              <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Menampilkan <span className="font-bold text-slate-700 dark:text-slate-200">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-200">{Math.min(currentPage * itemsPerPage, filtered.length)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-200">{filtered.length}</span> tiket
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-1 px-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Halaman {currentPage}</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">dari {totalPages}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
