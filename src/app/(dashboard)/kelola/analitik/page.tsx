"use client";

import { useState, useEffect } from "react";
import { BarChart3, Users, Building2, Wrench, ClipboardList, TrendingUp, CheckCircle2, Clock } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { SkeletonStatCard } from "@/components/shared/SkeletonLoading";
import { toast } from "sonner";

interface Stats { totalTiket: number; tiketAktif: number; tiketSelesai: number; totalPengguna: number; totalUnitKerja: number; totalLayanan: number; perStatus: Record<string, number>; }

export default function AnalitikPage() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { fetch("/api/kelola/analitik").then(r => r.json()).then(setStats).catch(() => toast.error("Gagal memuat data")).finally(() => setLoading(false)); }, []);

  if (loading) return <div className="space-y-6"><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Dasbor Analitik</h1><div className="grid grid-cols-2 md:grid-cols-4 gap-4">{Array.from({ length: 8 }).map((_, i) => <SkeletonStatCard key={i} />)}</div></div>;

  const statCards = [
    { label: "Total Tiket", value: stats?.totalTiket || 0, icon: ClipboardList, color: "text-blue-600", bg: "bg-blue-50 dark:bg-blue-900/20" },
    { label: "Tiket Aktif", value: stats?.tiketAktif || 0, icon: Clock, color: "text-amber-600", bg: "bg-amber-50 dark:bg-amber-900/20" },
    { label: "Terselesaikan", value: stats?.tiketSelesai || 0, icon: CheckCircle2, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
    { label: "Tingkat Resolusi", value: stats?.totalTiket ? `${Math.round(((stats?.tiketSelesai || 0) / stats.totalTiket) * 100)}%` : "0%", icon: TrendingUp, color: "text-indigo-600", bg: "bg-indigo-50 dark:bg-indigo-900/20" },
    { label: "Pengguna", value: stats?.totalPengguna || 0, icon: Users, color: "text-violet-600", bg: "bg-violet-50 dark:bg-violet-900/20" },
    { label: "Unit Kerja", value: stats?.totalUnitKerja || 0, icon: Building2, color: "text-cyan-600", bg: "bg-cyan-50 dark:bg-cyan-900/20" },
    { label: "Layanan", value: stats?.totalLayanan || 0, icon: Wrench, color: "text-orange-600", bg: "bg-orange-50 dark:bg-orange-900/20" },
    { label: "KPI", value: "A+", icon: BarChart3, color: "text-emerald-600", bg: "bg-emerald-50 dark:bg-emerald-900/20" },
  ];

  const statusLabels: Record<string, string> = { MASUK: "Masuk", DIPROSES: "Diproses", TERTUNDA: "Tertunda", MENUNGGU_KONFIRMASI: "Selesai", DITUTUP: "Ditutup", KOMPLAIN: "Komplain", DIBATALKAN: "Dibatalkan" };
  const statusColors: Record<string, string> = { MASUK: "bg-blue-500", DIPROSES: "bg-indigo-500", TERTUNDA: "bg-orange-500", MENUNGGU_KONFIRMASI: "bg-emerald-500", DITUTUP: "bg-green-600", KOMPLAIN: "bg-red-500", DIBATALKAN: "bg-slate-400" };

  return (
    <div className="space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Dasbor Analitik</h1><p className="text-sm text-[var(--muted-foreground)]">Ringkasan statistik dan KPI sistem helpdesk.</p></div>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 stagger-children">
        {statCards.map(s => (<Card key={s.label} className="hover:shadow-md transition-shadow"><CardContent className="pt-6 flex items-center gap-4"><div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${s.bg}`}><s.icon className={`h-6 w-6 ${s.color}`} /></div><div><p className="text-2xl font-bold">{s.value}</p><p className="text-xs text-[var(--muted-foreground)]">{s.label}</p></div></CardContent></Card>))}
      </div>

      {/* Distribution */}
      {stats?.perStatus && (
        <Card><CardHeader><CardTitle>Distribusi Status Tiket</CardTitle></CardHeader><CardContent>
          <div className="space-y-3">
            {Object.entries(stats.perStatus).filter(([, v]) => v > 0).map(([status, count]) => {
              const pct = stats.totalTiket > 0 ? (count / stats.totalTiket) * 100 : 0;
              return (<div key={status} className="flex items-center gap-3"><span className="text-sm w-24 text-[var(--muted-foreground)]">{statusLabels[status] || status}</span><div className="flex-1 h-6 bg-[var(--muted)] rounded-full overflow-hidden"><div className={`h-full ${statusColors[status] || "bg-gray-400"} rounded-full transition-all duration-700`} style={{ width: `${pct}%` }} /></div><span className="text-sm font-medium w-12 text-right">{count}</span></div>);
            })}
          </div>
        </CardContent></Card>
      )}
    </div>
  );
}
