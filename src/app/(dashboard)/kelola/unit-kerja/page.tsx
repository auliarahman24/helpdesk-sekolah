"use client";

import { useState, useEffect, useCallback } from "react";
import { Plus, Trash2, Loader2, Pencil, Search, Users, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";

interface UnitKerja { 
  id: string; 
  nama: string; 
  dibuat: string;
  _count?: {
    layanan: number;
    pengguna: number;
  };
}

export default function KelolaUnitKerjaPage() {
  const [data, setData] = useState<UnitKerja[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  
  const [dialogOpen, setDialogOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [nama, setNama] = useState("");
  const [formLoading, setFormLoading] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{ open: boolean; id: string; nama: string }>({ open: false, id: "", nama: "" });

  const fetchData = useCallback(async () => { 
    setLoading(true); 
    try { 
      const res = await fetch("/api/kelola/unit-kerja"); 
      setData(await res.json()); 
    } catch {
      toast.error("Gagal memuat data");
    } finally { 
      setLoading(false); 
    } 
  }, []);
  
  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => { setEditId(null); setNama(""); setDialogOpen(true); };
  const openEdit = (u: UnitKerja) => { setEditId(u.id); setNama(u.nama); setDialogOpen(true); };

  const handleSubmit = async () => {
    if (!nama.trim()) { toast.error("Nama wajib diisi"); return; }
    setFormLoading(true);
    try {
      const url = editId ? `/api/kelola/unit-kerja/${editId}` : "/api/kelola/unit-kerja";
      const method = editId ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify({ nama }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error || "Gagal menyimpan"); }
      toast.success(editId ? "Unit kerja diperbarui" : "Unit kerja ditambahkan");
      setDialogOpen(false); setNama(""); setEditId(null); fetchData();
    } catch (e: unknown) { toast.error(e instanceof Error ? e.message : "Terjadi kesalahan"); } finally { setFormLoading(false); }
  };

  const handleDelete = async (id: string) => {
    setFormLoading(true);
    try { 
      const res = await fetch(`/api/kelola/unit-kerja/${id}`, { method: "DELETE" }); 
      if (!res.ok) {
        const d = await res.json().catch(() => null);
        throw new Error(d?.error || "Gagal menghapus unit kerja");
      }
      toast.success("Unit kerja berhasil dinonaktifkan"); 
      setDeleteDialog({ open: false, id: "", nama: "" }); 
      fetchData(); 
    } catch (e: unknown) { 
      toast.error(e instanceof Error ? e.message : "Terjadi kesalahan"); 
      setDeleteDialog({ open: false, id: "", nama: "" });
    } finally { 
      setFormLoading(false); 
    }
  };

  // Client-side filtering
  const filteredData = data.filter(u => 
    u.nama.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6 animate-fade-in">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Kelola Unit Kerja</h1>
          <p className="text-sm text-[var(--muted-foreground)]">Tambah, edit, atau hapus unit kerja / departemen operasional.</p>
        </div>
        <Button onClick={openCreate} disabled={loading}>
          <Plus className="h-4 w-4 mr-2" />
          Tambah Unit Kerja
        </Button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--muted-foreground)]" />
        <Input 
          placeholder="Cari nama unit kerja..." 
          className="pl-9 bg-[var(--background)]" 
          value={searchQuery} 
          onChange={e => setSearchQuery(e.target.value)} 
        />
      </div>

      {loading ? <div className="flex justify-center py-16"><Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" /></div> : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 stagger-children">
          {filteredData.map(u => (
            <Card key={u.id} className="hover:shadow-md transition-shadow group">
              <CardContent className="p-5 flex flex-col h-full justify-between gap-4">
                <div className="flex items-start justify-between">
                  <p className="font-semibold text-[var(--foreground)] line-clamp-2 pr-2">{u.nama}</p>
                  <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-blue-500 hover:text-blue-700 hover:bg-blue-50" onClick={() => openEdit(u)}><Pencil className="h-4 w-4" /></Button>
                    <Button variant="ghost" size="icon" className="h-8 w-8 text-red-500 hover:text-red-700 hover:bg-red-50" onClick={() => setDeleteDialog({ open: true, id: u.id, nama: u.nama })}><Trash2 className="h-4 w-4" /></Button>
                  </div>
                </div>
                
                <div className="flex items-center gap-2 mt-auto">
                  <Badge variant="secondary" className="flex items-center gap-1.5 font-normal">
                    <Briefcase className="h-3 w-3 text-[var(--primary)]" />
                    <span>{u._count?.layanan || 0} Layanan</span>
                  </Badge>
                  <Badge variant="secondary" className="flex items-center gap-1.5 font-normal">
                    <Users className="h-3 w-3 text-emerald-500" />
                    <span>{u._count?.pengguna || 0} Operator</span>
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
          {filteredData.length === 0 && (
            <div className="col-span-full p-12 text-center border border-dashed rounded-xl border-[var(--border)]">
              <p className="text-[var(--muted-foreground)]">Belum ada unit kerja atau tidak ada yang cocok dengan pencarian.</p>
            </div>
          )}
        </div>
      )}
      
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent aria-describedby={undefined}>
          <DialogHeader><DialogTitle>{editId ? "Edit Unit Kerja" : "Tambah Unit Kerja Baru"}</DialogTitle></DialogHeader>
          <div className="space-y-2">
            <label className="text-sm font-medium">Nama Unit Kerja</label>
            <Input value={nama} onChange={e => setNama(e.target.value)} placeholder="Contoh: Bagian Akademik & Kemahasiswaan" />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Batal</Button>
            <Button onClick={handleSubmit} disabled={formLoading}>{formLoading && <Loader2 className="h-4 w-4 animate-spin mr-2" />}{editId ? "Simpan Perubahan" : "Simpan Unit Kerja"}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      
      <DialogKonfirmasi 
        open={deleteDialog.open} 
        onOpenChange={o => setDeleteDialog(d => ({...d, open: o}))} 
        judul="Nonaktifkan Unit Kerja" 
        deskripsi={`Apakah Anda yakin ingin menonaktifkan "${deleteDialog.nama}"? Aksi ini akan dibatalkan otomatis oleh sistem jika unit ini masih menangani tiket aktif atau memiliki operator aktif.`} 
        variant="destructive" 
        labelKonfirmasi="Nonaktifkan" 
        onKonfirmasi={() => handleDelete(deleteDialog.id)} 
        loading={formLoading} 
      />
    </div>
  );
}
