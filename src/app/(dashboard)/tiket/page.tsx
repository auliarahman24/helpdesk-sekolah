"use client";

import { useState, useEffect, useCallback } from "react";
import { useSession } from "next-auth/react";
import { ClipboardList, Inbox, Clock, CheckCircle2, PlusCircle, AlertCircle, Search, ChevronLeft, ChevronRight, Loader2, X, Filter, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { KartuTiket } from "@/components/tiket/KartuTiket";
import { KartuTiketMahasiswa } from "@/components/tiket/KartuTiketMahasiswa";
import { KosongState } from "@/components/shared/KosongState";
import { SkeletonKartu } from "@/components/shared/SkeletonLoading";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { BadgePrioritas } from "@/components/tiket/BadgePrioritas";
import { formatTanggal, formatTanggalWaktu } from "@/lib/utils";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { StatusTiket, Prioritas } from "@/lib/enums";

interface TiketItem {
  id: string; nomorTiket: string; namaLayanan: string; namaUnitKerja: string; status: StatusTiket; prioritas: Prioritas; penggunaNama: string; dibuat: string; diperbarui: string; dataDinamis?: any;
}

export default function TiketPage() {
  const { data: session } = useSession();
  const [tiket, setTiket] = useState<TiketItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("aktif"); // For Mahasiswa
  
  // Operator Triage States
  const [search, setSearch] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("semua");
  const [filterPrioritas, setFilterPrioritas] = useState<string>("semua");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Mahasiswa Active Filter States
  const [searchActive, setSearchActive] = useState("");
  const [filterActiveStatus, setFilterActiveStatus] = useState("semua");
  const [currentActivePage, setCurrentActivePage] = useState(1);

  // Mahasiswa History Filter States
  const [searchHistory, setSearchHistory] = useState("");
  const [filterHistoryStatus, setFilterHistoryStatus] = useState("semua");
  const [currentHistoryPage, setCurrentHistoryPage] = useState(1);

  const peran = session?.user?.peran;
  const router = useRouter();

  const fetchTiket = useCallback(async () => {
    setLoading(true);
    try {
      let url = "/api/tiket?limit=500";
      const res = await fetch(url);
      const data = await res.json();
      setTiket(data.tiket || []);
    } catch { setTiket([]); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { if (peran) fetchTiket(); }, [fetchTiket, peran]);

  const pageTitle = peran === "operator" ? "Ruang Kerja" : peran === "administrator" ? "Pemantauan Tiket" : "Tiket Saya";

  // --- RENDER UNTUK MAHASISWA ---
  if (peran === "pengguna") {
    // 1. Data Segregation
    const actionRequiredTickets = tiket.filter(t => t.status === "MENUNGGU_KONFIRMASI");
    const activeTickets = tiket.filter(t => ["MASUK", "DIPROSES", "TERTUNDA"].includes(t.status));
    const historyTickets = tiket.filter(t => ["DITUTUP", "DIBATALKAN", "KOMPLAIN"].includes(t.status));
    
    // Filter active tickets
    const filteredActiveTickets = activeTickets.filter(t => {
      const matchSearch = searchActive === "" || 
        t.nomorTiket.toLowerCase().includes(searchActive.toLowerCase()) || 
        t.namaLayanan.toLowerCase().includes(searchActive.toLowerCase());
      const matchStatus = filterActiveStatus === "semua" || t.status === filterActiveStatus;
      return matchSearch && matchStatus;
    }).sort((a, b) => new Date(b.dibuat).getTime() - new Date(a.dibuat).getTime());

    const totalActivePages = Math.max(1, Math.ceil(filteredActiveTickets.length / itemsPerPage));
    const paginatedActiveTickets = filteredActiveTickets.slice(
      (currentActivePage - 1) * itemsPerPage,
      currentActivePage * itemsPerPage
    );

    // Filter history tickets based on search and status
    const filteredHistoryTickets = historyTickets.filter(t => {
      const matchSearch = searchHistory === "" || 
        t.nomorTiket.toLowerCase().includes(searchHistory.toLowerCase()) || 
        t.namaLayanan.toLowerCase().includes(searchHistory.toLowerCase());
      const matchStatus = filterHistoryStatus === "semua" || t.status === filterHistoryStatus;
      return matchSearch && matchStatus;
    }).sort((a, b) => new Date(b.dibuat).getTime() - new Date(a.dibuat).getTime()); // Latest first
    
    // Pagination for history
    const totalHistoryPages = Math.max(1, Math.ceil(filteredHistoryTickets.length / itemsPerPage));
    const paginatedHistoryTickets = filteredHistoryTickets.slice(
      (currentHistoryPage - 1) * itemsPerPage,
      currentHistoryPage * itemsPerPage
    );

    return (
      <div className="space-y-8 animate-fade-in pb-12">
        {/* Header & CTA */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-2">
          <div>
            <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] text-[var(--foreground)]">{pageTitle}</h1>
            <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola dan pantau semua tiket layanan Anda</p>
          </div>
          <Button className="hidden md:flex w-full md:w-auto justify-center items-center !bg-brand-600 hover:!bg-brand-700 text-white rounded-lg px-5 py-2.5 shadow-sm transition-all font-bold text-sm" asChild>
            <Link href="/tiket/baru">
              <PlusCircle className="h-4 w-4 mr-2" /> Ajukan Layanan
            </Link>
          </Button>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({length: 3}).map((_, i) => <SkeletonKartu key={i} />)}
          </div>
        )}

        {!loading && (
          <>
            {/* Stats Cards Section */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4">
              {/* Card 1: Tiket Aktif */}
              <div className="relative rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 md:p-5 shadow-sm overflow-hidden group">
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-blue-500 rounded-b-xl md:rounded-b-2xl"></div>
                <div className="flex justify-between items-start mb-2 md:mb-3">
                  <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-blue-50 dark:bg-blue-950/30 text-blue-600 dark:text-blue-400">
                    <ClipboardList className="h-4 w-4 md:h-5 md:w-5" />
                  </div>
                </div>
                <p className="text-[10px] md:text-xs font-semibold text-[var(--muted-foreground)]">Tiket Aktif</p>
                <div className="flex flex-col md:flex-row md:items-baseline gap-0.5 md:gap-2 mt-1">
                  <span className="text-xl md:text-3xl font-black leading-none">{activeTickets.length}</span>
                  <span className="text-[10px] md:text-xs text-[var(--muted-foreground)] font-medium">Sedang diproses</span>
                </div>
              </div>

              {/* Card 2: Menunggu Konfirmasi */}
              <div className="relative rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 md:p-5 shadow-sm overflow-hidden group">
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-amber-500 rounded-b-xl md:rounded-b-2xl"></div>
                <div className="flex justify-between items-start mb-2 md:mb-3">
                  <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400">
                    <AlertCircle className="h-4 w-4 md:h-5 md:w-5" />
                  </div>
                </div>
                <p className="text-[10px] md:text-xs font-semibold text-[var(--muted-foreground)]">Menunggu Konfirmasi</p>
                <div className="flex flex-col md:flex-row md:items-baseline gap-0.5 md:gap-2 mt-1">
                  <span className="text-xl md:text-3xl font-black leading-none">{actionRequiredTickets.length}</span>
                  <span className="text-[10px] md:text-xs text-[var(--muted-foreground)] font-medium">Perlu tindakan Anda</span>
                </div>
              </div>

              {/* Card 3: Selesai */}
              <div className="relative rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 md:p-5 shadow-sm overflow-hidden group">
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-emerald-500 rounded-b-xl md:rounded-b-2xl"></div>
                <div className="flex justify-between items-start mb-2 md:mb-3">
                  <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400">
                    <CheckCircle2 className="h-4 w-4 md:h-5 md:w-5" />
                  </div>
                </div>
                <p className="text-[10px] md:text-xs font-semibold text-[var(--muted-foreground)]">Selesai</p>
                <div className="flex flex-col md:flex-row md:items-baseline gap-0.5 md:gap-2 mt-1">
                  <span className="text-xl md:text-3xl font-black leading-none">{historyTickets.length}</span>
                  <span className="text-[10px] md:text-xs text-[var(--muted-foreground)] font-medium">Tiket ditutup</span>
                </div>
              </div>

              {/* Card 4: Total Tiket */}
              <div className="relative rounded-xl md:rounded-2xl border border-[var(--border)] bg-[var(--card)] p-3 md:p-5 shadow-sm overflow-hidden group">
                <div className="absolute bottom-0 left-0 right-0 h-1 bg-purple-500 rounded-b-xl md:rounded-b-2xl"></div>
                <div className="flex justify-between items-start mb-2 md:mb-3">
                  <div className="flex h-8 w-8 md:h-10 md:w-10 items-center justify-center rounded-lg md:rounded-xl bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400">
                    <Inbox className="h-4 w-4 md:h-5 md:w-5" />
                  </div>
                </div>
                <p className="text-[10px] md:text-xs font-semibold text-[var(--muted-foreground)]">Total Tiket</p>
                <div className="flex flex-col md:flex-row md:items-baseline gap-0.5 md:gap-2 mt-1">
                  <span className="text-xl md:text-3xl font-black leading-none">{tiket.length}</span>
                  <span className="text-[10px] md:text-xs text-[var(--muted-foreground)] font-medium">Semua waktu</span>
                </div>
              </div>
            </div>

            {/* Top Level: Action Required */}
            {actionRequiredTickets.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-amber-600 dark:text-amber-500 font-bold px-2">
                  <AlertCircle className="h-5 w-5" /> <span>Tindakan Diperlukan</span>
                </div>
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {actionRequiredTickets.map(t => (
                    <div 
                      key={t.id} 
                      className="relative rounded-xl border-2 border-amber-400 dark:border-amber-500/60 bg-amber-50/60 dark:bg-amber-950/20 p-3.5 sm:p-5 shadow-[0_4px_20px_rgba(245,158,11,0.05)] hover:shadow-[0_4px_25px_rgba(245,158,11,0.12)] hover:border-amber-500 transition-all duration-300 group cursor-pointer overflow-hidden" 
                      onClick={() => router.push(`/tiket/${t.id}`)}
                    >
                      {/* Ambient background glow inside the action card */}
                      <div className="absolute -right-10 -bottom-10 h-24 w-24 rounded-full bg-amber-500/10 blur-xl group-hover:scale-125 transition-transform duration-500" />
                      
                      <div className="relative z-10 flex justify-between items-start mb-1.5 sm:mb-2">
                        <span className="font-mono text-[10px] sm:text-xs font-bold text-amber-700 dark:text-amber-400">{t.nomorTiket}</span>
                        <BadgeStatus status={t.status} />
                      </div>
                      <h3 className="relative z-10 text-sm sm:text-base font-bold text-amber-900 dark:text-amber-100 line-clamp-1 mb-3 sm:mb-4">{t.namaLayanan}</h3>
                      <Button variant="default" className="relative z-10 w-full h-9 sm:h-10 text-xs sm:text-sm !bg-amber-500 hover:!bg-amber-600 text-white shadow-none font-bold rounded-lg sm:rounded-xl">
                        Beri Konfirmasi Sekarang
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Mid & Bottom Level: Tabs (Aktif & Riwayat) */}
            <Tabs value={tab} onValueChange={setTab} className="w-full">
              <div className="flex items-center justify-center sm:justify-start mb-6 border-b border-[var(--border)] pb-2">
                <TabsList className="bg-transparent h-10 p-0 border-none gap-4">
                  <TabsTrigger 
                    value="aktif" 
                    className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-brand-600 data-[state=active]:text-brand-600 rounded-none px-2 h-10 font-semibold"
                  >
                    Tiket Aktif ({activeTickets.length})
                  </TabsTrigger>
                  <TabsTrigger 
                    value="riwayat" 
                    className="data-[state=active]:bg-transparent data-[state=active]:shadow-none data-[state=active]:border-b-2 data-[state=active]:border-brand-600 data-[state=active]:text-brand-600 rounded-none px-2 h-10 font-semibold"
                  >
                    Riwayat ({filteredHistoryTickets.length})
                  </TabsTrigger>
                </TabsList>
              </div>

              <TabsContent value="aktif" className="mt-0 outline-none space-y-4">
                {/* Search & Filter Controls for Student Active */}
                <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-3 sm:gap-4">
                  <div className="relative w-full md:flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
                    <Input 
                      placeholder="Cari Nomor Tiket atau Layanan..." 
                      value={searchActive} 
                      onChange={e => { setSearchActive(e.target.value); setCurrentActivePage(1); }}
                      className="pl-11 h-10 sm:h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl focus-visible:ring-brand-500 font-semibold text-sm"
                    />
                  </div>
                  
                  <div className="w-full md:w-auto flex flex-row items-center gap-2 shrink-0">
                    <div className="flex-1 md:w-48 md:flex-initial">
                      <Select value={filterActiveStatus} onValueChange={v => { setFilterActiveStatus(v); setCurrentActivePage(1); }}>
                        <SelectTrigger className={`w-full h-10 sm:h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
                          filterActiveStatus === "semua" ? "[&>span]:w-full [&>span]:text-center [&>span]:pl-4" : ""
                        } ${
                          filterActiveStatus !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
                        }`}>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="semua">Semua Status</SelectItem>
                          <SelectItem value="MASUK">Masuk</SelectItem>
                          <SelectItem value="DIPROSES">Diproses</SelectItem>
                          <SelectItem value="TERTUNDA">Tertunda</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {(searchActive !== "" || filterActiveStatus !== "semua") && (
                      <button
                        onClick={() => { setSearchActive(""); setFilterActiveStatus("semua"); setCurrentActivePage(1); }}
                        className="h-10 sm:h-12 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer text-sm shadow-sm shrink-0 flex-1 md:flex-none md:w-28"
                      >
                        <RotateCcw className="h-4 w-4" /> Reset
                      </button>
                    )}
                  </div>
                </div>

                {filteredActiveTickets.length > 0 ? (
                  <>
                    {/* Desktop View Table */}
                    <div className="hidden md:block bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm text-left border-collapse">
                          <thead>
                            <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                              <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Nomor Tiket</th>
                              <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Layanan</th>
                              <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                              <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tanggal Dibuat</th>
                              <th className="py-4 px-6 text-right pr-8 w-12"></th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                            {paginatedActiveTickets.map(t => (
                              <tr 
                                key={t.id} 
                                onClick={() => router.push(`/tiket/${t.id}`)}
                                className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors cursor-pointer group"
                              >
                                <td className="py-4.5 px-6 font-mono text-xs font-bold text-brand-600 dark:text-brand-400 group-hover:underline whitespace-nowrap">{t.nomorTiket}</td>
                                <td className="py-4.5 px-6 font-semibold text-slate-800 dark:text-slate-200">{t.namaLayanan}</td>
                                <td className="py-4.5 px-6 whitespace-nowrap"><BadgeStatus status={t.status} /></td>
                                <td className="py-4.5 px-6 text-xs text-slate-400 dark:text-slate-500 font-semibold whitespace-nowrap">{formatTanggalWaktu(t.dibuat)}</td>
                                <td className="py-4.5 px-6 text-right pr-8 text-slate-400 group-hover:text-brand-600 transition-colors whitespace-nowrap">
                                  <ChevronRight className="h-4 w-4 ml-auto group-hover:translate-x-1 transition-transform" />
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      
                      {/* Pagination Controls for Active */}
                      {totalActivePages > 1 && (
                        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
                          <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                            Menampilkan <span className="font-bold text-slate-700 dark:text-slate-200">{(currentActivePage - 1) * itemsPerPage + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-200">{Math.min(currentActivePage * itemsPerPage, filteredActiveTickets.length)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-200">{filteredActiveTickets.length}</span> tiket
                          </div>
                          <div className="flex items-center gap-1">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setCurrentActivePage(p => Math.max(1, p - 1))} 
                              disabled={currentActivePage === 1} 
                              className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <ChevronLeft className="h-4 w-4" />
                            </Button>
                            <div className="flex items-center gap-1 px-2">
                              <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Halaman {currentActivePage}</span>
                              <span className="text-xs text-slate-400 dark:text-slate-500">dari {totalActivePages}</span>
                            </div>
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => setCurrentActivePage(p => Math.min(totalActivePages, p + 1))} 
                              disabled={currentActivePage === totalActivePages} 
                              className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <ChevronRight className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Mobile View Cards */}
                    <div className="grid md:hidden gap-4 stagger-children">
                      {paginatedActiveTickets.map(t => <KartuTiketMahasiswa key={t.id} {...t} />)}
                    </div>
                  </>
                ) : (
                  <KosongState judul="Tidak ada tiket aktif" deskripsi="Semua laporan Anda sudah selesai atau belum ada laporan yang dibuat." aksiLabel="Buat Laporan Baru" aksiHref="/tiket/baru" />
                )}
              </TabsContent>

              <TabsContent value="riwayat" className="mt-0 outline-none space-y-4">
                {/* Search & Filter Controls for Student History */}
                <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-4 sm:p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-3 sm:gap-4">
                  <div className="relative w-full md:flex-1">
                    <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
                    <Input 
                      placeholder="Cari Nomor Tiket atau Layanan..." 
                      value={searchHistory} 
                      onChange={e => { setSearchHistory(e.target.value); setCurrentHistoryPage(1); }}
                      className="pl-11 h-10 sm:h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl focus-visible:ring-brand-500 font-semibold text-sm"
                    />
                  </div>
                  
                  <div className="w-full md:w-auto flex flex-row items-center gap-2 shrink-0">
                    <div className="flex-1 md:w-48 md:flex-initial">
                      <Select value={filterHistoryStatus} onValueChange={v => { setFilterHistoryStatus(v); setCurrentHistoryPage(1); }}>
                        <SelectTrigger className={`w-full h-10 sm:h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-lg sm:rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
                          filterHistoryStatus === "semua" ? "[&>span]:w-full [&>span]:text-center [&>span]:pl-4" : ""
                        } ${
                          filterHistoryStatus !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
                        }`}>
                          <SelectValue placeholder="Status" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="semua">Semua Status</SelectItem>
                          <SelectItem value="DITUTUP">Selesai / Ditutup</SelectItem>
                          <SelectItem value="KOMPLAIN">Komplain</SelectItem>
                          <SelectItem value="DIBATALKAN">Dibatalkan</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    
                    {(searchHistory !== "" || filterHistoryStatus !== "semua") && (
                      <button
                        onClick={() => { setSearchHistory(""); setFilterHistoryStatus("semua"); setCurrentHistoryPage(1); }}
                        className="h-10 sm:h-12 px-4 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-lg sm:rounded-xl transition-all flex items-center justify-center gap-1.5 cursor-pointer text-sm shadow-sm shrink-0 flex-1 md:flex-none md:w-28"
                      >
                        <RotateCcw className="h-4 w-4" /> Reset
                      </button>
                    )}
                  </div>
                </div>

                {filteredHistoryTickets.length > 0 ? (
                  <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
                    {/* Desktop View Table */}
                    <div className="hidden md:block overflow-x-auto">
                      <table className="w-full text-sm text-left border-collapse">
                        <thead>
                          <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                            <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Nomor Tiket</th>
                            <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Layanan</th>
                            <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status Akhir</th>
                            <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Tanggal Selesai</th>
                            <th className="py-4 px-6 text-right pr-8 w-12"></th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                          {paginatedHistoryTickets.map(t => (
                            <tr key={t.id} onClick={() => router.push(`/tiket/${t.id}`)} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors cursor-pointer group">
                              <td className="py-4.5 px-6 font-mono text-xs font-bold text-brand-600 dark:text-brand-400 group-hover:underline whitespace-nowrap">{t.nomorTiket}</td>
                              <td className="py-4.5 px-6 font-semibold text-slate-800 dark:text-slate-200">{t.namaLayanan}</td>
                              <td className="py-4.5 px-6 whitespace-nowrap"><BadgeStatus status={t.status} /></td>
                              <td className="py-4.5 px-6 text-xs text-slate-400 dark:text-slate-500 font-semibold whitespace-nowrap">{formatTanggal(t.diperbarui || t.dibuat)}</td>
                              <td className="py-4.5 px-6 text-right pr-8 text-slate-400 group-hover:text-brand-600 transition-colors">
                                <ChevronRight className="h-4 w-4 ml-auto group-hover:translate-x-1 transition-transform" />
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Mobile View Cards */}
                    <div className="block md:hidden divide-y divide-[var(--border)]">
                      {paginatedHistoryTickets.map(t => (
                        <div 
                          key={t.id} 
                          onClick={() => router.push(`/tiket/${t.id}`)}
                          className="p-5 active:bg-[var(--muted)]/30 transition-colors cursor-pointer flex flex-col gap-2 relative overflow-hidden group"
                        >
                          <div className="absolute top-0 left-0 w-1 h-full bg-brand-500/10 group-active:bg-brand-500 transition-colors"></div>
                          
                          <div className="flex justify-between items-center">
                            <span className="font-mono text-xs font-semibold text-brand-600 dark:text-brand-400">
                              {t.nomorTiket}
                            </span>
                            <BadgeStatus status={t.status} />
                          </div>
                          
                          <h4 className="font-semibold text-[var(--foreground)] text-sm line-clamp-2">
                            {t.namaLayanan}
                          </h4>
                          
                          <div className="flex items-center gap-1.5 text-xs text-[var(--muted-foreground)] mt-1">
                            <Clock className="h-3.5 w-3.5" />
                            <span>Selesai {formatTanggal(t.diperbarui || t.dibuat)}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                    
                    {/* Pagination Controls for Student History */}
                    {totalHistoryPages > 1 && (
                      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
                        <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                          Menampilkan <span className="font-bold text-slate-700 dark:text-slate-200">{(currentHistoryPage - 1) * itemsPerPage + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-200">{Math.min(currentHistoryPage * itemsPerPage, filteredHistoryTickets.length)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-200">{filteredHistoryTickets.length}</span> riwayat
                        </div>
                        <div className="flex items-center gap-1">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setCurrentHistoryPage(p => Math.max(1, p - 1))}
                            disabled={currentHistoryPage === 1}
                            className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <ChevronLeft className="h-4 w-4" />
                          </Button>
                          <div className="flex items-center gap-1 px-2">
                            <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Halaman {currentHistoryPage}</span>
                            <span className="text-xs text-slate-400 dark:text-slate-500">dari {totalHistoryPages}</span>
                          </div>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            onClick={() => setCurrentHistoryPage(p => Math.min(totalHistoryPages, p + 1))}
                            disabled={currentHistoryPage === totalHistoryPages}
                            className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            <ChevronRight className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    )}
                  </div>
                ) : (
                  <KosongState judul="Belum ada riwayat" deskripsi="Tiket yang sudah ditutup atau dibatalkan dengan pencarian ini tidak ditemukan." />
                )}
              </TabsContent>
            </Tabs>
          </>
        )}
      </div>
    );
  }

  // --- RENDER UNTUK OPERATOR / ADMIN (Default View) ---
  
  // 1. KPI Actionable Metrics
  const kpiBaru = tiket.filter(t => t.status === "MASUK").length;
  const kpiKritis = tiket.filter(t => t.prioritas === "KRITIS").length;
  const kpiKomplain = tiket.filter(t => t.status === "KOMPLAIN").length;
  const kpiSla = tiket.filter(t => ["MASUK", "DIPROSES", "TERTUNDA"].includes(t.status) && (Date.now() - new Date(t.dibuat).getTime() > 24 * 60 * 60 * 1000)).length;

  // Stat cards — hanya informatif, TIDAK bisa diklik
  const statCards = [
    { id: "baru", label: "Tiket Baru Masuk", value: kpiBaru, icon: Inbox, accent: "border-l-blue-500", numColor: "text-blue-600", bg: "bg-blue-50", iconColor: "text-blue-600" },
    { id: "kritis", label: "Prioritas Kritis", value: kpiKritis, icon: AlertCircle, accent: "border-l-red-500", numColor: "text-red-600", bg: "bg-red-50", iconColor: "text-red-600" },
    { id: "komplain", label: "Komplain Siswa", value: kpiKomplain, icon: AlertCircle, accent: "border-l-orange-500", numColor: "text-orange-600", bg: "bg-orange-50", iconColor: "text-orange-600" },
    { id: "sla", label: "Mendekati Batas Waktu", value: kpiSla, icon: Clock, accent: "border-l-amber-500", numColor: "text-amber-600", bg: "bg-amber-50", iconColor: "text-amber-600" },
  ];

  // Label untuk indikator filter aktif
  const STATUS_LABELS: Record<string, string> = { MASUK: "Masuk", DIPROSES: "Diproses", TERTUNDA: "Tertunda", KOMPLAIN: "Komplain", DITUTUP: "Selesai / Ditutup" };
  const PRIORITAS_LABELS: Record<string, string> = { RENDAH: "Rendah", SEDANG: "Sedang", TINGGI: "Tinggi", KRITIS: "Kritis" };
  const isFiltered = filterStatus !== "semua" || filterPrioritas !== "semua" || search !== "";
  const resetFilter = () => { setFilterStatus("semua"); setFilterPrioritas("semua"); setSearch(""); setCurrentPage(1); };

  // 2. Data Processing (Filter & Sort)
  const filteredOperatorTickets = tiket.filter(t => {
    const matchSearch = search === "" || 
      t.nomorTiket.toLowerCase().includes(search.toLowerCase()) || 
      t.penggunaNama.toLowerCase().includes(search.toLowerCase()) ||
      t.namaLayanan.toLowerCase().includes(search.toLowerCase());
    
    const matchStatus = filterStatus === "semua" || t.status === filterStatus;
    const matchPrioritas = filterPrioritas === "semua" || t.prioritas === filterPrioritas;

    return matchSearch && matchStatus && matchPrioritas;
  }).sort((a, b) => {
    // Triage Sorting: Kritis and Komplain top
    const weight = (t: TiketItem) => {
      let w = 0;
      if (t.prioritas === "KRITIS") w += 100;
      if (t.status === "KOMPLAIN") w += 50;
      if (t.status === "MASUK") w += 20;
      return w;
    };
    const diff = weight(b) - weight(a);
    if (diff !== 0) return diff;
    return new Date(b.dibuat).getTime() - new Date(a.dibuat).getTime(); // Newest first
  });

  // 3. Pagination
  const totalPages = Math.max(1, Math.ceil(filteredOperatorTickets.length / itemsPerPage));
  const paginatedTickets = filteredOperatorTickets.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  return (
    <div className="space-y-6 animate-fade-in pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">{pageTitle}</h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-1">Kelola dan pantau tiket layanan terpadu secara efisien.</p>
        </div>
      </div>

      {/* KPI Cards — informatif saja, bukan tombol filter */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        {statCards.map(s => (
          <div
            key={s.id}
            className={`relative rounded-xl border border-[var(--border)] border-l-4 ${s.accent} bg-[var(--card)] p-4 overflow-hidden select-none`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className={`text-3xl font-black leading-none ${s.numColor}`}>{s.value}</p>
                <p className="text-xs font-semibold text-[var(--muted-foreground)] mt-1.5 leading-tight">{s.label}</p>
              </div>
              <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${s.bg}`}>
                <s.icon className={`h-4 w-4 ${s.iconColor}`} />
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {/* Filter Controls (Transparency Board Styled) */}
        <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm space-y-4 md:space-y-0 md:flex md:items-center md:gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
            <Input
              placeholder="Cari No. Tiket, Layanan, atau Pelapor..."
              value={search}
              onChange={e => { setSearch(e.target.value); setCurrentPage(1); }}
              className="pl-11 h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-brand-500 font-semibold text-sm"
            />
          </div>
          <Select value={filterStatus} onValueChange={v => { setFilterStatus(v); setCurrentPage(1); }}>
            <SelectTrigger className={`w-full md:w-48 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
              filterStatus !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
            }`}>
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Status</SelectItem>
              <SelectItem value="MASUK">Masuk</SelectItem>
              <SelectItem value="DIPROSES">Diproses</SelectItem>
              <SelectItem value="TERTUNDA">Tertunda</SelectItem>
              <SelectItem value="KOMPLAIN">Komplain</SelectItem>
              <SelectItem value="DITUTUP">Selesai / Ditutup</SelectItem>
            </SelectContent>
          </Select>
          <Select value={filterPrioritas} onValueChange={v => { setFilterPrioritas(v); setCurrentPage(1); }}>
            <SelectTrigger className={`w-full md:w-48 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
              filterPrioritas !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
            }`}>
              <SelectValue placeholder="Prioritas" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="semua">Semua Prioritas</SelectItem>
              <SelectItem value="RENDAH">Rendah</SelectItem>
              <SelectItem value="SEDANG">Sedang</SelectItem>
              <SelectItem value="TINGGI">Tinggi</SelectItem>
              <SelectItem value="KRITIS">Kritis</SelectItem>
            </SelectContent>
          </Select>
          {isFiltered && (
            <button
              onClick={resetFilter}
              className="w-full md:w-auto h-12 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm shadow-sm shrink-0"
            >
              <RotateCcw className="h-4 w-4" /> Reset
            </button>
          )}
        </div>

        {/* Active Filter Info */}
        {isFiltered && (
          <div className="flex items-center justify-between text-xs text-[var(--muted-foreground)] px-1">
            <span>
              Menampilkan <span className="font-semibold text-[var(--foreground)]">{filteredOperatorTickets.length}</span> tiket dari total <span className="font-semibold text-[var(--foreground)]">{tiket.length}</span>
            </span>
          </div>
        )}

        {/* Data Table (Transparency Board Styled) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="sticky top-0 z-10 bg-slate-50/80 dark:bg-slate-950/80 backdrop-blur border-b border-slate-100 dark:border-slate-800">
                <tr>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">No. Tiket</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Layanan & Pelapor</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">Prioritas</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider whitespace-nowrap">Tanggal Masuk</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {loading ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center"><Loader2 className="h-6 w-6 animate-spin text-[var(--primary)] mx-auto" /></td>
                  </tr>
                ) : paginatedTickets.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-12 text-center text-[var(--muted-foreground)]">Tidak ada tiket yang ditemukan dengan filter tersebut.</td>
                  </tr>
                ) : (
                  paginatedTickets.map(t => {
                    const isCritical = t.prioritas === "KRITIS";
                    const isKomplain = t.status === "KOMPLAIN";
                    const isUrgent = isCritical || isKomplain;
                    return (
                      <tr
                        key={t.id}
                        onClick={() => router.push(`/tiket/${t.id}`)}
                        className={`cursor-pointer transition-colors duration-100 group relative border-b border-slate-100 dark:border-slate-800/60 last:border-0 hover:bg-slate-50/40 dark:hover:bg-slate-950/10 ${
                          isCritical
                            ? "bg-red-50/30 hover:bg-red-100/30"
                            : isKomplain
                            ? "bg-orange-50/20 hover:bg-orange-100/20"
                            : ""
                        }`}
                      >
                        <td className="py-4 px-6 font-mono text-xs font-bold text-brand-600 dark:text-brand-400 whitespace-nowrap group-hover:underline relative">
                          {isUrgent && (
                            <div className={`w-1 h-full absolute left-0 top-0 bottom-0 ${isCritical ? "bg-red-500" : "bg-orange-400"}`} />
                          )}
                          {t.nomorTiket}
                        </td>
                        <td className="py-4 px-6 max-w-[280px]">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="font-semibold text-slate-800 dark:text-slate-200 truncate">{t.namaLayanan}</span>
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-50 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border border-slate-100 dark:border-slate-800 shrink-0 font-medium">{t.namaUnitKerja}</span>
                          </div>
                          <div className="text-xs text-slate-400 dark:text-slate-500 mt-1 truncate">
                            Pelapor: <span className="text-slate-700 dark:text-slate-350 font-medium">{t.penggunaNama}</span>
                          </div>
                        </td>
                        <td className="py-4 px-6 whitespace-nowrap"><BadgeStatus status={t.status} /></td>
                        <td className="py-4 px-6 whitespace-nowrap"><BadgePrioritas prioritas={t.prioritas} /></td>
                        <td className="py-4 px-6 text-xs text-slate-400 dark:text-slate-500 whitespace-nowrap">
                          {formatTanggalWaktu(t.dibuat)}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination Controls */}
          {!loading && filteredOperatorTickets.length > 0 && (
            <div className="flex items-center justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10">
              <div className="text-xs text-slate-400 dark:text-slate-500">
                Menampilkan <span className="font-medium text-slate-700 dark:text-slate-300">{(currentPage - 1) * itemsPerPage + 1}</span> - <span className="font-medium text-slate-700 dark:text-slate-300">{Math.min(currentPage * itemsPerPage, filteredOperatorTickets.length)}</span> dari <span className="font-medium text-slate-700 dark:text-slate-300">{filteredOperatorTickets.length}</span> tiket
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
      </div>
    </div>
  );
}
