import Link from "next/link";
import { 
  Shield, 
  ArrowRight, 
  CheckCircle2, 
  Users, 
  Clock, 
  Search, 
  FileText, 
  Activity, 
  Building2, 
  LogIn, 
  ChevronRight 
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { prisma } from "@/lib/prisma";
import { formatTanggal } from "@/lib/utils";
import type { Metadata } from "next";
import PapanTransparansiClient from "@/components/shared/PapanTransparansiClient";

export const metadata: Metadata = {
  title: "Helpdesk Metamedia — Sistem Layanan Terpadu Kampus",
  description: "Ajukan permohonan layanan terpadu, lacak status tiket, dan pantau transparansi layanan kampus Metamedia.",
};

async function getStatistik() {
  try {
    const [totalTiket, tiketSelesai, unitCount] = await Promise.all([
      prisma.tiket.count(),
      prisma.tiket.count({ where: { status: { in: ["MENUNGGU_KONFIRMASI", "DITUTUP"] } } }),
      prisma.unitKerja.count(),
    ]);
    return { totalTiket, tiketSelesai, unitCount };
  } catch { 
    return { totalTiket: 0, tiketSelesai: 0, unitCount: 4 }; 
  }
}

async function getTiketPublik() {
  try {
    return await prisma.tiket.findMany({
      where: { sembunyikanDariPublik: false },
      orderBy: { dibuat: "desc" },
      take: 6,
      select: { 
        nomorTiket: true, 
        namaLayanan: true, 
        namaUnitKerja: true, 
        status: true, 
        penggunaNama: true, 
        dibuat: true 
      },
    });
  } catch { 
    return []; 
  }
}

// Helper untuk waktu relatif yang realistis
function getWaktuRelatif(date: Date) {
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return "Baru saja";
  if (diffMins < 60) return `${diffMins} menit lalu`;
  if (diffHours < 24) return `${diffHours} jam lalu`;
  if (diffDays < 30) return `${diffDays} hari lalu`;
  return formatTanggal(date);
}

export default async function LandingPage() {
  const [statistik, tiketPublik] = await Promise.all([getStatistik(), getTiketPublik()]);

  const initialTickets = tiketPublik.map((t) => ({
    ...t,
    dibuat: t.dibuat.toISOString(),
  }));

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col font-sans selection:bg-brand-500 selection:text-white">
      
      {/* 1. NAVBAR */}
      <nav className="bg-navy-900 dark:bg-slate-950 text-white sticky top-0 z-50 transition-colors duration-300 shadow-md">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between relative">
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
          
          {/* Checkbox for mobile menu toggle */}
          <input type="checkbox" id="mobile-menu-toggle" className="peer hidden" />

          {/* Hamburger button (visible on mobile only) */}
          <label 
            htmlFor="mobile-menu-toggle" 
            className="md:hidden p-2 -mr-2 cursor-pointer text-slate-200 hover:text-white transition-colors relative z-50 select-none peer-checked:[&_.hamburger-icon]:hidden peer-checked:[&_.close-icon]:block"
          >
            {/* Hamburger Icon */}
            <svg className="hamburger-icon h-6 w-6 stroke-current fill-none block" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
            {/* Close (X) Icon */}
            <svg className="close-icon h-6 w-6 stroke-current fill-none hidden" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </label>

          {/* Desktop Navigation Links */}
          <div className="hidden md:flex items-center gap-8 text-sm font-semibold text-slate-200">
            <Link href="#" className="text-brand-300 transition-colors hover:text-brand-200">Beranda</Link>
            <Link href="#transparansi" className="transition-colors hover:text-white">Transparansi</Link>
            <Link href="#tentang" className="transition-colors hover:text-white">Tentang</Link>
          </div>

          {/* Mobile Navigation Links (Slide Down panel) */}
          <div className="absolute top-full left-0 right-0 bg-navy-900 dark:bg-slate-950 border-t border-navy-950/20 dark:border-slate-900/60 p-6 flex flex-col gap-4 shadow-xl md:hidden transition-all duration-300 origin-top transform scale-y-0 opacity-0 pointer-events-none peer-checked:scale-y-100 peer-checked:opacity-100 peer-checked:pointer-events-auto z-40">
            <label htmlFor="mobile-menu-toggle" className="contents">
              <Link href="#" className="text-brand-300 font-semibold transition-colors hover:text-brand-200">Beranda</Link>
            </label>
            <label htmlFor="mobile-menu-toggle" className="contents">
              <Link href="#transparansi" className="text-slate-200 font-semibold transition-colors hover:text-white">Transparansi</Link>
            </label>
            <label htmlFor="mobile-menu-toggle" className="contents">
              <Link href="#tentang" className="text-slate-200 font-semibold transition-colors hover:text-white">Tentang</Link>
            </label>
          </div>
        </div>
      </nav>

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden py-20 lg:py-28 border-b border-navy-950/20 dark:border-slate-900">
        
        {/* Background Image with Dark Overlay */}
        <div className="absolute inset-0 z-0 pointer-events-none">
          <img 
            src="/gedung-sekolah.png" 
            alt="Background Helpdesk Sekolah" 
            className="w-full h-full object-cover filter blur-[3px] scale-105"
          />
          {/* Multi-layered premium overlay to guarantee text contrast */}
          <div className="absolute inset-0 bg-gradient-to-b from-navy-950/95 via-navy-950/85 to-navy-950/95 dark:from-slate-950/98 dark:via-slate-950/90 dark:to-slate-950/98 mix-blend-multiply"></div>
          {/* Subtle central radial glow */}
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[500px] h-[500px] bg-brand-500/20 rounded-full blur-[120px] opacity-60"></div>
        </div>
        
        <div className="relative z-10 max-w-5xl mx-auto px-6 text-center">
          <div className="max-w-3xl mx-auto space-y-8 flex flex-col items-center">
            
            <h2 className="text-4xl md:text-5xl lg:text-6xl font-black text-white leading-[1.15] tracking-tight font-sans drop-shadow-sm">
              Helpdesk Sekolah
            </h2>
            
            <p className="text-slate-200 dark:text-slate-350 text-sm md:text-base lg:text-lg max-w-2xl leading-relaxed font-medium drop-shadow-sm">
              Akses mudah dan cepat ke seluruh layanan sekolah. Ajukan permohonan, lacak status layanan secara transparan, dan selesaikan dalam satu portal terpadu.
            </p>
            
            <div className="flex justify-center w-full">
              <Button size="xl" className="w-full sm:w-auto h-12 sm:h-14 px-8 text-sm sm:text-base bg-brand-600 hover:bg-brand-500 text-white shadow-lg shadow-brand-650/40 hover:shadow-brand-500/30 rounded-xl font-bold transition-all hover:scale-[1.02]" asChild>
                <Link href="/masuk">
                  <LogIn className="h-4.5 w-4.5 sm:h-5 sm:w-5 mr-2" /> Masuk ke Sistem
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </section>

      {/* 3. QUICK STATISTICS */}
      <section className="relative z-20 -mt-8 max-w-7xl mx-auto px-6 w-full">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          
          {/* Stat 1: Total Tiket */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center text-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 border border-blue-100/50 dark:border-blue-900/30">
              <FileText className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white font-sans leading-none">{statistik.totalTiket}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2 leading-normal">Total tiket masuk</div>
            </div>
          </div>

          {/* Stat 2: Selesai */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center text-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30">
              <CheckCircle2 className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white font-sans leading-none">{statistik.tiketSelesai}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2 leading-normal">Tiket diselesaikan</div>
            </div>
          </div>

          {/* Stat 3: SLA */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center text-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100/50 dark:border-orange-900/30">
              <Clock className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white font-sans leading-none">2 Jam</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2 leading-normal">Rata-rata respon</div>
            </div>
          </div>

          {/* Stat 4: Unit */}
          <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl p-4 sm:p-6 shadow-sm hover:shadow-md transition-all duration-300 flex flex-col items-center text-center gap-3">
            <div className="flex h-10 w-10 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl bg-purple-50 dark:bg-purple-950/40 text-purple-600 dark:text-purple-400 border border-purple-100/50 dark:border-purple-900/30">
              <Building2 className="h-5 w-5 sm:h-6 sm:w-6" />
            </div>
            <div className="flex flex-col items-center text-center">
              <div className="text-xl sm:text-2xl font-black tracking-tight text-slate-900 dark:text-white font-sans leading-none">{statistik.unitCount}</div>
              <div className="text-xs sm:text-sm font-semibold text-slate-500 dark:text-slate-400 mt-2 leading-normal">Unit layanan</div>
            </div>
          </div>

        </div>
      </section>

      {/* 4. PAPAN TRANSPARANSI LAYANAN */}
      <section id="transparansi" className="py-16 md:py-20 max-w-7xl mx-auto px-6 w-full space-y-8 scroll-mt-20">
        <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-900 pb-4">
          <h3 className="text-xl md:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-brand-500/10 dark:bg-brand-400/10 text-brand-600 dark:text-brand-400">
              <Activity className="h-5 w-5" />
            </div>
            Papan Transparansi Layanan
          </h3>
          <Link href="/transparansi" className="text-sm font-bold text-brand-600 dark:text-brand-400 hover:text-brand-700 dark:hover:text-brand-350 flex items-center gap-0.5 transition-colors">
            Lihat semua <ChevronRight className="h-4 w-4" />
          </Link>
        </div>

        {/* Tickets Grid (Client Side dengan Live Polling & Animasi) */}
        <PapanTransparansiClient initialTickets={initialTickets} />
      </section>

      {/* 5. ALUR LAYANAN */}
      <section className="py-16 md:py-20 border-t border-slate-100 dark:border-slate-900 bg-white dark:bg-slate-900/20">
        <div className="max-w-7xl mx-auto px-6 space-y-12">
          
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h3 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">Alur Layanan</h3>
            <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              Proses penanganan tiket dari awal hingga selesai yang dilakukan secara tertib dan akuntabel.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-4 gap-8 relative pt-4">
            
            {/* Step 1: Ajukan */}
            <div className="flex flex-col items-center text-center relative group">
              {/* Connector line (desktop only) */}
              <div className="hidden md:block absolute top-7 left-[65%] w-[70%] border-t-2 border-dashed border-slate-200 dark:border-slate-800 z-0">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t-2 border-r-2 border-slate-300 dark:border-slate-700 transform rotate-45"></div>
              </div>
              
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-lg border border-blue-100/50 dark:border-blue-900/30 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-all duration-300 shadow-sm z-10 relative">
                <FileText className="h-6 w-6" />
              </div>
              <div className="mt-4 relative z-10 space-y-1">
                <span className="text-[10px] font-black text-brand-500 dark:text-brand-400 uppercase tracking-widest block">LANGKAH 1</span>
                <h4 className="text-base md:text-lg font-black text-slate-900 dark:text-white">Ajukan</h4>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto leading-relaxed font-medium">
                  Pilih layanan dan lengkapi data formulir pengaduan.
                </p>
              </div>
            </div>

            {/* Step 2: Verifikasi */}
            <div className="flex flex-col items-center text-center relative group">
              {/* Connector line (desktop only) */}
              <div className="hidden md:block absolute top-7 left-[65%] w-[70%] border-t-2 border-dashed border-slate-200 dark:border-slate-800 z-0">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t-2 border-r-2 border-slate-300 dark:border-slate-700 transform rotate-45"></div>
              </div>
              
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-lg border border-blue-100/50 dark:border-blue-900/30 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-all duration-300 shadow-sm z-10 relative">
                <Users className="h-6 w-6" />
              </div>
              <div className="mt-4 relative z-10 space-y-1">
                <span className="text-[10px] font-black text-brand-500 dark:text-brand-400 uppercase tracking-widest block">LANGKAH 2</span>
                <h4 className="text-base md:text-lg font-black text-slate-900 dark:text-white">Verifikasi</h4>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto leading-relaxed font-medium">
                  Operator memverifikasi dan memeriksa kelengkapan berkas.
                </p>
              </div>
            </div>

            {/* Step 3: Diproses */}
            <div className="flex flex-col items-center text-center relative group">
              {/* Connector line (desktop only) */}
              <div className="hidden md:block absolute top-7 left-[65%] w-[70%] border-t-2 border-dashed border-slate-200 dark:border-slate-800 z-0">
                <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1.5 h-1.5 border-t-2 border-r-2 border-slate-300 dark:border-slate-700 transform rotate-45"></div>
              </div>
              
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-lg border border-blue-100/50 dark:border-blue-900/30 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-all duration-300 shadow-sm z-10 relative">
                <Activity className="h-6 w-6" />
              </div>
              <div className="mt-4 relative z-10 space-y-1">
                <span className="text-[10px] font-black text-brand-500 dark:text-brand-400 uppercase tracking-widest block">LANGKAH 3</span>
                <h4 className="text-base md:text-lg font-black text-slate-900 dark:text-white">Diproses</h4>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto leading-relaxed font-medium">
                  Petugas menyelesaikan aduan sesuai batasan waktu (SLA).
                </p>
              </div>
            </div>

            {/* Step 4: Selesai */}
            <div className="flex flex-col items-center text-center relative group">
              <div className="w-14 h-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 text-brand-600 dark:text-brand-400 flex items-center justify-center font-bold text-lg border border-blue-100/50 dark:border-blue-900/30 group-hover:bg-brand-600 group-hover:text-white group-hover:border-brand-600 transition-all duration-300 shadow-sm z-10 relative">
                <CheckCircle2 className="h-6 w-6" />
              </div>
              <div className="mt-4 relative z-10 space-y-1">
                <span className="text-[10px] font-black text-brand-500 dark:text-brand-400 uppercase tracking-widest block">LANGKAH 4</span>
                <h4 className="text-base md:text-lg font-black text-slate-900 dark:text-white">Selesai</h4>
                <p className="text-xs md:text-sm text-slate-500 dark:text-slate-400 max-w-[200px] mx-auto leading-relaxed font-medium">
                  Adun terselesaikan, tiket ditutup, dan Anda mendapat notifikasi.
                </p>
              </div>
            </div>

          </div>
        </div>
      </section>

      {/* 6. TENTANG SECTION */}
      <section id="tentang" className="py-16 md:py-24 border-t border-slate-100 dark:border-slate-900 bg-gradient-to-b from-white to-blue-50/60 dark:from-slate-900/10 dark:to-brand-950/10 scroll-mt-20">
        <div className="max-w-7xl mx-auto px-6 space-y-12 w-full">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <h3 className="text-2xl md:text-3xl font-black text-slate-900 dark:text-white">Mengapa Helpdesk Sekolah?</h3>
            <p className="text-sm md:text-base text-slate-500 dark:text-slate-400 font-medium leading-relaxed">
              Menghubungkan siswa, orang tua, dan warga sekolah dengan penanganan keluhan dan layanan sekolah secara modern.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            {/* Left Column: School Image with Overlay */}
            <div className="lg:col-span-6 relative rounded-3xl overflow-hidden shadow-2xl border border-slate-250/30 dark:border-slate-800/80 group">
              {/* Photo */}
              <img
                src="/gedung-sekolah.png"
                alt="Gedung Sekolah"
                className="w-full h-[320px] md:h-[400px] object-cover transition-transform duration-700 group-hover:scale-105"
              />
              {/* Brand Blue/Navy overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-navy-950/90 via-navy-900/40 to-transparent mix-blend-multiply opacity-90 transition-opacity duration-500 group-hover:opacity-85"></div>
              
              {/* Overlay Content */}
              <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-gold-500/25 border border-gold-500/50 backdrop-blur-sm text-gold-300 text-[10px] font-black tracking-widest uppercase">
                  Sekolah Terpadu
                </div>
                <h4 className="text-lg font-black tracking-wide">Sistem Helpdesk Sekolah</h4>
                <p className="text-xs text-slate-200 leading-relaxed font-medium">
                  Menghadirkan kenyamanan penanganan layanan akademis dan administratif langsung dari pusat sekolah.
                </p>
              </div>
            </div>

            {/* Right Column: Key Benefits Vertical List */}
            <div className="lg:col-span-6 space-y-6">
              
              {/* Benefit 1 */}
              <div className="flex gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/40 text-brand-600 dark:text-brand-400 border border-blue-100/50 dark:border-blue-900/30">
                  <Shield className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900 dark:text-white">Efisiensi Birokrasi</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    Menghilangkan hambatan komunikasi antara siswa/orang tua dan unit kerja sekolah melalui sistem disposisi otomatis langsung ke operator penanggungjawab.
                  </p>
                </div>
              </div>

              {/* Benefit 2 */}
              <div className="flex gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/40 text-emerald-600 dark:text-emerald-400 border border-emerald-100/50 dark:border-emerald-900/30">
                  <Activity className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900 dark:text-white">Transparansi Penuh</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    Setiap status perkembangan tiket dicatat secara terperinci pada papan keterbukaan publik (tanpa mengekspos data pribadi) sehingga penanganan berjalan akuntabel.
                  </p>
                </div>
              </div>

              {/* Benefit 3 */}
              <div className="flex gap-4 p-5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm hover:shadow-md transition-all duration-300">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-orange-50 dark:bg-orange-950/40 text-orange-600 dark:text-orange-400 border border-orange-100/50 dark:border-orange-900/30">
                  <Clock className="h-6 w-6" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-black text-slate-900 dark:text-white">Jaminan SLA Terpantau</h4>
                  <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed font-medium">
                    Setiap kategori layanan memiliki Service Level Agreement (SLA) khusus yang dipantau sistem untuk mencegah penumpukan tiket aduan yang terlantar.
                  </p>
                </div>
              </div>

            </div>
          </div>
        </div>
      </section>

      {/* 7. FOOTER */}
      <footer className="border-t-4 border-gold-500 bg-navy-950 dark:bg-slate-950 py-12 text-slate-300 dark:text-slate-400 transition-colors mt-auto">
        <div className="max-w-7xl mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="/logo-kemendikbud.png"
              alt="Logo Helpdesk Sekolah"
              className="h-10 w-auto object-contain"
            />
            <h2 className="text-lg font-black tracking-wider text-white">Helpdesk Sekolah</h2>
          </div>
          <div className="text-xs md:text-sm text-center md:text-right space-y-2">
            <p className="text-slate-300 dark:text-slate-400 font-semibold">
              <Link href="#" className="hover:text-brand-300 transition-colors">Kontak</Link> | <Link href="#" className="hover:text-brand-300 transition-colors">Kebijakan Privasi</Link>
            </p>
            <p className="text-slate-400 dark:text-slate-500 font-medium">Copyright © {new Date().getFullYear()} Helpdesk Sekolah. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}
