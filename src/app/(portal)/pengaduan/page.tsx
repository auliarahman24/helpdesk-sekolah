"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Shield, ArrowLeft, Search, Loader2, Wifi, Monitor, Wrench, Building, FileText, CreditCard, Folder } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";

interface Layanan { 
  id: string; 
  namaLayanan: string; 
  unitKerjaId: string; 
  namaUnitKerja: string; 
}

function getLayananIcon(namaLayanan: string, namaUnitKerja: string) {
  const combined = `${namaLayanan} ${namaUnitKerja}`.toLowerCase();
  if (combined.includes('internet') || combined.includes('wifi') || combined.includes('jaringan')) return Wifi;
  if (combined.includes('komputer') || combined.includes('printer') || combined.includes('hardware')) return Monitor;
  if (combined.includes('ruang') || combined.includes('fasilitas') || combined.includes('aula') || combined.includes('sarpras')) return Building;
  if (combined.includes('krs') || combined.includes('surat') || combined.includes('aktif') || combined.includes('akademik')) return FileText;
  if (combined.includes('spp') || combined.includes('bayar') || combined.includes('keuangan')) return CreditCard;
  if (combined.includes('perbaikan')) return Wrench;
  return Folder;
}

export default function PengaduanKatalogPage() {
  const router = useRouter();
  const [layananList, setLayananList] = useState<Layanan[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Semua");

  useEffect(() => {
    fetch("/api/layanan/publik")
      .then(r => r.json())
      .then((data) => { setLayananList(data); setLoading(false); })
      .catch(() => { toast.error("Gagal memuat layanan"); setLoading(false); });
  }, []);

  const categories = ["Semua", ...Array.from(new Set(layananList.map(l => l.namaUnitKerja)))];
  
  const filteredLayanan = layananList.filter(l => {
    const matchSearch = l.namaLayanan.toLowerCase().includes(searchQuery.toLowerCase()) || l.namaUnitKerja.toLowerCase().includes(searchQuery.toLowerCase());
    const matchCategory = selectedCategory === "Semua" || l.namaUnitKerja === selectedCategory;
    return matchSearch && matchCategory;
  });

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <nav className="border-b border-[var(--border)] bg-[var(--card)] sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"><ArrowLeft className="h-4 w-4" />Kembali</Link>
          <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-[var(--primary)]" /><span className="text-sm font-bold tracking-tight">Helpdesk Metamedia</span></div>
        </div>
      </nav>
      
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 animate-fade-in">
        <div className="mb-8 text-center md:text-left">
          <h1 className="text-3xl font-bold font-[family-name:var(--font-heading)]">Layanan Terpadu Tamu</h1>
          <p className="text-[var(--muted-foreground)] mt-2">Cari dan pilih layanan yang sesuai dengan kebutuhan Anda untuk mengajukan permohonan.</p>
        </div>
        
        <Card className="border-[var(--border)] shadow-sm">
          <CardHeader className="pb-4">
            <CardTitle className="text-lg font-bold text-[var(--foreground)]">Katalog Layanan Publik</CardTitle>
            <CardDescription>Hanya layanan yang tersedia untuk masyarakat umum yang ditampilkan di sini.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Search & Filter */}
            <div className="space-y-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  placeholder="Cari layanan berdasarkan nama atau unit kerja..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[var(--primary)] focus:border-transparent transition-all"
                />
              </div>
              
              <div className="flex flex-wrap gap-2">
                {categories.map(cat => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-200 ${
                      selectedCategory === cat 
                        ? "bg-[#024b8d] text-white shadow-md scale-105" 
                        : "bg-[var(--muted)] text-[var(--muted-foreground)] hover:bg-[var(--border)] hover:text-[var(--foreground)]"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            {/* Grid Layanan */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
              {filteredLayanan.map(l => {
                const Icon = getLayananIcon(l.namaLayanan, l.namaUnitKerja);
                return (
                  <div
                    key={l.id}
                    onClick={() => router.push(`/pengaduan/${l.id}`)}
                    className="cursor-pointer border border-[var(--border)] bg-[var(--card)] rounded-xl p-4 transition-all duration-200 hover:border-[#024b8d] hover:shadow-md hover:-translate-y-1 group"
                  >
                    <div className="flex items-start gap-4">
                      <div className="p-3 rounded-xl shrink-0 bg-[var(--muted)] text-[var(--muted-foreground)] group-hover:bg-[#024b8d]/10 group-hover:text-[#024b8d] transition-colors">
                        <Icon className="h-6 w-6" />
                      </div>
                      <div className="pt-0.5">
                        <h4 className="font-bold text-sm leading-tight text-[var(--foreground)] group-hover:text-[#024b8d] transition-colors line-clamp-2">{l.namaLayanan}</h4>
                        <p className="text-[11px] font-bold text-[var(--muted-foreground)] mt-1.5 uppercase tracking-wider">{l.namaUnitKerja}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            
            {!loading && layananList.length > 0 && filteredLayanan.length === 0 && (
              <div className="text-center p-8 border border-dashed border-[var(--border)] rounded-xl text-[var(--muted-foreground)] text-sm">
                Tidak ada layanan yang cocok dengan pencarian &quot;{searchQuery}&quot;.
              </div>
            )}
            {loading && (
              <div className="text-center p-8 border border-dashed border-[var(--border)] rounded-xl text-[var(--muted-foreground)] text-sm flex items-center justify-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" /> Memuat katalog layanan...
              </div>
            )}
            {!loading && layananList.length === 0 && (
              <div className="text-center p-8 border border-dashed border-[var(--border)] rounded-xl text-[var(--muted-foreground)] text-sm">
                Belum ada layanan publik yang tersedia saat ini.
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
