"use client";

import { useState, useEffect, useCallback, useMemo } from "react";
import { Plus, Loader2, Trash2, Pencil, Power, ChevronDown, Archive, Search, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { FormBuilder, FormFieldDef } from "@/components/shared/FormBuilder";
import { BadgePrioritas } from "@/components/tiket/BadgePrioritas";
import { toast } from "sonner";

interface LayananItem { 
  id: string; 
  namaLayanan: string; 
  unitKerja: { nama: string }; 
  unitKerjaId: string; 
  aktif: boolean; 
  aksesTamu: boolean; 
  wajibLampiranOutput: boolean;
  prioritas: string;
  strukturFormulir: FormFieldDef[];
}

export default function KelolaLayananPage() {
  const [data, setData] = useState<LayananItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [filterUnit, setFilterUnit] = useState("semua");
  const [filterStatus, setFilterStatus] = useState("semua");
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const [dialogOpen, setDialogOpen] = useState(false);
  const [step, setStep] = useState(1);
  const [editId, setEditId] = useState<string | null>(null);
  const [formLoading, setFormLoading] = useState(false);
  const [unitKerjaList, setUnitKerjaList] = useState<{ id: string; nama: string }[]>([]);
  const [form, setForm] = useState({ 
    namaLayanan: "", 
    unitKerjaId: "", 
    aksesTamu: false,
    wajibLampiranOutput: false,
    prioritas: "SEDANG",
    strukturFormulir: [] as FormFieldDef[]
  });
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; nama: string }>({ open: false, id: "", nama: "" });

  const isFiltered = searchQuery !== "" || filterUnit !== "semua" || filterStatus !== "semua";
  const handleReset = () => {
    setSearchQuery("");
    setFilterUnit("semua");
    setFilterStatus("semua");
    setCurrentPage(1);
  };

  const filteredData = useMemo(() => {
    return data.filter(l => {
      const matchSearch = l.namaLayanan.toLowerCase().includes(searchQuery.toLowerCase());
      const matchUnit = filterUnit === "semua" || l.unitKerjaId === filterUnit;
      const matchStatus = filterStatus === "semua" || (filterStatus === "aktif" && l.aktif) || (filterStatus === "nonaktif" && !l.aktif);
      return matchSearch && matchUnit && matchStatus;
    });
  }, [data, searchQuery, filterUnit, filterStatus]);

  // Reset pagination to page 1 whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterUnit, filterStatus]);

  const totalPages = Math.ceil(filteredData.length / ITEMS_PER_PAGE);
  const paginatedData = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return filteredData.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredData, currentPage]);

  const fetchData = useCallback(async () => { 
    setLoading(true); 
    try { 
      const [lRes, uRes] = await Promise.all([fetch("/api/kelola/layanan"), fetch("/api/kelola/unit-kerja")]); 
      setData(await lRes.json()); 
      setUnitKerjaList(await uRes.json()); 
    } catch {} finally { setLoading(false); } 
  }, []);
  
  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { 
    setEditId(null); 
    setForm({ 
      namaLayanan: "", 
      unitKerjaId: "", 
      aksesTamu: false,
      wajibLampiranOutput: false,
      prioritas: "SEDANG",
      strukturFormulir: [{ id: "deskripsi_awal", label: "Jelaskan permasalahan Anda", tipe: "textarea", wajib: true }] 
    }); 
    setStep(1);
    setDialogOpen(true); 
  };
  
  const openEdit = (l: LayananItem) => { 
    setEditId(l.id); 
    setForm({ 
      namaLayanan: l.namaLayanan, 
      unitKerjaId: l.unitKerjaId, 
      aksesTamu: l.aksesTamu,
      wajibLampiranOutput: l.wajibLampiranOutput || false,
      prioritas: l.prioritas || "SEDANG",
      strukturFormulir: l.strukturFormulir || []
    }); 
    setStep(1);
    setDialogOpen(true); 
  };

  const handleSubmit = async () => {
    if (!form.namaLayanan || !form.unitKerjaId) { toast.error("Semua field wajib diisi"); return; }
    if (form.strukturFormulir.length === 0) { toast.error("Minimal harus ada 1 pertanyaan pada formulir"); return; }
    
    setFormLoading(true);
    try {
      const url = editId ? `/api/kelola/layanan/${editId}` : "/api/kelola/layanan";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      toast.success(editId ? "Layanan diperbarui" : "Layanan ditambahkan");
      setDialogOpen(false); 
      setEditId(null); 
      fetchData();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Gagal menyimpan"); } finally { setFormLoading(false); }
  };

  const handleToggleAktif = async (l: LayananItem) => {
    try {
      const res = await fetch(`/api/kelola/layanan/${l.id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ aktif: !l.aktif }) });
      if (!res.ok) throw new Error();
      toast.success(l.aktif ? "Layanan dinonaktifkan" : "Layanan diaktifkan"); fetchData();
    } catch { toast.error("Gagal mengubah status"); }
  };

  const handleDelete = async (id: string) => {
    setFormLoading(true);
    try { await fetch(`/api/kelola/layanan/${id}`, { method: "DELETE" }); toast.success("Layanan dihapus"); setDeleteDialog({ open: false, id: "", nama: "" }); fetchData(); } catch { toast.error("Gagal menghapus"); } finally { setFormLoading(false); }
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Kelola Layanan</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Tambah, edit, atau hapus layanan yang tersedia beserta struktur formulirnya.</p>
        </div>
        <Button onClick={openCreate} disabled={loading}><Plus className="h-4 w-4 mr-1" />Tambah Layanan</Button>
      </div>

      <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
          <Input 
            placeholder="Cari nama layanan..." 
            className="pl-11 h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-brand-500 font-semibold text-sm" 
            value={searchQuery} 
            onChange={e => setSearchQuery(e.target.value)} 
          />
        </div>
        <Select value={filterUnit} onValueChange={setFilterUnit}>
          <SelectTrigger className={`w-full md:w-56 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
            filterUnit !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
          }`}>
            <SelectValue placeholder="Semua Unit Kerja" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Unit Kerja</SelectItem>
            {unitKerjaList.map(u => (
              <SelectItem key={u.id} value={u.id}>{u.nama}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={filterStatus} onValueChange={setFilterStatus}>
          <SelectTrigger className={`w-full md:w-48 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
            filterStatus !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
          }`}>
            <SelectValue placeholder="Semua Status" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Status</SelectItem>
            <SelectItem value="aktif">Aktif</SelectItem>
            <SelectItem value="nonaktif">Nonaktif</SelectItem>
          </SelectContent>
        </Select>
        {isFiltered && (
          <button
            onClick={handleReset}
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
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Nama Layanan</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Unit Kerja</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center">Lampiran Operator</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center">Status</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center">Prioritas</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center">Formulir</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {paginatedData.map(l => (
                  <tr key={l.id} className={`hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors ${!l.aktif ? 'opacity-70' : ''}`}>
                    <td className="px-6 py-4.5">
                      <div className="font-semibold text-slate-800 dark:text-slate-200">{l.namaLayanan}</div>
                    </td>
                    <td className="px-6 py-4.5 text-slate-500 dark:text-slate-400 font-semibold text-xs">{l.unitKerja.nama}</td>
                    <td className="px-6 py-4.5 text-center">
                      {l.wajibLampiranOutput ? (
                        <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200 dark:bg-red-950/30 dark:text-red-400 dark:border-red-800/40 font-semibold">Wajib</Badge>
                      ) : (
                        <Badge variant="outline" className="bg-slate-50 text-slate-600 border-slate-200 dark:bg-slate-800/40 dark:text-slate-400 dark:border-slate-700 font-medium">Opsional</Badge>
                      )}
                    </td>
                    <td className="px-6 py-4.5 text-center">
                      {l.aktif ? <Badge variant="success">Aktif</Badge> : <Badge variant="secondary">Nonaktif</Badge>}
                    </td>
                    <td className="px-6 py-4.5 text-center">
                      <BadgePrioritas prioritas={(l.prioritas as any) || 'SEDANG'} />
                    </td>
                    <td className="px-6 py-4.5 text-center text-xs text-slate-450 dark:text-slate-500 font-bold">
                      {l.strukturFormulir?.length || 0} Pertanyaan
                    </td>
                    <td className="px-6 py-4.5 text-center">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="sm" className={`h-8 px-2 ${l.aktif ? "text-amber-500 hover:text-amber-700 hover:bg-amber-50 dark:hover:bg-amber-950/50" : "text-emerald-500 hover:text-emerald-700 hover:bg-emerald-50 dark:hover:bg-emerald-950/50"}`} onClick={() => handleToggleAktif(l)} title={l.aktif ? "Nonaktifkan" : "Aktifkan"}>
                          <Power className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/50" onClick={() => openEdit(l)} title="Edit Layanan">
                          <Pencil className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-slate-400 hover:text-slate-600 hover:bg-slate-50 dark:hover:bg-slate-900" onClick={() => setDeleteDialog({ open: true, id: l.id, nama: l.namaLayanan })} title="Arsipkan Layanan">
                          <Archive className="h-4 w-4" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {filteredData.length === 0 && <div className="p-12 text-center text-slate-400 dark:text-slate-500 font-medium">Belum ada layanan yang ditambahkan atau cocok dengan pencarian.</div>}
          
          {totalPages > 1 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
              <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Menampilkan <span className="font-bold text-slate-700 dark:text-slate-200">{(currentPage - 1) * ITEMS_PER_PAGE + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-200">{Math.min(currentPage * ITEMS_PER_PAGE, filteredData.length)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-200">{filteredData.length}</span> layanan
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="outline" 
                  size="sm" 
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800" 
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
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
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800" 
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[90vh] flex flex-col p-0 overflow-hidden">
          <DialogHeader className="px-6 py-4 border-b border-[var(--border)] shrink-0 bg-[var(--card)]">
            <DialogTitle className="text-xl">{editId ? "Edit Layanan & Formulir" : "Tambah Layanan Baru"}</DialogTitle>
          </DialogHeader>

          {/* Wizard Stepper Header */}
          <div className="flex items-center justify-center border-b border-[var(--border)] bg-slate-50/50 dark:bg-slate-950/20 py-3.5 px-6 shrink-0 gap-6 select-none">
            <div className="flex items-center gap-2 text-xs font-bold transition-all">
              <span className={`h-6 w-6 flex items-center justify-center rounded-full text-[11px] font-black ${step === 1 ? "bg-brand-600 text-white" : "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400"}`}>
                {step === 1 ? "1" : "✓"}
              </span>
              <span className={step === 1 ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"}>Informasi Layanan</span>
            </div>
            <div className="h-px w-10 bg-slate-200 dark:bg-slate-800" />
            <div className="flex items-center gap-2 text-xs font-bold transition-all">
              <span className={`h-6 w-6 flex items-center justify-center rounded-full text-[11px] font-black ${step === 2 ? "bg-brand-600 text-white" : "bg-slate-100 text-slate-400 dark:bg-slate-850 dark:text-slate-650"}`}>
                2
              </span>
              <span className={step === 2 ? "text-slate-800 dark:text-slate-200" : "text-slate-400 dark:text-slate-500"}>Desain Form Pengajuan</span>
            </div>
          </div>
          
          <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar bg-[var(--background)]">
            {step === 1 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 bg-[var(--card)] rounded-2xl border border-[var(--border)] animate-fade-in shadow-sm">
                <div className="space-y-2 col-span-full">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Nama Layanan</label>
                  <Input value={form.namaLayanan} onChange={e => setForm(f => ({...f, namaLayanan: e.target.value}))} placeholder="Contoh: Pembuatan Email Institusi" className="rounded-xl h-11" />
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Unit Kerja Penanggung Jawab</label>
                  <Select value={form.unitKerjaId} onValueChange={(v) => setForm(f => ({...f, unitKerjaId: v}))}>
                    <SelectTrigger className="w-full h-11 rounded-xl bg-white dark:bg-slate-900">
                      <SelectValue placeholder="-- Pilih Unit Kerja --" />
                    </SelectTrigger>
                    <SelectContent>
                      {unitKerjaList.map(u => (
                        <SelectItem key={u.id} value={u.id}>{u.nama}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <label className="text-sm font-semibold text-slate-700 dark:text-slate-300">Prioritas Bawaan Tiket</label>
                  <Select value={form.prioritas} onValueChange={(v) => setForm(f => ({...f, prioritas: v}))}>
                    <SelectTrigger className="w-full h-11 rounded-xl bg-white dark:bg-slate-900">
                      <SelectValue placeholder="Pilih Prioritas" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="RENDAH">Rendah</SelectItem>
                      <SelectItem value="SEDANG">Sedang</SelectItem>
                      <SelectItem value="TINGGI">Tinggi</SelectItem>
                      <SelectItem value="KRITIS">Kritis</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                {/* Radio Options: Lampiran Hasil Penanganan Operator */}
                <div className="col-span-full mt-2">
                  <div className="flex flex-col gap-3 p-4 border border-[var(--border)] rounded-2xl bg-slate-50/70 dark:bg-slate-950/40 w-full shadow-sm">
                    <div>
                      <label className="text-sm font-bold text-slate-800 dark:text-slate-200">Lampiran Hasil Penanganan Operator</label>
                      <p className="text-xs text-[var(--muted-foreground)] mt-0.5">Ketentuan pengunggahan berkas/dokumen oleh operator saat menyelesaikan tiket.</p>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-1">
                      <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${!form.wajibLampiranOutput ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 text-brand-900 dark:text-brand-300 font-semibold shadow-sm' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'}`}>
                        <input
                          type="radio"
                          name="wajibLampiranOutput"
                          checked={!form.wajibLampiranOutput}
                          onChange={() => setForm(f => ({ ...f, wajibLampiranOutput: false }))}
                          className="mt-0.5 h-4 w-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        />
                        <div className="text-xs">
                          <span className="font-bold block text-sm">Opsional</span>
                          <span className="text-[11px] text-[var(--muted-foreground)] leading-tight mt-0.5 block">Operator boleh mengunggah file jika ada (misal: foto bukti perbaikan).</span>
                        </div>
                      </label>

                      <label className={`flex items-start gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${form.wajibLampiranOutput ? 'border-brand-500 bg-brand-50/50 dark:bg-brand-950/20 text-brand-900 dark:text-brand-300 font-semibold shadow-sm' : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300'}`}>
                        <input
                          type="radio"
                          name="wajibLampiranOutput"
                          checked={form.wajibLampiranOutput}
                          onChange={() => setForm(f => ({ ...f, wajibLampiranOutput: true }))}
                          className="mt-0.5 h-4 w-4 text-brand-600 focus:ring-brand-500 cursor-pointer"
                        />
                        <div className="text-xs">
                          <span className="font-bold block text-sm">Wajib</span>
                          <span className="text-[11px] text-[var(--muted-foreground)] leading-tight mt-0.5 block">Operator WAJIB mengunggah file sebelum tiket diselesaikan (misal: Surat Keterangan).</span>
                        </div>
                      </label>
                    </div>
                  </div>
                </div>

              </div>
            ) : (
              <div className="space-y-4 animate-fade-in">
                <FormBuilder
                  fields={form.strukturFormulir}
                  onChange={(newFields) => setForm(f => ({ ...f, strukturFormulir: newFields }))}
                />
              </div>
            )}
          </div>

          <DialogFooter className="px-6 py-4 border-t border-[var(--border)] shrink-0 bg-[var(--card)] flex flex-row items-center justify-between sm:justify-between">
            {step === 2 ? (
              <Button variant="outline" onClick={() => setStep(1)} disabled={formLoading}>Kembali ke Info Layanan</Button>
            ) : (
              <Button variant="ghost" onClick={() => setDialogOpen(false)} disabled={formLoading}>Batal</Button>
            )}

            {step === 1 ? (
              <Button onClick={() => {
                if (!form.namaLayanan || !form.unitKerjaId) { toast.error("Mohon lengkapi Nama Layanan dan Unit Kerja"); return; }
                setStep(2);
              }}>
                Lanjut ke Desain Form
              </Button>
            ) : (
              <Button onClick={handleSubmit} disabled={formLoading}>
                {formLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                {editId ? "Simpan Perubahan" : "Buat Layanan"}
              </Button>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DialogKonfirmasi
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog(prev => ({ ...prev, open }))}
        judul="Arsipkan Layanan"
        deskripsi={`Apakah Anda yakin ingin mengarsipkan layanan "${deleteDialog.nama}"? Layanan ini tidak akan muncul lagi di formulir pengaduan baru.`}
        labelKonfirmasi="Ya, Arsipkan"
        variant="destructive"
        onKonfirmasi={() => handleDelete(deleteDialog.id)}
        loading={formLoading}
      />
    </div>
  );
}
