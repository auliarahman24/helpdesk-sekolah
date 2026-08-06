"use client";

import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Send,
  Search,
  Wifi,
  Monitor,
  Wrench,
  Building,
  FileText,
  CreditCard,
  Folder,
  ChevronRight,
  CheckCircle2,
  Circle,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import { FormRenderer, FormField } from "@/components/shared/FormRenderer";
import { cn } from "@/lib/utils";

interface Layanan {
  id: string;
  namaLayanan: string;
  namaUnitKerja: string;
  strukturFormulir: FormField[];
}

function getLayananIcon(namaLayanan: string, namaUnitKerja: string) {
  const combined = `${namaLayanan} ${namaUnitKerja}`.toLowerCase();
  if (combined.includes("internet") || combined.includes("wifi") || combined.includes("jaringan")) return Wifi;
  if (combined.includes("komputer") || combined.includes("printer") || combined.includes("hardware") || combined.includes("error") || combined.includes("sistem")) return Monitor;
  if (combined.includes("ruang") || combined.includes("fasilitas") || combined.includes("aula") || combined.includes("sarpras") || combined.includes("tamu")) return Building;
  if (combined.includes("krs") || combined.includes("surat") || combined.includes("aktif") || combined.includes("akademik") || combined.includes("kelulusan") || combined.includes("beasiswa") || combined.includes("ormawa") || combined.includes("kegiatan") || combined.includes("informasi") || combined.includes("keterangan")) return FileText;
  if (combined.includes("spp") || combined.includes("bayar") || combined.includes("keuangan") || combined.includes("ukt") || combined.includes("keringan")) return CreditCard;
  if (combined.includes("perbaikan") || combined.includes("podikti")) return Wrench;
  return Folder;
}

// Warna per unit kerja — skalabel karena digenerate dinamis dari palet tetap
const UNIT_COLORS: Record<string, { bg: string; text: string; dot: string }> = {};
const COLOR_PALETTE = [
  { bg: "bg-blue-50 border-blue-200",   text: "text-blue-700",   dot: "bg-blue-500" },
  { bg: "bg-emerald-50 border-emerald-200", text: "text-emerald-700", dot: "bg-emerald-500" },
  { bg: "bg-violet-50 border-violet-200",  text: "text-violet-700", dot: "bg-violet-500" },
  { bg: "bg-amber-50 border-amber-200",  text: "text-amber-700",  dot: "bg-amber-500" },
  { bg: "bg-rose-50 border-rose-200",   text: "text-rose-700",   dot: "bg-rose-500" },
  { bg: "bg-cyan-50 border-cyan-200",   text: "text-cyan-700",   dot: "bg-cyan-500" },
  { bg: "bg-fuchsia-50 border-fuchsia-200", text: "text-fuchsia-700", dot: "bg-fuchsia-500" },
  { bg: "bg-lime-50 border-lime-200",   text: "text-lime-700",   dot: "bg-lime-500" },
];

function getUnitColor(unitName: string) {
  if (!UNIT_COLORS[unitName]) {
    const idx = Object.keys(UNIT_COLORS).length % COLOR_PALETTE.length;
    UNIT_COLORS[unitName] = COLOR_PALETTE[idx];
  }
  return UNIT_COLORS[unitName];
}

// ── Step Indicator ───────────────────────────────────────────────────────────
function StepIndicator({ step }: { step: 1 | 2 }) {
  const steps = [
    { id: 1, label: "Pilih Layanan" },
    { id: 2, label: "Isi Formulir" },
  ];
  return (
    <div className="flex items-center gap-0 select-none">
      {steps.map((s, i) => {
        const done = step > s.id;
        const active = step === s.id;
        return (
          <div key={s.id} className="flex items-center">
            <div className={cn(
              "flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-semibold transition-all",
              done && "text-[var(--muted-foreground)]",
              active && "bg-[#024b8d] text-white shadow-sm",
              !done && !active && "text-[var(--muted-foreground)]"
            )}>
              {done
                ? <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                : <Circle className={cn("h-3.5 w-3.5", active ? "text-white" : "text-[var(--border)]")} />}
              <span>{s.label}</span>
            </div>
            {i < steps.length - 1 && (
              <ChevronRight className="h-4 w-4 text-[var(--border)] mx-1" />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ── Main Page ────────────────────────────────────────────────────────────────
export default function BuatTiketPage() {
  const router = useRouter();
  const [layananList, setLayananList] = useState<Layanan[]>([]);
  const [selectedLayanan, setSelectedLayanan] = useState<Layanan | null>(null);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUnit, setSelectedUnit] = useState("Semua");
  const [dataDinamis, setDataDinamis] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/layanan/internal")
      .then((r) => r.json())
      .then(setLayananList)
      .catch(() => toast.error("Gagal memuat layanan"));
  }, []);

  // Daftar unit unik dengan count masing-masing
  const units = useMemo(() => {
    const map: Record<string, number> = {};
    layananList.forEach((l) => {
      map[l.namaUnitKerja] = (map[l.namaUnitKerja] || 0) + 1;
    });
    return [{ name: "Semua", count: layananList.length }, ...Object.entries(map).map(([name, count]) => ({ name, count }))];
  }, [layananList]);

  const filteredLayanan = useMemo(() =>
    layananList.filter((l) => {
      const matchSearch =
        l.namaLayanan.toLowerCase().includes(searchQuery.toLowerCase()) ||
        l.namaUnitKerja.toLowerCase().includes(searchQuery.toLowerCase());
      const matchUnit = selectedUnit === "Semua" || l.namaUnitKerja === selectedUnit;
      return matchSearch && matchUnit;
    }),
    [layananList, searchQuery, selectedUnit]
  );

  const handleLayananSelect = (layanan: Layanan) => {
    setSelectedLayanan(layanan);
    setDataDinamis({});
  };

  const handleBack = () => {
    setSelectedLayanan(null);
    setDataDinamis({});
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedLayanan) return;

    if (selectedLayanan.strukturFormulir) {
      for (const field of selectedLayanan.strukturFormulir) {
        if (field.wajib && !dataDinamis[field.id]?.trim()) {
          toast.error(`Bagian "${field.label}" wajib diisi!`);
          return;
        }
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/tiket", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ layananId: selectedLayanan.id, dataDinamis }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(`Tiket ${data.nomorTiket} berhasil dibuat!`);
      router.push("/tiket");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal membuat tiket");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-in pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)] text-[var(--foreground)]">
            Ajukan Layanan
          </h1>
          <p className="text-sm text-[var(--muted-foreground)] mt-0.5">
            Pilih layanan yang sesuai dengan kebutuhan Anda
          </p>
        </div>
        <StepIndicator step={selectedLayanan ? 2 : 1} />
      </div>

      {/* ── STEP 1: KATALOG ── */}
      {!selectedLayanan && (
        <div className="flex flex-col lg:flex-row gap-5 animate-fade-in">

          {/* Sidebar Unit Kerja — desktop */}
          <aside className="hidden lg:flex flex-col w-56 shrink-0">
            <div className="sticky top-20">
              <p className="text-[10px] font-bold uppercase tracking-widest text-[var(--muted-foreground)] px-3 mb-2">
                Unit Kerja
              </p>
              <nav className="space-y-0.5">
                {units.map((u) => {
                  const isActive = selectedUnit === u.name;
                  const color = u.name !== "Semua" ? getUnitColor(u.name) : null;
                  return (
                    <button
                      key={u.name}
                      onClick={() => setSelectedUnit(u.name)}
                      className={cn(
                        "w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm transition-all duration-150 text-left group",
                        isActive
                          ? "bg-[#024b8d] text-white font-semibold shadow-sm"
                          : "text-[var(--foreground)] hover:bg-[var(--muted)] font-medium"
                      )}
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {color && !isActive && (
                          <span className={cn("h-2 w-2 rounded-full shrink-0", color.dot)} />
                        )}
                        {(!color || isActive) && (
                          <Layers className={cn("h-3.5 w-3.5 shrink-0", isActive ? "text-white/80" : "text-[var(--muted-foreground)]")} />
                        )}
                        <span className="truncate">{u.name}</span>
                      </div>
                      <span className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded-full shrink-0 ml-1",
                        isActive ? "bg-white/20 text-white" : "bg-[var(--muted)] text-[var(--muted-foreground)] group-hover:bg-[var(--border)]"
                      )}>
                        {u.count}
                      </span>
                    </button>
                  );
                })}
              </nav>
            </div>
          </aside>

          {/* Konten Utama */}
          <div className="flex-1 min-w-0">
            {/* Search + Filter Mobile (horizontal scroll) */}
            <div className="space-y-3 mb-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]" />
                <input
                  type="text"
                  placeholder="Cari nama layanan atau unit..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2.5 bg-[var(--background)] border border-[var(--border)] rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#024b8d] focus:border-transparent transition-all"
                />
              </div>

              {/* Horizontal pills — mobile only */}
              <div className="lg:hidden flex gap-2 overflow-x-auto pb-1 -mx-1 px-1 scrollbar-hide">
                {units.map((u) => {
                  const isActive = selectedUnit === u.name;
                  return (
                    <button
                      key={u.name}
                      onClick={() => setSelectedUnit(u.name)}
                      className={cn(
                        "shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all duration-150 border",
                        isActive
                          ? "bg-[#024b8d] text-white border-[#024b8d] shadow-sm"
                          : "bg-[var(--card)] text-[var(--foreground)] border-[var(--border)] hover:border-[#024b8d]/40"
                      )}
                    >
                      {u.name}
                      <span className={cn("ml-1.5 text-[10px]", isActive ? "opacity-80" : "text-[var(--muted-foreground)]")}>
                        {u.count}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Header hasil pencarian */}
            {layananList.length > 0 && (
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs text-[var(--muted-foreground)] font-medium">
                  {filteredLayanan.length} layanan
                  {selectedUnit !== "Semua" && <span> di <span className="font-bold text-[var(--foreground)]">{selectedUnit}</span></span>}
                  {searchQuery && <span> untuk &ldquo;<span className="font-bold text-[var(--foreground)]">{searchQuery}</span>&rdquo;</span>}
                </p>
              </div>
            )}

            {/* List Layanan */}
            <div className="border border-[var(--border)] rounded-2xl overflow-hidden bg-[var(--card)] shadow-sm">
              {/* Loading */}
              {layananList.length === 0 && (
                <div className="flex items-center justify-center gap-3 py-16 text-[var(--muted-foreground)] text-sm">
                  <Loader2 className="h-5 w-5 animate-spin" />
                  <span>Memuat katalog layanan...</span>
                </div>
              )}

              {/* Empty search result */}
              {layananList.length > 0 && filteredLayanan.length === 0 && (
                <div className="flex flex-col items-center justify-center py-16 text-center px-6">
                  <div className="h-14 w-14 rounded-full bg-[var(--muted)] flex items-center justify-center mb-4">
                    <Search className="h-6 w-6 text-[var(--muted-foreground)]" />
                  </div>
                  <p className="text-sm font-semibold text-[var(--foreground)] mb-1">Layanan tidak ditemukan</p>
                  <p className="text-xs text-[var(--muted-foreground)]">
                    Coba kata kunci lain atau pilih semua unit
                  </p>
                </div>
              )}

              {/* Layanan rows */}
              {filteredLayanan.map((l, idx) => {
                const Icon = getLayananIcon(l.namaLayanan, l.namaUnitKerja);
                const color = getUnitColor(l.namaUnitKerja);
                return (
                  <button
                    key={l.id}
                    onClick={() => handleLayananSelect(l)}
                    className={cn(
                      "w-full flex items-center gap-4 px-5 py-4 text-left transition-all duration-150 hover:bg-[var(--muted)]/60 group",
                      idx !== 0 && "border-t border-[var(--border)]"
                    )}
                  >
                    {/* Ikon layanan */}
                    <div className={cn(
                      "h-10 w-10 rounded-xl flex items-center justify-center shrink-0 border transition-colors",
                      color.bg,
                      color.text,
                      "group-hover:scale-105"
                    )}>
                      <Icon className="h-5 w-5" />
                    </div>

                    {/* Info */}
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-[var(--foreground)] group-hover:text-[#024b8d] transition-colors truncate">
                        {l.namaLayanan}
                      </p>
                      <p className={cn("text-[11px] font-bold uppercase tracking-wider mt-0.5", color.text)}>
                        {l.namaUnitKerja}
                      </p>
                    </div>

                    {/* Chevron */}
                    <ChevronRight className="h-4 w-4 text-[var(--muted-foreground)] group-hover:text-[#024b8d] group-hover:translate-x-0.5 transition-all shrink-0" />
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ── STEP 2: FORMULIR ── */}
      {selectedLayanan && (
        <form onSubmit={handleSubmit} className="space-y-5 animate-fade-in">
          {/* Back link */}
          <button
            type="button"
            onClick={handleBack}
            className="flex items-center gap-1.5 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors -ml-1"
          >
            <ArrowLeft className="h-4 w-4" />
            Kembali Pilih Layanan
          </button>

          {/* Card Formulir */}
          <div className="border border-[var(--border)] rounded-2xl overflow-hidden bg-[var(--card)] shadow-sm">
            {/* Header layanan yang dipilih */}
            <div className="px-6 pt-6 pb-5 border-b border-[var(--border)]">
              {/* Badge unit */}
              {(() => {
                const color = getUnitColor(selectedLayanan.namaUnitKerja);
                return (
                  <span className={cn(
                    "inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-widest px-2.5 py-1 rounded-full border mb-3",
                    color.bg, color.text
                  )}>
                    <span className={cn("h-1.5 w-1.5 rounded-full", color.dot)} />
                    {selectedLayanan.namaUnitKerja}
                  </span>
                );
              })()}
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--foreground)]">
                {selectedLayanan.namaLayanan}
              </h2>
              <p className="text-sm text-[var(--muted-foreground)] mt-1.5">
                Lengkapi semua kolom bertanda <span className="text-[var(--destructive)] font-bold">*</span> sebelum mengirim permohonan.
              </p>
            </div>

            {/* Form fields */}
            <div className="px-6 py-6">
              <FormRenderer
                strukturFormulir={selectedLayanan.strukturFormulir}
                values={dataDinamis}
                onChange={(id, val) => setDataDinamis((prev) => ({ ...prev, [id]: val }))}
              />
            </div>
          </div>

          {/* Submit */}
          <Button
            type="submit"
            size="lg"
            disabled={loading}
            className="w-full text-base font-semibold !bg-[#024b8d] hover:!bg-[#013a6e] text-white shadow-md rounded-xl h-13 transition-all"
          >
            {loading ? (
              <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Memproses...</>
            ) : (
              <><Send className="h-5 w-5 mr-2" /> Kirim Permohonan</>
            )}
          </Button>
        </form>
      )}
    </div>
  );
}
