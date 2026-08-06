"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { Plus, Search, Loader2, Trash2, Pencil, Upload, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { LABEL_PERAN } from "@/lib/utils";
import { toast } from "sonner";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

interface PenggunaItem { id: string; nomorInduk: string; namaLengkap: string; peran: string; unitKerja?: { nama: string } | null; unitKerjaId?: string | null; dibuat: string; }

const emptyForm = { nomorInduk: "", namaLengkap: "", kataSandi: "", peran: "pengguna", unitKerjaId: "" };

export default function KelolaPenggunaPage() {
  const [pengguna, setPengguna] = useState<PenggunaItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [unitKerjaList, setUnitKerjaList] = useState<{ id: string; nama: string }[]>([]);

  // Server-side Pagination & Filtering State
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(1);
  const [totalData, setTotalData] = useState(0);
  
  const [search, setSearch] = useState("");
  const [filterPeran, setFilterPeran] = useState("semua");
  const [filterUnit, setFilterUnit] = useState("semua");

  const isFiltered = search !== "" || filterPeran !== "semua" || filterUnit !== "semua";
  const handleReset = () => {
    setSearch("");
    setFilterPeran("semua");
    setFilterUnit("semua");
    setPage(1);
  };

  // Modals & Forms
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; nama: string }>({ open: false, id: "", nama: "" });
  const [formLoading, setFormLoading] = useState(false);
  const [form, setForm] = useState(emptyForm);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const fetchUnitKerja = useCallback(async () => {
    try {
      const res = await fetch("/api/kelola/unit-kerja");
      setUnitKerjaList(await res.json());
    } catch {
      toast.error("Gagal memuat data Unit Kerja");
    }
  }, []);

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      const query = new URLSearchParams({
        page: page.toString(),
        limit: limit.toString(),
        search,
        peran: filterPeran === "semua" ? "" : filterPeran,
        unitKerjaId: filterUnit === "semua" ? "" : filterUnit
      });

      const res = await fetch(`/api/kelola/pengguna?${query}`);
      const result = await res.json();
      
      if (res.ok) {
        setPengguna(result.data || []);
        setTotalPages(result.pagination?.totalPages || 1);
        setTotalData(result.pagination?.total || 0);
      } else {
        throw new Error(result.error);
      }
    } catch { 
      toast.error("Gagal memuat data pengguna"); 
    } finally { 
      setLoading(false); 
    }
  }, [page, limit, search, filterPeran, filterUnit]);

  useEffect(() => { fetchUnitKerja(); }, [fetchUnitKerja]);

  // Debounce search
  useEffect(() => {
    const handler = setTimeout(() => { setPage(1); fetchData(); }, 500);
    return () => clearTimeout(handler);
  }, [search, filterPeran, filterUnit, fetchData]);

  const openCreate = () => { setEditId(null); setForm(emptyForm); setDialogOpen(true); };
  const openEdit = (p: PenggunaItem) => {
    setEditId(p.id);
    setForm({ nomorInduk: p.nomorInduk, namaLengkap: p.namaLengkap, kataSandi: "", peran: p.peran, unitKerjaId: p.unitKerjaId || "" });
    setDialogOpen(true);
  };

  const handleSubmit = async () => {
    if (!editId && (!form.nomorInduk || !form.namaLengkap || !form.kataSandi)) { toast.error("Semua field wajib diisi"); return; }
    if (editId && !form.namaLengkap) { toast.error("Nama lengkap wajib diisi"); return; }
    setFormLoading(true);
    try {
      const url = editId ? `/api/kelola/pengguna/${editId}` : "/api/kelola/pengguna";
      const method = editId ? "PATCH" : "POST";
      const payload = editId
        ? { namaLengkap: form.namaLengkap, peran: form.peran, unitKerjaId: form.unitKerjaId, ...(form.kataSandi ? { kataSandi: form.kataSandi } : {}) }
        : form;
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      if (!res.ok) { const data = await res.json(); throw new Error(data.error); }
      toast.success(editId ? "Pengguna berhasil diperbarui" : "Pengguna berhasil ditambahkan");
      setDialogOpen(false); setForm(emptyForm); setEditId(null); fetchData();
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Gagal"); } finally { setFormLoading(false); }
  };

  const handleDelete = async (id: string) => {
    setFormLoading(true);
    try {
      const res = await fetch(`/api/kelola/pengguna/${id}`, { method: "DELETE" });
      if (!res.ok) {
        const errorData = await res.json().catch(() => null);
        throw new Error(errorData?.error || "Gagal menonaktifkan akun.");
      }
      toast.success("Akun berhasil dinonaktifkan"); 
      setDeleteDialog({ open: false, id: "", nama: "" }); 
      fetchData();
    } catch (err: unknown) { 
      toast.error(err instanceof Error ? err.message : "Gagal menonaktifkan pengguna"); 
      setDeleteDialog({ open: false, id: "", nama: "" });
    } finally { 
      setFormLoading(false); 
    }
  };

  // CSV Import
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setLoading(true);
    const reader = new FileReader();
    reader.onload = async (event) => {
      try {
        const text = event.target?.result as string;
        const lines = text.split(/\r?\n/).filter(line => line.trim() !== "");
        
        // Asumsikan baris pertama adalah header, tapi kita periksa formatnya.
        // Jika formatnya murni 2 kolom (NIM, Nama), ambil mulai baris 1 (index 0 jika tanpa header, 1 jika ada header).
        // Kita parsing semua baris, jika isinya 2 kolom, proses.
        const parsedData = lines.map(line => {
          // split by comma, allowing quotes is complex, so we do a simple split
          const cols = line.split(",").map(c => c.trim().replace(/^"|"$/g, ""));
          return { nomorInduk: cols[0], namaLengkap: cols[1] };
        }).filter(row => row.nomorInduk && row.nomorInduk.toLowerCase() !== "nomor induk"); // skip header
        
        if (parsedData.length === 0) {
          throw new Error("File CSV tidak valid atau kosong. Format: Nomor Induk, Nama Lengkap");
        }

        const res = await fetch("/api/kelola/pengguna/import", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ data: parsedData })
        });
        const result = await res.json();
        
        if (!res.ok) throw new Error(result.error);
        toast.success(`Berhasil mengimpor ${result.count} pengguna`);
        setPage(1);
        fetchData();
      } catch (err: any) {
        toast.error(err.message || "Gagal memproses CSV");
      } finally {
        setLoading(false);
        if (fileInputRef.current) fileInputRef.current.value = "";
      }
    };
    reader.readAsText(file);
  };

  const peranColor: Record<string, string> = { administrator: "destructive", operator: "info", pengguna: "secondary" };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header & Actions */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Kelola Pengguna</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Tambah, edit, import massal, atau nonaktifkan pengguna.</p>
        </div>
        <div className="flex items-center gap-2">
          <input type="file" accept=".csv" className="hidden" ref={fileInputRef} onChange={handleFileUpload} />
          <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={loading}>
            <Upload className="h-4 w-4 mr-2" />
            Import CSV
          </Button>
          <Button onClick={openCreate} disabled={loading}>
            <Plus className="h-4 w-4 mr-2" />
            Tambah Pengguna
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="w-full bg-white dark:bg-slate-900 border border-slate-100/80 dark:border-slate-800/80 rounded-2xl p-5 shadow-sm flex flex-col md:flex-row md:items-center gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 h-4.5 w-4.5 pointer-events-none" />
          <Input 
            placeholder="Cari nama atau nomor induk..." 
            className="pl-11 h-12 bg-slate-50 dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-brand-500 font-semibold text-sm" 
            value={search} 
            onChange={e => setSearch(e.target.value)} 
          />
        </div>
        <Select value={filterPeran} onValueChange={setFilterPeran}>
          <SelectTrigger className={`w-full md:w-56 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
            filterPeran !== "semua" ? "border-brand-500 text-brand-600 dark:text-brand-400 font-bold" : ""
          }`}>
            <SelectValue placeholder="Semua Peran" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="semua">Semua Peran</SelectItem>
            <SelectItem value="pengguna">Siswa</SelectItem>
            <SelectItem value="operator">Operator Layanan</SelectItem>
            <SelectItem value="administrator">Administrator Sistem</SelectItem>
          </SelectContent>
        </Select>
        <Select value={filterUnit} onValueChange={setFilterUnit} disabled={filterPeran === "pengguna" || filterPeran === "administrator"}>
          <SelectTrigger className={`w-full md:w-64 h-12 bg-slate-50 dark:bg-slate-950/40 border border-slate-200 dark:border-slate-800 rounded-xl focus:ring-2 focus:ring-brand-500/20 focus:border-brand-500 font-bold text-sm text-slate-700 dark:text-slate-350 cursor-pointer ${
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
        {isFiltered && (
          <button
            onClick={handleReset}
            className="w-full md:w-auto h-12 px-5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold rounded-xl transition-all flex items-center justify-center gap-2 cursor-pointer text-sm shadow-sm shrink-0"
          >
            <RotateCcw className="h-4 w-4" /> Reset
          </button>
        )}
      </div>

      {/* Data Table */}
      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" /></div> : (
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800/80 rounded-2xl shadow-sm overflow-hidden flex flex-col relative">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Nomor Induk</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Nama Lengkap</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Peran</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-left">Unit Kerja</th>
                  <th className="py-4 px-6 text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider text-right pr-8">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800/60">
                {pengguna.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 dark:text-slate-500 font-medium">Tidak ada data pengguna ditemukan.</td>
                  </tr>
                ) : (
                  pengguna.map(p => (
                    <tr key={p.id} className="hover:bg-slate-50/40 dark:hover:bg-slate-950/10 transition-colors">
                      <td className="px-6 py-4.5 font-mono font-medium">{p.nomorInduk}</td>
                      <td className="px-6 py-4.5 font-semibold text-slate-800 dark:text-slate-200">{p.namaLengkap}</td>
                      <td className="px-6 py-4.5"><Badge variant={peranColor[p.peran] as any}>{LABEL_PERAN[p.peran]}</Badge></td>
                      <td className="px-6 py-4.5 text-slate-500 dark:text-slate-400 font-semibold text-xs">{p.unitKerja?.nama || "—"}</td>
                      <td className="px-6 py-4.5 text-right pr-8">
                        <div className="flex justify-end gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-700 hover:bg-blue-50 dark:hover:bg-blue-950/50" onClick={() => openEdit(p)}><Pencil className="h-4 w-4" /></Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50 dark:hover:bg-red-950/50" onClick={() => setDeleteDialog({ open: true, id: p.id, nama: p.namaLengkap })}><Trash2 className="h-4 w-4" /></Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {pengguna.length > 0 && (
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between px-6 py-3.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/30 dark:bg-slate-950/10 gap-4">
              <div className="text-xs font-semibold text-slate-400 dark:text-slate-500">
                Menampilkan <span className="font-bold text-slate-700 dark:text-slate-200">{(page - 1) * limit + 1}</span> - <span className="font-bold text-slate-700 dark:text-slate-200">{Math.min(page * limit, totalData)}</span> dari <span className="font-bold text-slate-700 dark:text-slate-200">{totalData}</span> pengguna
              </div>
              <div className="flex items-center gap-1">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.max(1, p - 1))} 
                  disabled={page === 1} 
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <div className="flex items-center gap-1 px-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-200">Halaman {page}</span>
                  <span className="text-xs text-slate-400 dark:text-slate-500">dari {totalPages}</span>
                </div>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={() => setPage(p => Math.min(totalPages, p + 1))} 
                  disabled={page === totalPages} 
                  className="h-8 w-8 p-0 border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Create/Edit dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{editId ? "Edit Pengguna" : "Tambah Pengguna Baru"}</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Nomor Induk</label>
              <Input 
                value={form.nomorInduk} 
                onChange={e => setForm(f => ({...f, nomorInduk: e.target.value}))} 
                disabled={!!editId} 
                className={!!editId ? "bg-[var(--muted)] text-[var(--muted-foreground)] cursor-not-allowed" : ""}
                placeholder="NIM / NIP"
              />
              {!!editId && <p className="text-[10px] text-[var(--muted-foreground)]">* Nomor Induk adalah identitas statis. Jika salah ketik, mohon nonaktifkan akun ini dan buat yang baru.</p>}
            </div>
            <div className="space-y-2"><label className="text-sm font-medium">Nama Lengkap</label><Input value={form.namaLengkap} onChange={e => setForm(f => ({...f, namaLengkap: e.target.value}))} placeholder="Nama Lengkap" /></div>
            <div className="space-y-2">
              <label className="text-sm font-medium">{editId ? "Kata Sandi Baru (Opsional)" : "Kata Sandi"}</label>
              <Input type="password" value={form.kataSandi} onChange={e => setForm(f => ({...f, kataSandi: e.target.value}))} placeholder={editId ? "Kosongkan jika tidak diubah" : "Kata Sandi Akses"} />
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Peran Akses</label>
              <select className="flex h-10 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm" value={form.peran} onChange={e => setForm(f => ({...f, peran: e.target.value}))}>
                <option value="pengguna">Pengguna (Mahasiswa)</option>
                <option value="operator">Operator Layanan</option>
                <option value="administrator">Administrator Sistem</option>
              </select>
            </div>
            {form.peran === "operator" && (
              <div className="space-y-2">
                <label className="text-sm font-medium">Unit Kerja Penempatan</label>
                <select className="flex h-10 w-full rounded-lg border border-[var(--input)] bg-[var(--background)] px-3 py-2 text-sm" value={form.unitKerjaId} onChange={e => setForm(f => ({...f, unitKerjaId: e.target.value}))}>
                  <option value="">-- Pilih Unit Kerja --</option>
                  {unitKerjaList.map(u => <option key={u.id} value={u.id}>{u.nama}</option>)}
                </select>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={formLoading}>{formLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{editId ? "Simpan Perubahan" : "Simpan Pengguna"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DialogKonfirmasi 
        open={deleteDialog.open} 
        onOpenChange={o => setDeleteDialog(d => ({...d, open: o}))} 
        judul="Nonaktifkan Akun Pengguna" 
        deskripsi={`Apakah Anda yakin ingin menonaktifkan akses untuk ${deleteDialog.nama}? Riwayat tiket pengguna tidak akan dihapus dari sistem.`} 
        variant="destructive" 
        labelKonfirmasi="Nonaktifkan" 
        onKonfirmasi={() => handleDelete(deleteDialog.id)} 
        loading={formLoading} 
      />
    </div>
  );
}
