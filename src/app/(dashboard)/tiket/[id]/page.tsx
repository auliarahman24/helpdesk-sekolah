"use client";

import { useState, useEffect, useRef } from "react";
import { useParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowLeft, Loader2, User, Building2, Calendar, Hash, FileImage, FileText, Eye, Download, Ban, Timer, UserCheck, Upload, X, FileCheck2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogTrigger, DialogTitle } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { BadgePrioritas } from "@/components/tiket/BadgePrioritas";
import { TimelineStatus } from "@/components/tiket/TimelineStatus";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { transisiTersedia, LABEL_STATUS } from "@/lib/state-machine";
import { calculateSLADeadline, formatSisaSLA } from "@/lib/sla";
import { formatTanggalWaktu, getProxyUrl } from "@/lib/utils";
import { toast } from "sonner";
import Link from "next/link";
import type { StatusTiket, Prioritas } from "@/lib/enums";

interface LampiranOutputItem {
  url: string;
  namaFile: string;
  mimeType: string;
  ukuranBytes: number;
  diunggahOleh: string;
  diunggahPada: string;
}

interface TiketDetail {
  id: string; nomorTiket: string; namaLayanan: string; namaUnitKerja: string; status: StatusTiket; prioritas: Prioritas;
  penggunaNama: string; penggunaNomorInduk?: string; adalahTamu: boolean; namaTamu?: string; kontakTamu?: string;
  dibuat: string; diperbarui: string; diselesaikan?: string; ditutup?: string;
  dataDinamis: Record<string, string>; snapshotFormulir?: any[]; riwayatStatus: { status: StatusTiket; tanggal: string; catatan?: string; oleh?: string }[];
  penanggungjawab?: { namaLengkap: string; nomorInduk: string } | null;
  lampiranOutput?: LampiranOutputItem[];
  wajibLampiranOutput?: boolean;
}

export default function DetailTiketPage() {
  const { id } = useParams<{ id: string }>();
  const { data: session } = useSession();
  const [tiket, setTiket] = useState<TiketDetail | null>(null);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState(false);
  const [catatan, setCatatan] = useState("");
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; status: StatusTiket | null }>({ open: false, status: null });

  // ── State upload dokumen output (operator) ──────────
  const [outputFiles, setOutputFiles] = useState<LampiranOutputItem[]>([]);
  const [uploadingOutput, setUploadingOutput] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    fetch(`/api/tiket/${id}`).then(r => r.json()).then(data => { if (data.error) throw new Error(data.error); setTiket(data); }).catch(() => toast.error("Gagal memuat detail tiket")).finally(() => setLoading(false));
  }, [id]);

  const handleTransisi = async (statusBaru: StatusTiket) => {
    setActionLoading(true);
    try {
      const justifikasiMap: Record<string, string> = {
        DIBATALKAN: "alasanPembatalan",
        MENUNGGU_KONFIRMASI: "catatanPenyelesaian",
        KOMPLAIN: "alasanKomplain",
        TERTUNDA: "alasanTertunda",
        DITUTUP: "catatanPenyelesaian",
      };
      const fieldName = justifikasiMap[statusBaru];
      const payload: Record<string, unknown> = { statusBaru, catatan: catatan || undefined };
      if (fieldName && catatan) payload[fieldName] = catatan;
      // Sertakan dokumen output jika ada (saat MENUNGGU_KONFIRMASI)
      if (statusBaru === "MENUNGGU_KONFIRMASI" && outputFiles.length > 0) {
        payload.lampiranOutput = outputFiles;
      }

      const res = await fetch(`/api/tiket/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      toast.success(statusBaru === "MENUNGGU_KONFIRMASI" ? "Tiket berhasil diselesaikan (Menunggu Konfirmasi)" : `Status diubah ke ${LABEL_STATUS[statusBaru]}`);
      setCatatan("");
      setOutputFiles([]);
      setConfirmDialog({ open: false, status: null });
      const refreshRes = await fetch(`/api/tiket/${id}`);
      const refreshData = await refreshRes.json();
      setTiket(refreshData);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengubah status");
    } finally { setActionLoading(false); }
  };

  const handleUploadOutput = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setUploadingOutput(true);
    try {
      for (const file of Array.from(files)) {
        const fd = new FormData();
        fd.append("file", file);
        fd.append("konteks", "output");
        fd.append("tiketId", tiket!.id);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Gagal mengunggah file");
        setOutputFiles(prev => [...prev, {
          url: data.url,
          namaFile: data.namaFile || file.name,
          mimeType: data.mimeType || file.type,
          ukuranBytes: data.ukuranBytes || file.size,
          diunggahOleh: "",
          diunggahPada: new Date().toISOString(),
        }]);
      }
      toast.success("File berhasil diunggah");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Gagal mengunggah file");
    } finally {
      setUploadingOutput(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };



  if (loading) return <div className="flex items-center justify-center min-h-[50vh]"><Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" /></div>;

  if (!tiket) return (
    <div className="text-center py-16 space-y-4">
      <p className="text-[var(--muted-foreground)] font-medium">Tiket tidak ditemukan.</p>
      <Button asChild className="mt-4 font-semibold">
        <Link href={session?.user?.peran === "administrator" ? "/kelola/pemantauan" : "/tiket"}>
          Kembali ke Daftar Tiket
        </Link>
      </Button>
    </div>
  );

  const peran = session?.user?.peran || "pengguna";
  const aksiTersedia = transisiTersedia(tiket.status, peran);

  const warnaTombol: Record<string, string> = { DIPROSES: "bg-indigo-600 hover:bg-indigo-700 text-white", MENUNGGU_KONFIRMASI: "bg-emerald-600 hover:bg-emerald-700 text-white", DITUTUP: "bg-green-600 hover:bg-green-700 text-white", KOMPLAIN: "bg-red-600 hover:bg-red-700 text-white", TERTUNDA: "bg-orange-600 hover:bg-orange-700 text-white", MASUK: "bg-blue-600 hover:bg-blue-700 text-white", DIBATALKAN: "bg-gray-600 hover:bg-gray-700 text-white" };

  const isPengguna = peran === "pengguna";
  const hrefKembali = peran === "administrator" ? "/kelola/pemantauan" : "/tiket";

  return (
    <div className="flex flex-col h-auto lg:h-[calc(100vh-120px)] lg:overflow-hidden animate-fade-in -m-2 p-2">
      {/* Back button */}
      <div className="mb-4 shrink-0">
        <Button variant="ghost" className="pl-0 hover:bg-transparent text-[var(--muted-foreground)] hover:text-[var(--foreground)] text-sm sm:text-base" asChild>
          <Link href={hrefKembali} className="flex items-center gap-2 sm:gap-2.5">
            <ArrowLeft className="h-4 w-4 sm:h-5 sm:w-5" />
            <span className="font-semibold">Kembali</span>
          </Link>
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 flex-1 min-h-0">
        {/* Kolom Kiri: Detail Tiket */}
        <div className="lg:col-span-8 flex flex-col lg:h-full min-h-0">
          <Card className="flex flex-col lg:h-full overflow-hidden border-[var(--border)] shadow-sm">
            <div className="lg:overflow-y-auto flex-1 p-5 sm:p-8 space-y-8">
              {/* Header: Nomor Tiket */}
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-[var(--border)] pb-6">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold font-[family-name:var(--font-heading)]">{tiket.nomorTiket}</h1>
                  <p className="text-sm sm:text-base font-bold text-[var(--primary)] mt-2">{tiket.namaLayanan}</p>
                  <p className="text-sm text-[var(--muted-foreground)]">{tiket.namaUnitKerja}</p>
                  {!isPengguna && (
                    <div className="mt-1.5">
                      {tiket.penanggungjawab ? (
                        <p className="text-xs sm:text-sm font-semibold text-indigo-600 dark:text-indigo-400 flex items-center gap-1">
                          <span className="text-[var(--muted-foreground)] font-normal">Diproses oleh:</span> {tiket.penanggungjawab.namaLengkap} ({tiket.penanggungjawab.nomorInduk})
                        </p>
                      ) : (
                        <p className="text-xs sm:text-sm text-[var(--muted-foreground)] font-normal">
                          Diproses oleh: -
                        </p>
                      )}
                    </div>
                  )}
                </div>
                <div className="shrink-0 flex items-center gap-2">
                  <BadgeStatus status={tiket.status} />
                  {!isPengguna && <BadgePrioritas prioritas={tiket.prioritas} />}
                </div>
              </div>

              {/* Metadata */}
              <div className="grid grid-cols-2 gap-6 border-b border-[var(--border)] pb-6 sm:grid-cols-4">
                <div>
                  <p className="text-xs text-[var(--muted-foreground)] mb-1 uppercase tracking-wider font-semibold">Dibuat Pada</p>
                  <p className="text-sm sm:text-[15px] font-medium text-[var(--foreground)]">{formatTanggalWaktu(tiket.dibuat)}</p>
                </div>
                
                <div>
                  <p className="text-xs text-[var(--muted-foreground)] mb-1 uppercase tracking-wider font-semibold">Pelapor</p>
                  <div className="flex flex-col items-start gap-1">
                    <p className="text-sm sm:text-[15px] font-medium text-[var(--foreground)]">{tiket.penggunaNama}</p>
                  </div>
                </div>

                <div>
                  <p className="text-xs text-[var(--muted-foreground)] mb-1 uppercase tracking-wider font-semibold">
                    {tiket.adalahTamu ? "Kontak" : "NISN / Nomor Induk"}
                  </p>
                  <div className="flex flex-col items-start gap-1">
                    {tiket.adalahTamu ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm sm:text-[15px] font-medium text-[var(--foreground)]">{tiket.kontakTamu || "-"}</span>
                        <Badge variant="warning" className="text-[10px] px-1 py-0 h-4 self-start mt-0.5">Tamu Publik</Badge>
                      </div>
                    ) : (
                      <span className="text-sm sm:text-[15px] font-medium text-[var(--foreground)]">{tiket.penggunaNomorInduk || "-"}</span>
                    )}
                  </div>
                </div>
                
                {!isPengguna && tiket.status !== "MENUNGGU_KONFIRMASI" && tiket.status !== "DITUTUP" && tiket.status !== "DIBATALKAN" ? (
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)] mb-1 uppercase tracking-wider font-semibold">Target Penyelesaian</p>
                    {(() => {
                      const slaTertundaMenit = (tiket as any).totalSlaTertunda || 0;
                      const deadline = calculateSLADeadline(tiket.dibuat, tiket.prioritas, slaTertundaMenit);
                      const { text, isTerlambat, isWarning } = formatSisaSLA(deadline);
                      
                      return (
                        <div className="flex flex-col items-start gap-1">
                          <p className={`text-sm sm:text-[15px] font-bold flex items-center gap-1.5 ${isTerlambat ? 'text-red-600' : isWarning ? 'text-amber-600' : 'text-emerald-600'}`}>
                            <Timer className="w-4 h-4" /> {text}
                          </p>
                        </div>
                      );
                    })()}
                  </div>
                ) : (
                  <div>
                    <p className="text-xs text-[var(--muted-foreground)] mb-1 uppercase tracking-wider font-semibold">Diperbarui</p>
                    <p className="text-sm sm:text-[15px] font-medium text-[var(--foreground)]">{formatTanggalWaktu(tiket.diperbarui)}</p>
                  </div>
                )}
              </div>

              {/* Payload Formulir Grid */}
              <div className="space-y-5">
                <h3 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-widest">Detail Informasi Tiket</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-8 gap-x-8">
                  {(() => {
                    // Mendukung backward compatibility (format Object lama) dan Snapshot Architecture (format Array baru)
                    const isNewFormat = Array.isArray(tiket.dataDinamis);
                    const fieldsToRender = isNewFormat ? tiket.dataDinamis : (tiket.snapshotFormulir || []);
                    
                    return (fieldsToRender as any[]).map((field: any, idx: number) => {
                      const value = isNewFormat ? field.jawaban : tiket.dataDinamis?.[field.id];
                      const isFile = field.tipe === "file" || field.tipe === "image";
                      const label = field.label || "Informasi Tambahan";
                      
                      return (
                        <div key={field.id || idx} className="flex flex-col gap-1.5">
                          <span className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wider">{label}</span>
                        {isFile && value ? (
                          <div className="mt-2">
                            {/* Attachment Card Pattern */}
                            {(() => {
                              const isImage = (String(value).match(/\.(jpg|jpeg|png|webp|gif)$/i) || String(value).includes("unsplash.com")) && !String(value).match(/\.svg$/i);
                              return (
                                <div className="flex items-center justify-between p-3 border border-[var(--border)] rounded-xl bg-[var(--card)] hover:bg-[var(--muted)]/50 transition-colors shadow-sm w-full sm:max-w-md">
                                  <div className="flex items-center gap-3 overflow-hidden">
                                    <div className={`p-2 rounded-lg shrink-0 ${isImage ? 'bg-blue-100 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400' : 'bg-amber-100 text-amber-600 dark:bg-amber-900/30 dark:text-amber-400'}`}>
                                      {isImage ? <FileImage className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                                    </div>
                                    <div className="truncate">
                                      <p className="text-sm font-semibold text-[var(--foreground)] truncate max-w-[140px] sm:max-w-[200px]">{field.label}</p>
                                      <p className="text-[11px] font-medium text-[var(--muted-foreground)] uppercase tracking-wider">{isImage ? "Gambar Terlampir" : "Dokumen Terlampir"}</p>
                                    </div>
                                  </div>
                                  
                                  {isImage ? (
                                    <Dialog>
                                      <DialogTrigger asChild>
                                        <Button variant="secondary" size="sm" className="shrink-0 h-8 px-3">
                                          <Eye className="w-4 h-4 mr-1.5" /> Lihat
                                        </Button>
                                      </DialogTrigger>
                                      <DialogContent className="max-w-4xl p-1 bg-transparent border-none shadow-none flex justify-center" aria-describedby={undefined}>
                                        <DialogTitle className="sr-only">Pratinjau Lampiran</DialogTitle>
                                        <div className="relative group rounded-xl overflow-hidden shadow-2xl bg-black/50">
                                          <img src={getProxyUrl(String(value))} alt="Lampiran Penuh" className="max-w-full max-h-[85vh] object-contain rounded-xl" />
                                          <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                                            <a href={getProxyUrl(String(value))} download target="_blank" rel="noopener noreferrer" className="bg-black/60 hover:bg-black/80 text-white px-4 py-2 rounded-lg text-sm backdrop-blur-sm transition-colors shadow-lg flex items-center gap-2">
                                              <Download className="w-4 h-4" /> Unduh Penuh
                                            </a>
                                          </div>
                                        </div>
                                      </DialogContent>
                                    </Dialog>
                                  ) : (
                                    <Button variant="secondary" size="sm" className="shrink-0 h-8 px-3" asChild>
                                      <a href={getProxyUrl(String(value))} download target="_blank" rel="noopener noreferrer">
                                        <Download className="w-4 h-4 mr-1.5" /> Unduh
                                      </a>
                                    </Button>
                                  )}
                                </div>
                              );
                            })()}
                          </div>
                        ) : (() => {
                          // Handle both string and array values (checkbox fields store arrays)
                          let displayValue = value;
                          let isArray = false;
                          try {
                            const parsed = typeof value === 'string' ? JSON.parse(value) : value;
                            if (Array.isArray(parsed)) { displayValue = parsed; isArray = true; }
                          } catch { /* not JSON, treat as string */ }

                          if (isArray && Array.isArray(displayValue)) {
                            return (
                              <div className="flex flex-wrap gap-1.5">
                                {displayValue.map((item: string, i: number) => (
                                  <span key={i} className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-[var(--primary)]/10 text-[var(--primary)] border border-[var(--primary)]/20">
                                    {item}
                                  </span>
                                ))}
                              </div>
                            );
                          }

                          return (
                            <span className="text-sm sm:text-[15px] font-medium leading-relaxed whitespace-pre-wrap break-words overflow-wrap-anywhere text-[var(--foreground)]">
                              {displayValue ? String(displayValue) : <span className="italic font-normal text-[var(--muted-foreground)]/50">Tidak diisi</span>}
                            </span>
                          );
                        })()}
                      </div>
                    );
                  });
                })()}
                </div>
              </div>

              {/* Dokumen Hasil Layanan */}
              {tiket.lampiranOutput && tiket.lampiranOutput.length > 0 && (
                <div className="space-y-4 border-t border-[var(--border)] pt-6">
                  <h3 className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-widest flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-emerald-500" />
                    Dokumen Hasil Layanan
                  </h3>
                  <div className="space-y-2">
                    {tiket.lampiranOutput.map((item, idx) => {
                      const isImage = /\.(jpg|jpeg|png|webp)$/i.test(item.namaFile);
                      const ukuranKB = Math.round(item.ukuranBytes / 1024);
                      return (
                        <div key={idx} className="flex items-center justify-between p-3 border border-emerald-200 dark:border-emerald-900/50 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10 shadow-sm">
                          <div className="flex items-center gap-3 overflow-hidden">
                            <div className="p-2 rounded-lg shrink-0 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                              {isImage ? <FileImage className="w-5 h-5" /> : <FileText className="w-5 h-5" />}
                            </div>
                            <div className="truncate">
                              <p className="text-sm font-semibold text-[var(--foreground)] truncate max-w-[160px] sm:max-w-[240px]">{item.namaFile}</p>
                              <p className="text-[11px] text-[var(--muted-foreground)] font-medium">
                                {ukuranKB} KB • {item.diunggahOleh}
                              </p>
                            </div>
                          </div>
                          <Button variant="secondary" size="sm" className="shrink-0 h-8 px-3 border border-emerald-200 dark:border-emerald-900/50" asChild>
                            <a href={item.url} download target="_blank" rel="noreferrer">
                              <Download className="w-4 h-4 mr-1.5" /> Unduh
                            </a>
                          </Button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Kolom Kanan: Sidebar */}
        <div className="lg:col-span-4 flex flex-col lg:h-full gap-6 min-h-0">
          {/* Card Atas: Riwayat */}
          <Card className="flex flex-col flex-grow min-h-0 lg:overflow-hidden border-[var(--border)] shadow-sm">
            <CardHeader className="py-5 shrink-0 border-b border-[var(--border)]">
              <CardTitle className="text-sm font-bold uppercase tracking-wider text-[var(--muted-foreground)]">Riwayat Status</CardTitle>
            </CardHeader>
            <CardContent className="flex-1 lg:overflow-y-auto p-5">
              <TimelineStatus riwayat={tiket.riwayatStatus} lampiranOutput={tiket.lampiranOutput} />
            </CardContent>
          </Card>

          {/* Card Bawah: Aksi Resolusi (Pengguna) */}
          {isPengguna && tiket.status === "MENUNGGU_KONFIRMASI" && (
            <Card className="shrink-0 border-[var(--border)] shadow-md border-t-4 border-t-blue-500 bg-blue-50/30 dark:bg-blue-900/10">
              <CardHeader className="py-4 pb-2">
                <CardTitle className="text-sm font-bold text-blue-700 dark:text-blue-400">Tindakan Diperlukan</CardTitle>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  Tiket ini telah selesai dikerjakan. Mohon konfirmasi atau komplain jika masih ada kendala.
                </p>
              </CardHeader>
              <CardContent className="p-4 pt-2 space-y-4">
                <Textarea 
                  placeholder="Beri catatan tambahan... (wajib jika komplain)" 
                  value={catatan} 
                  onChange={e => setCatatan(e.target.value)} 
                  className="text-sm min-h-[80px] bg-white dark:bg-[var(--background)]" 
                />
                <div className="flex gap-3">
                  <Button 
                    variant="outline" 
                    className="w-full border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900 dark:hover:bg-red-950 dark:text-red-400 font-semibold" 
                    onClick={() => {
                      if(!catatan.trim()) { toast.error("Catatan wajib diisi untuk komplain."); return; }
                      setConfirmDialog({ open: true, status: "KOMPLAIN" });
                    }}
                    disabled={actionLoading}
                  >
                    Komplain
                  </Button>
                  <Button 
                    className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm" 
                    onClick={() => setConfirmDialog({ open: true, status: "DITUTUP" })}
                    disabled={actionLoading}
                  >
                    Konfirmasi
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Card Bawah: Aksi Pembatalan (Pengguna) */}
          {isPengguna && tiket.status === "MASUK" && (
            <Card className="shrink-0 border-[var(--border)] shadow-md border-t-4 border-t-red-500 bg-red-50/30 dark:bg-red-900/10">
              <CardHeader className="py-4 pb-2">
                <CardTitle className="text-sm font-bold flex items-center gap-2 text-red-700 dark:text-red-400">
                  <Ban className="w-4 h-4" /> Pembatalan Laporan
                </CardTitle>
                <p className="text-xs text-[var(--muted-foreground)] mt-1">
                  Laporan belum diproses oleh tim. Anda masih diizinkan untuk membatalkan tiket ini jika tidak diperlukan lagi.
                </p>
              </CardHeader>
              <CardContent className="p-4 pt-3">
                <Button 
                  variant="destructive" 
                  className="w-full font-semibold shadow-sm" 
                  onClick={() => setConfirmDialog({ open: true, status: "DIBATALKAN" })}
                  disabled={actionLoading}
                >
                  Batalkan Tiket Ini
                </Button>
              </CardContent>
            </Card>
          )}

          {peran === "operator" && aksiTersedia.length > 0 && (
            <Card className="shrink-0 border-[var(--border)] shadow-sm overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[var(--border)] bg-[var(--muted)]/40 flex items-center gap-2">
                <div className="h-2 w-2 rounded-full bg-indigo-500 animate-pulse" />
                <span className="text-xs font-bold uppercase tracking-widest text-[var(--foreground)]">Panel Tindakan</span>
              </div>
              <CardContent className="p-4 space-y-4">
                <div className="space-y-1.5">
                  <Textarea
                    placeholder="Catatan justifikasi..."
                    value={catatan}
                    onChange={e => setCatatan(e.target.value)}
                    className="text-sm min-h-[90px] bg-[var(--background)] resize-none focus-visible:ring-indigo-500/50"
                  />
                  <p className="text-[10px] text-[var(--muted-foreground)] leading-relaxed">
                    <span className="font-semibold text-amber-600">* Wajib diisi</span> saat mengubah status ke Tertunda, Dibatalkan, atau Selesai.
                  </p>
                </div>

                {/* Upload Dokumen Output — tampil saat aksi MENUNGGU_KONFIRMASI tersedia */}
                {aksiTersedia.includes("MENUNGGU_KONFIRMASI" as StatusTiket) && (
                  <div className="space-y-2 border-t border-[var(--border)] pt-3">
                    <p className="text-xs font-bold text-[var(--muted-foreground)] uppercase tracking-wider">Lampiran Berkas Layanan</p>
                    <p className="text-[10px] text-[var(--muted-foreground)]">Unggah file hasil kerja (surat, PDF, dll) untuk diunduh pelapor. Maks 5MB per file.</p>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      multiple
                      className="hidden"
                      onChange={handleUploadOutput}
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="w-full border-dashed border-indigo-300 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 font-semibold"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingOutput}
                    >
                      {uploadingOutput ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Upload className="h-4 w-4 mr-2" />}
                      {uploadingOutput ? "Mengunggah..." : "Pilih File untuk Dilampirkan"}
                    </Button>

                    {/* Daftar file yang sudah diunggah */}
                    {outputFiles.length > 0 ? (
                      <div className="space-y-1.5 mt-2">
                        {outputFiles.map((f, idx) => (
                          <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-indigo-50 dark:bg-indigo-950/20 border border-indigo-100 dark:border-indigo-900/40">
                            <div className="flex items-center gap-2 overflow-hidden">
                              <FileCheck2 className="w-4 h-4 shrink-0 text-indigo-500" />
                              <span className="text-xs font-medium text-[var(--foreground)] truncate max-w-[160px]">{f.namaFile}</span>
                              <span className="text-[10px] text-[var(--muted-foreground)] shrink-0">{Math.round(f.ukuranBytes / 1024)} KB</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setOutputFiles(prev => prev.filter((_, i) => i !== idx))}
                              className="text-[var(--muted-foreground)] hover:text-red-500 transition-colors shrink-0 ml-1"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ))}
                      </div>
                    ) : tiket?.wajibLampiranOutput ? (
                      <p className="text-[10px] text-amber-600 font-semibold mt-1">
                        * Layanan ini mewajibkan melampirkan minimal 1 dokumen sebelum menyelesaikan tiket.
                      </p>
                    ) : (
                      <p className="text-[10px] text-slate-400 font-medium mt-1">
                        (Opsional) Anda dapat melampirkan foto/berkas jika diperlukan.
                      </p>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {aksiTersedia.map(s => {
                    const butuhCatatan = ["TERTUNDA", "DIBATALKAN", "MENUNGGU_KONFIRMASI"].includes(s);
                    const butuhFile = s === "MENUNGGU_KONFIRMASI" && (tiket?.wajibLampiranOutput ?? false) && outputFiles.length === 0;
                    const isDisabled = actionLoading || (butuhCatatan && catatan.trim().length === 0) || butuhFile;

                    return (
                      <Button
                        key={s}
                        className={`w-full font-semibold ${warnaTombol[s] || ""}`}
                        onClick={() => setConfirmDialog({ open: true, status: s })}
                        disabled={isDisabled}
                      >
                        {actionLoading ? <Loader2 className="h-4 w-4 animate-spin mr-1.5" /> : null}
                        {s === "MENUNGGU_KONFIRMASI" ? "Selesaikan" : LABEL_STATUS[s]}
                      </Button>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Confirm dialog */}
      <DialogKonfirmasi 
        open={confirmDialog.open} 
        onOpenChange={(o) => setConfirmDialog({ open: o, status: confirmDialog.status })} 
        judul={confirmDialog.status === "MENUNGGU_KONFIRMASI" ? "Selesaikan Tiket" : `Ubah Status ke ${confirmDialog.status ? LABEL_STATUS[confirmDialog.status] : ""}`} 
        deskripsi="Apakah Anda yakin ingin mengubah status tiket ini? Tindakan ini tidak dapat dibatalkan." 
        labelKonfirmasi="Konfirmasi" 
        variant={confirmDialog.status === "DIBATALKAN" ? "destructive" : "default"} 
        onKonfirmasi={() => confirmDialog.status && handleTransisi(confirmDialog.status)} 
        loading={actionLoading} 
      />
    </div>
  );
}
