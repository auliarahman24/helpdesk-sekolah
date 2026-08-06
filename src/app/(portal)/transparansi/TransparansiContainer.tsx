"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import useSWR from "swr";
import {
  ArrowLeft,
  FileText,
  Activity,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Loader2,
  Clock,
  Search
} from "lucide-react";
import SearchFilter from "./SearchFilter";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { StatusTiket } from "@/lib/enums";
import { maskNama } from "@/lib/utils";

interface TicketPublik {
  nomorTiket: string;
  namaLayanan: string;
  namaUnitKerja: string;
  status: string;
  dibuat: string;
  penggunaNama: string;
}

interface Stats {
  total: number;
  diproses: number;
  selesai: number;
}

interface Props {
  initialTickets: TicketPublik[];
  units: string[];
  stats: Stats;
}

const fetcher = (url: string) => fetch(url).then((res) => res.json());

// Helper format tanggal client-side
function formatTanggalClient(dateStr: string) {
  const date = new Date(dateStr);
  return date.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }) + " WIB";
}

export default function TransparansiContainer({ initialTickets, units, stats }: Props) {
  const [mounted, setMounted] = useState(false);

  // State filter & search
  const [searchVal, setSearchVal] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("");
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);

  // Debouncing pencarian selama 350ms agar hemat resource server
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchVal);
      setPage(1); // Reset ke halaman pertama saat mencari
    }, 350);
    return () => clearTimeout(handler);
  }, [searchVal]);

  // Reset page saat filter berubah
  useEffect(() => {
    setPage(1);
  }, [selectedUnit, selectedStatus]);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch SWR dinamis
  const apiUrl = `/api/tiket/publik?search=${encodeURIComponent(debouncedSearch)}&unit=${encodeURIComponent(selectedUnit)}&status=${encodeURIComponent(selectedStatus)}&page=${page}&limit=${limit}`;
  const { data, isValidating } = useSWR(apiUrl, fetcher, {
    fallbackData: page === 1 && limit === 10 && !selectedUnit && !selectedStatus && !debouncedSearch
      ? { tickets: initialTickets, total: stats.total, totalPages: Math.ceil(stats.total / 10) }
      : undefined,
    revalidateOnFocus: false,
    keepPreviousData: true,
  });

  const tickets: TicketPublik[] = data?.tickets || [];
  const totalItems = data?.total ?? 0;
  const totalPages = data?.totalPages ?? 1;

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">

      {/* Navbar konsisten dengan Homepage */}
      <nav className="bg-navy-900 dark:bg-slate-950 text-white shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo-kemendikbud.png"
              alt="Logo Helpdesk Sekolah"
              className="h-9 w-auto object-contain"
            />
            <div>
              <h1 className="text-sm md:text-base font-black tracking-wider text-white font-sans">
                HELPDESK <span className="text-brand-300 font-medium">SEKOLAH</span>
              </h1>
            </div>
          </div>
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 text-sm text-slate-200 hover:text-white transition-colors font-semibold"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali ke Beranda
          </Link>
        </div>
      </nav>

      {/* Main Body */}
      <div className="max-w-7xl mx-auto px-6 py-8 space-y-8">

        {/* Header */}
        <div>
          <h1 className="text-3xl font-black text-slate-950 dark:text-white tracking-tight">
            Papan Transparansi Layanan
          </h1>
          <p className="text-slate-500 dark:text-slate-400 font-semibold text-sm mt-1">
            Status pengajuan dan penyelesaian tiket sekolah secara terbuka.
          </p>
        </div>

        {/* Mini Stats Dashboard */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

          {/* Stat 1: Total Tiket Publik */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:scale-[1.01] hover:border-blue-500/20 dark:hover:border-blue-500/30 transition-all duration-300 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/30">
              <FileText className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-500 dark:text-slate-400">Total Tiket Publik</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{stats.total}</div>
            </div>
          </div>

          {/* Stat 2: Sedang Diproses */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:scale-[1.01] hover:border-orange-500/20 dark:hover:border-orange-500/30 transition-all duration-300 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100/50 dark:border-orange-900/30">
              <Activity className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-500 dark:text-slate-400">Sedang Diproses</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{stats.diproses}</div>
            </div>
          </div>

          {/* Stat 3: Selesai Ditangani */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-6 shadow-sm hover:shadow-md hover:scale-[1.01] hover:border-emerald-500/20 dark:hover:border-emerald-500/30 transition-all duration-300 flex items-center gap-4">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30">
              <CheckCircle2 className="h-6 w-6" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-500 dark:text-slate-400">Selesai Ditangani</div>
              <div className="text-2xl font-black text-slate-900 dark:text-white mt-0.5">{stats.selesai}</div>
            </div>
          </div>

        </div>

        {/* Filter Component */}
        <SearchFilter
          search={searchVal}
          setSearch={setSearchVal}
          unit={selectedUnit}
          setUnit={setSelectedUnit}
          status={selectedStatus}
          setStatus={setSelectedStatus}
          units={units}
        />

        {/* Table / List View */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden relative">
          {/* Loading Overlay */}
          {isValidating && (
            <div className="absolute inset-0 bg-white/40 dark:bg-slate-900/40 backdrop-blur-[1px] flex items-center justify-center z-10 transition-opacity">
              <div className="bg-white dark:bg-slate-850 p-3 rounded-2xl shadow-md border border-slate-100 dark:border-slate-800 flex items-center gap-2 text-slate-700 dark:text-slate-200">
                <Loader2 className="h-5 w-5 animate-spin text-brand-500" />
                <span className="text-xs font-bold">Sinkronisasi data...</span>
              </div>
            </div>
          )}

          {/* Desktop Table View */}
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">No. Tiket</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Unit Kerja</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Nama Layanan</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Waktu Diajukan</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {tickets.length > 0 ? (
                  tickets.map((t) => (
                    <tr key={t.nomorTiket} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                      <td className="py-4.5 px-6">
                        <span className="font-mono font-black text-brand-600 dark:text-brand-400 text-sm tracking-tight">{t.nomorTiket}</span>
                      </td>
                      <td className="py-4.5 px-6">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-350">{t.namaUnitKerja}</span>
                      </td>
                      <td className="py-4.5 px-6">
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-sm">{t.namaLayanan}</p>
                      </td>
                      <td className="py-4.5 px-6">
                        <BadgeStatus status={t.status as StatusTiket} className="text-[10px] tracking-wider uppercase font-bold px-2 py-0.5" />
                      </td>
                      <td className="py-4.5 px-6 text-xs font-semibold text-slate-400 dark:text-slate-500">
                        {mounted ? formatTanggalClient(t.dibuat) : "Memuat..."}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan={5} className="py-16 text-center text-slate-400 dark:text-slate-500 font-medium">
                      <div className="flex flex-col items-center justify-center gap-3">
                        <Search className="h-10 w-10 opacity-30" />
                        <p className="text-sm">Tidak ada tiket publik yang sesuai dengan filter pencarian.</p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Mobile List Card View */}
          <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-850">
            {tickets.length > 0 ? (
              tickets.map((t) => (
                <div key={t.nomorTiket} className="p-5 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="font-mono font-black text-brand-600 dark:text-brand-400 text-sm tracking-tight">{t.nomorTiket}</span>
                    <BadgeStatus status={t.status as StatusTiket} className="text-[9px] uppercase tracking-wider font-bold px-2 py-0.5" />
                  </div>
                  <div>
                    <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest block mb-0.5">{t.namaUnitKerja}</span>
                    <p className="font-bold text-slate-800 dark:text-slate-200 text-sm leading-snug">{t.namaLayanan}</p>
                  </div>
                  <div className="flex items-center gap-1.5 text-[10px] font-semibold text-slate-400 dark:text-slate-500 pt-1">
                    <Clock className="h-3.5 w-3.5 opacity-60" />
                    {mounted ? formatTanggalClient(t.dibuat) : "Memuat..."}
                  </div>
                </div>
              ))
            ) : (
              <div className="py-16 text-center text-slate-400 dark:text-slate-500 font-medium">
                <div className="flex flex-col items-center justify-center gap-3">
                  <Search className="h-10 w-10 opacity-30" />
                  <p className="text-sm px-6">Tidak ada tiket publik yang sesuai dengan filter pencarian.</p>
                </div>
              </div>
            )}
          </div>

          {/* Pagination Controls inside the Card */}
          {totalItems > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800/60 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
              {/* Left side: Info & Limit Selector */}
              <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs md:text-sm font-semibold text-slate-400 dark:text-slate-500">
                <div>
                  Menampilkan <span className="text-slate-700 dark:text-slate-200 font-bold">{(page - 1) * limit + 1}</span> - <span className="text-slate-700 dark:text-slate-200 font-bold">{Math.min(page * limit, totalItems)}</span> dari <span className="text-slate-700 dark:text-slate-200 font-bold">{totalItems}</span> tiket
                </div>
                <div className="flex items-center gap-1.5 border-l border-slate-200 dark:border-slate-800 pl-4">
                  <span>Baris per halaman:</span>
                  <select
                    value={limit}
                    onChange={(e) => {
                      setLimit(parseInt(e.target.value, 10));
                      setPage(1);
                    }}
                    className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg px-2 py-0.5 text-slate-700 dark:text-slate-350 cursor-pointer font-bold focus:outline-none focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 text-xs transition-all"
                  >
                    <option value={10}>10</option>
                    <option value={20}>20</option>
                    <option value={50}>50</option>
                  </select>
                </div>
              </div>

              {/* Right side: Page Navigation */}
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setPage((p) => Math.max(p - 1, 1))}
                  disabled={page === 1}
                  className="h-9 w-9 flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-slate-700 dark:text-slate-200 rounded-xl transition-all cursor-pointer shadow-sm disabled:cursor-not-allowed"
                >
                  <ChevronLeft className="h-4.5 w-4.5" />
                </button>
                <span className="text-xs md:text-sm font-bold text-slate-700 dark:text-slate-200 px-2">
                  Halaman {page} dari {totalPages}
                </span>
                <button
                  onClick={() => setPage((p) => Math.min(p + 1, totalPages))}
                  disabled={page === totalPages}
                  className="h-9 w-9 flex items-center justify-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:bg-slate-50 dark:hover:bg-slate-850 disabled:opacity-40 disabled:hover:bg-white dark:disabled:hover:bg-slate-900 text-slate-700 dark:text-slate-200 rounded-xl transition-all cursor-pointer shadow-sm disabled:cursor-not-allowed"
                >
                  <ChevronRight className="h-4.5 w-4.5" />
                </button>
              </div>
            </div>
          )}
        </div>

      </div>
    </div>
  );
}
