"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Shield, ArrowLeft, Search, Loader2, CheckCircle2, AlertTriangle, Ban } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { BadgeStatus } from "@/components/tiket/BadgeStatus";
import { TimelineStatus } from "@/components/tiket/TimelineStatus";
import { BadgePrioritas } from "@/components/tiket/BadgePrioritas";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { formatTanggalWaktu, getProxyUrl } from "@/lib/utils";
import { toast } from "sonner";
import type { StatusTiket, Prioritas } from "@/lib/enums";
import { FileText, FileImage, Download } from "lucide-react";

interface LampiranOutputItem {
  url: string;
  namaFile: string;
  mimeType: string;
  ukuranBytes: number;
  diunggahOleh: string;
  diunggahPada: string;
}

interface TiketData {
  nomorTiket: string; namaLayanan: string; namaUnitKerja: string; status: StatusTiket; prioritas: Prioritas; penggunaNama: string; dibuat: string;
  riwayatStatus: { status: StatusTiket; tanggal: string; catatan?: string; oleh?: string }[];
  dataDinamis?: Record<string, string>; snapshotFormulir?: any[];
  lampiranOutput?: LampiranOutputItem[];
}

/** Bersihkan label field dari helper text ukuran file untuk tampilan read-only */
function cleanLabel(label: string): string {
  return label.replace(/\s*\(.*?[Mm][Bb].*?\)\s*/g, "").trim();
}

export default function LacakPage() {
  const [nomorTiket, setNomorTiket] = useState("");
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);
  const [tiket, setTiket] = useState<TiketData | null>(null);

  // ── State untuk Aksi Tamu ─────────────────────────
  const [savedPin, setSavedPin] = useState("");
  const [savedNomor, setSavedNomor] = useState("");
  const [catatan, setCatatan] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState<{ open: boolean; aksi: "DITUTUP" | "KOMPLAIN" | "DIBATALKAN" | null }>({ open: false, aksi: null });

  // Auto-fill and submit if coming from the homepage hero form
  useEffect(() => {
    const draftNomor = sessionStorage.getItem("draftLacakNomor");
    const draftPin = sessionStorage.getItem("draftLacakPin");
    
    if (draftNomor && draftPin) {
      setNomorTiket(draftNomor);
      setPin(draftPin);
      sessionStorage.removeItem("draftLacakNomor");
      sessionStorage.removeItem("draftLacakPin");
      doTrack(draftNomor, draftPin);
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const doTrack = async (nomor: string, pinInput: string) => {
    setLoading(true);
    try {
      const res = await fetch("/api/tiket/lacak", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ nomorTiket: nomor.toUpperCase(), pin: pinInput }) 
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Tiket tidak ditemukan");
      setTiket(data);
      setSavedPin(pinInput);
      setSavedNomor(nomor.toUpperCase());
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
      setTiket(null);
    } finally { setLoading(false); }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!nomorTiket || !pin) { toast.error("Nomor tiket dan PIN wajib diisi"); return; }
    await doTrack(nomorTiket, pin);
  };

  // ── Handler Aksi Tamu ─────────────────────────────
  const handleAksiTamu = async (aksi: "DITUTUP" | "KOMPLAIN" | "DIBATALKAN") => {
    if ((aksi === "KOMPLAIN" || aksi === "DIBATALKAN") && !catatan.trim()) {
      toast.error(aksi === "KOMPLAIN" ? "Catatan wajib diisi untuk komplain." : "Alasan pembatalan wajib diisi.");
      return;
    }

    setActionLoading(true);
    try {
      const res = await fetch("/api/tiket/lacak/aksi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nomorTiket: savedNomor,
          pin: savedPin,
          aksi,
          catatan: catatan.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal memproses aksi");
      
      toast.success(data.message);
      setCatatan("");
      setConfirmDialog({ open: false, aksi: null });
      await doTrack(savedNomor, savedPin);
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally {
      setActionLoading(false);
    }
  };

  // ── Dialog metadata ───────────────────────────────
  const dialogMeta: Record<string, { judul: string; deskripsi: string; label: string; variant: "default" | "destructive" }> = {
    DITUTUP: { judul: "Konfirmasi Penyelesaian", deskripsi: "Apakah Anda yakin masalah sudah terselesaikan? Tiket akan ditutup secara permanen.", label: "Ya, Sudah Selesai", variant: "default" },
    KOMPLAIN: { judul: "Kirim Komplain", deskripsi: "Apakah Anda yakin ingin mengajukan komplain? Tim akan menindaklanjuti kembali laporan Anda.", label: "Kirim Komplain", variant: "destructive" },
    DIBATALKAN: { judul: "Batalkan Permohonan", deskripsi: "Apakah Anda yakin ingin membatalkan permohonan ini? Tindakan ini tidak dapat dibatalkan.", label: "Ya, Batalkan", variant: "destructive" },
  };
  const activeMeta = confirmDialog.aksi ? dialogMeta[confirmDialog.aksi] : null;

  return (
    <div className="min-h-screen bg-[var(--background)]">
      <nav className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2 text-sm text-[var(--muted-foreground)] hover:text-[var(--foreground)]"><ArrowLeft className="h-4 w-4" />Kembali</Link>
          <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-[var(--primary)]" /><span className="text-sm font-semibold">Helpdesk Metamedia</span></div>
        </div>
      </nav>
      <div className="max-w-3xl mx-auto px-6 py-8">
        <div className="mb-8"><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Lacak Tiket</h1><p className="text-[var(--muted-foreground)] mt-1">Masukkan nomor tiket dan PIN untuk melihat status pengaduan Anda.</p></div>
        <Card className="mb-8">
          <CardContent className="pt-6">
            <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3">
              <Input placeholder="TKT-XXXXXX" value={nomorTiket} onChange={e => setNomorTiket(e.target.value.toUpperCase())} className="flex-1 font-mono" />
              <Input placeholder="PIN (6 digit)" value={pin} onChange={e => setPin(e.target.value.replace(/\D/g, ""))} maxLength={6} type="password" inputMode="numeric" pattern="[0-9]*" className="w-full sm:w-36" />
              <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}Lacak</Button>
            </form>
          </CardContent>
        </Card>

        {tiket && (
          <div className="animate-slide-up space-y-6">
            {/* Info Tiket */}
            <Card>
              <CardHeader><CardTitle className="flex items-center justify-between"><span className="font-mono text-sm">{tiket.nomorTiket}</span><BadgeStatus status={tiket.status} /></CardTitle></CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div><p className="text-[var(--muted-foreground)] text-xs">Layanan</p><p className="font-medium mt-0.5">{tiket.namaLayanan}</p></div>
                  <div><p className="text-[var(--muted-foreground)] text-xs">Unit Kerja</p><p className="font-medium mt-0.5">{tiket.namaUnitKerja}</p></div>
                  <div><p className="text-[var(--muted-foreground)] text-xs">Prioritas</p><div className="mt-0.5"><BadgePrioritas prioritas={tiket.prioritas} /></div></div>
                  <div><p className="text-[var(--muted-foreground)] text-xs">Tanggal Dibuat</p><p className="font-medium mt-0.5">{formatTanggalWaktu(tiket.dibuat)}</p></div>
                </div>
              </CardContent>
            </Card>

            {/* Detail Laporan — Clean labels */}
            {tiket.snapshotFormulir && Array.isArray(tiket.snapshotFormulir) && tiket.snapshotFormulir.length > 0 && (
              <Card>
                <CardHeader><CardTitle className="text-base">Detail Laporan</CardTitle></CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {(() => {
                      const isNewFormat = Array.isArray(tiket.dataDinamis);
                      const fieldsToRender = isNewFormat ? tiket.dataDinamis : (tiket.snapshotFormulir || []);
                      
                      return (fieldsToRender as any[]).map((field: any, idx: number) => {
                        const value = isNewFormat ? field.jawaban : tiket.dataDinamis?.[field.id];
                        const isFile = field.tipe === "file" || field.tipe === "image";
                        const label = cleanLabel(field.label || "Informasi Tambahan");

                        return (
                          <div key={field.id || idx} className="border-b border-[var(--border)] pb-3 last:border-0 last:pb-0">
                            <p className="text-xs font-semibold text-[var(--muted-foreground)] uppercase tracking-wide">{label}</p>
                            {isFile ? (
                              value ? (
                                <a href={String(value)} target="_blank" rel="noreferrer" className="text-sm mt-1 text-[var(--primary)] hover:underline inline-block">Lihat Lampiran ↗</a>
                              ) : (
                                <p className="text-sm mt-1 italic text-[var(--muted-foreground)]">Tidak ada lampiran</p>
                              )
                            ) : (
                              <p className="text-sm mt-1 whitespace-pre-wrap">{value ? String(value) : <span className="italic text-[var(--muted-foreground)]">Tidak diisi</span>}</p>
                            )}
                          </div>
                        );
                      });
                    })()}
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Dokumen Hasil Layanan */}
            {tiket.lampiranOutput && tiket.lampiranOutput.length > 0 && (
              <Card className="border-emerald-200 dark:border-emerald-900/50">
                <CardHeader className="py-4">
                  <CardTitle className="text-base flex items-center gap-2 text-emerald-700 dark:text-emerald-400">
                    <Download className="w-4 h-4" /> Dokumen Hasil Layanan
                  </CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">File hasil layanan yang dapat Anda unduh.</p>
                </CardHeader>
                <CardContent className="pt-0 space-y-2">
                  {tiket.lampiranOutput.map((item, idx) => {
                    const isImage = /\.(jpg|jpeg|png|webp)$/i.test(item.namaFile);
                    const ukuranKB = Math.round(item.ukuranBytes / 1024);
                    return (
                      <div key={idx} className="flex items-center justify-between p-3 border border-emerald-100 dark:border-emerald-900/40 rounded-xl bg-emerald-50/50 dark:bg-emerald-900/10">
                        <div className="flex items-center gap-3 overflow-hidden">
                          <div className="p-2 rounded-lg shrink-0 bg-emerald-100 text-emerald-600 dark:bg-emerald-900/40 dark:text-emerald-400">
                            {isImage ? <FileImage className="w-4 h-4" /> : <FileText className="w-4 h-4" />}
                          </div>
                          <div className="truncate">
                            <p className="text-sm font-semibold text-[var(--foreground)] truncate max-w-[180px]">{item.namaFile}</p>
                            <p className="text-[11px] text-[var(--muted-foreground)]">{ukuranKB} KB • {item.diunggahOleh}</p>
                          </div>
                        </div>
                        <Button variant="secondary" size="sm" className="shrink-0 h-8 px-3" asChild>
                          <a href={getProxyUrl(item.url)} download target="_blank" rel="noopener noreferrer">
                            <Download className="w-4 h-4 mr-1.5" /> Unduh
                          </a>
                        </Button>
                      </div>
                    );
                  })}
                </CardContent>
              </Card>
            )}

            {/* Riwayat Status */}
            <Card>
              <CardHeader><CardTitle className="text-base">Riwayat Status</CardTitle></CardHeader>
              <CardContent><TimelineStatus riwayat={tiket.riwayatStatus} lampiranOutput={tiket.lampiranOutput} /></CardContent>
            </Card>

            {/* ═══ PANEL AKSI: MENUNGGU_KONFIRMASI (Terima / Komplain) ═══ */}
            {tiket.status === "MENUNGGU_KONFIRMASI" && (
              <Card className="border-t-4 border-t-blue-500 shadow-md bg-blue-50/30 dark:bg-blue-900/10">
                <CardHeader className="py-4 pb-2">
                  <CardTitle className="text-sm font-bold text-blue-700 dark:text-blue-400 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4" /> Tindakan Diperlukan
                  </CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    Laporan Anda telah selesai dikerjakan oleh tim. Mohon konfirmasi apakah masalah sudah terselesaikan, atau ajukan komplain jika masih ada kendala.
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
                        if (!catatan.trim()) { toast.error("Catatan wajib diisi untuk komplain."); return; }
                        setConfirmDialog({ open: true, aksi: "KOMPLAIN" });
                      }}
                      disabled={actionLoading}
                    >
                      Komplain
                    </Button>
                    <Button
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-semibold shadow-sm"
                      onClick={() => setConfirmDialog({ open: true, aksi: "DITUTUP" })}
                      disabled={actionLoading}
                    >
                      <CheckCircle2 className="h-4 w-4 mr-2" /> Terima Penyelesaian
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* ═══ PANEL AKSI: MASUK (Batalkan Permohonan) ═══ */}
            {tiket.status === "MASUK" && (
              <Card className="border-t-4 border-t-red-500 shadow-md bg-red-50/30 dark:bg-red-900/10">
                <CardHeader className="py-4 pb-2">
                  <CardTitle className="text-sm font-bold flex items-center gap-2 text-red-700 dark:text-red-400">
                    <Ban className="w-4 h-4" /> Pembatalan Permohonan
                  </CardTitle>
                  <p className="text-xs text-[var(--muted-foreground)] mt-1">
                    Permohonan Anda belum diproses oleh tim. Jika laporan ini tidak diperlukan lagi atau salah input, Anda dapat membatalkannya.
                  </p>
                </CardHeader>
                <CardContent className="p-4 pt-2 space-y-3">
                  <Textarea
                    placeholder="Tulis alasan pembatalan... (wajib diisi)"
                    value={catatan}
                    onChange={e => setCatatan(e.target.value)}
                    className="text-sm min-h-[70px] bg-white dark:bg-[var(--background)]"
                  />
                  <Button
                    variant="outline"
                    className="w-full border-red-300 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-800 dark:hover:bg-red-950 font-semibold"
                    onClick={() => {
                      if (!catatan.trim()) { toast.error("Alasan pembatalan wajib diisi."); return; }
                      setConfirmDialog({ open: true, aksi: "DIBATALKAN" });
                    }}
                    disabled={actionLoading}
                  >
                    <Ban className="h-4 w-4 mr-2" /> Batalkan Permohonan Ini
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>
        )}
      </div>

      {/* Confirm dialog */}
      {activeMeta && (
        <DialogKonfirmasi
          open={confirmDialog.open}
          onOpenChange={(o) => setConfirmDialog({ open: o, aksi: confirmDialog.aksi })}
          judul={activeMeta.judul}
          deskripsi={activeMeta.deskripsi}
          labelKonfirmasi={activeMeta.label}
          variant={activeMeta.variant}
          onKonfirmasi={() => confirmDialog.aksi && handleAksiTamu(confirmDialog.aksi)}
          loading={actionLoading}
        />
      )}
    </div>
  );
}
