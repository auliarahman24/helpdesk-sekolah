"use client";

import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { Shield, ArrowLeft, Send, Loader2, Copy, CheckCircle2, Download, Mail, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { toast } from "sonner";
import { FormRenderer, FormField } from "@/components/shared/FormRenderer";
import { tiketTamuSchema } from "@/lib/validasi-tamu";

interface Layanan {
  id: string;
  namaLayanan: string;
  namaUnitKerja: string;
  strukturFormulir: FormField[];
}

export default function PengaduanFormPage() {
  const { layananId } = useParams<{ layananId: string }>();
  const [layanan, setLayanan] = useState<Layanan | null>(null);
  const [loadingPage, setLoadingPage] = useState(true);
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [nomorTiket, setNomorTiket] = useState("");

  // Identity States
  const [namaTamu, setNamaTamu] = useState("");
  const [tipeKontak, setTipeKontak] = useState<"whatsapp" | "email">("whatsapp");
  const [kontakTamu, setKontakTamu] = useState("");
  const [pinTamu, setPinTamu] = useState("");
  const [savedPin, setSavedPin] = useState("");

  // Dynamic Form States
  const [dataDinamis, setDataDinamis] = useState<Record<string, string>>({});

  useEffect(() => {
    fetch("/api/layanan/publik")
      .then(r => r.json())
      .then((list: Layanan[]) => {
        const found = list.find(l => l.id === layananId);
        if (found) setLayanan(found);
        else toast.error("Layanan tidak ditemukan atau tidak tersedia untuk publik.");
        setLoadingPage(false);
      })
      .catch(() => { toast.error("Gagal memuat data layanan"); setLoadingPage(false); });
  }, [layananId]);

  const handleDataDinamisChange = (id: string, value: string) => {
    setDataDinamis(prev => ({ ...prev, [id]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!layanan) return;

    // ── Validasi Zod Client-Side ──────────────────────
    const validationPayload = { layananId: layanan.id, namaTamu, tipeKontak, kontakTamu, pinTamu, dataDinamis };
    const parsed = tiketTamuSchema.safeParse(validationPayload);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Data tidak valid";
      toast.error(firstError);
      return;
    }
    
    // Validasi required fields dari Blueprint
    if (layanan.strukturFormulir) {
      for (const field of layanan.strukturFormulir) {
        if (field.wajib && !dataDinamis[field.id]?.trim()) {
          toast.error(`Bagian "${field.label}" wajib diisi!`);
          return;
        }
      }
    }

    setLoading(true);
    try {
      const res = await fetch("/api/tiket/tamu", { 
        method: "POST", 
        headers: { "Content-Type": "application/json" }, 
        body: JSON.stringify({ layananId: layanan.id, namaTamu, tipeKontak, kontakTamu, pinTamu, dataDinamis }) 
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal membuat tiket");
      setNomorTiket(data.nomorTiket);
      setSavedPin(pinTamu);
      setSubmitted(true);
      toast.success("Permohonan berhasil dikirim!");
    } catch (err: unknown) {
      toast.error(err instanceof Error ? err.message : "Terjadi kesalahan");
    } finally { 
      setLoading(false); 
    }
  };

  // ── Loading ─────────────────────────────────────────
  if (loadingPage) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)]">
        <Loader2 className="h-8 w-8 animate-spin text-[var(--primary)]" />
      </div>
    );
  }

  // ── Not Found ───────────────────────────────────────
  if (!layanan) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
        <Card className="max-w-md w-full text-center">
          <CardContent className="pt-8 pb-8">
            <h2 className="text-xl font-bold mb-2">Layanan Tidak Ditemukan</h2>
            <p className="text-sm text-[var(--muted-foreground)] mb-6">Layanan yang Anda cari tidak tersedia untuk publik atau sudah dinonaktifkan.</p>
            <Button asChild><Link href="/pengaduan">Kembali ke Katalog</Link></Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Halaman Sukses ──────────────────────────────────
  if (submitted) {
    const handleCopyAll = () => {
      const text = `Nomor Tiket: ${nomorTiket}\nPIN: ${savedPin}`;
      navigator.clipboard.writeText(text);
      toast.success("Nomor Tiket & PIN berhasil disalin!");
    };

    const handleDownloadBukti = () => {
      const canvas = document.createElement("canvas");
      canvas.width = 800;
      canvas.height = 500;
      const ctx = canvas.getContext("2d");
      if (!ctx) return;

      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, 800, 500);

      ctx.fillStyle = "#1e40af";
      ctx.fillRect(0, 0, 800, 80);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 24px Arial, sans-serif";
      ctx.fillText("HELPDESK METAMEDIA", 30, 50);

      ctx.fillStyle = "#111827";
      ctx.font = "bold 20px Arial, sans-serif";
      ctx.fillText("BUKTI PENGAJUAN LAYANAN PUBLIK", 30, 130);

      ctx.strokeStyle = "#e5e7eb";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(30, 150);
      ctx.lineTo(770, 150);
      ctx.stroke();

      ctx.fillStyle = "#6b7280";
      ctx.font = "14px Arial, sans-serif";
      ctx.fillText("NOMOR TIKET", 30, 190);
      ctx.fillStyle = "#1e40af";
      ctx.font = "bold 36px Courier New, monospace";
      ctx.fillText(nomorTiket, 30, 235);

      ctx.fillStyle = "#6b7280";
      ctx.font = "14px Arial, sans-serif";
      ctx.fillText("PIN KEAMANAN", 30, 285);
      ctx.fillStyle = "#111827";
      ctx.font = "bold 36px Courier New, monospace";
      ctx.fillText(savedPin, 30, 330);

      ctx.fillStyle = "#6b7280";
      ctx.font = "14px Arial, sans-serif";
      ctx.fillText("NAMA PELAPOR", 30, 375);
      ctx.fillStyle = "#111827";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText(namaTamu, 30, 400);

      ctx.fillStyle = "#6b7280";
      ctx.fillText("LAYANAN", 400, 375);
      ctx.fillStyle = "#111827";
      ctx.font = "18px Arial, sans-serif";
      ctx.fillText(layanan.namaLayanan, 400, 400);

      ctx.fillStyle = "#fef3c7";
      ctx.fillRect(0, 440, 800, 60);
      ctx.fillStyle = "#92400e";
      ctx.font = "bold 13px Arial, sans-serif";
      ctx.fillText("⚠  SIMPAN BUKTI INI DENGAN AMAN. Anda membutuhkan Nomor Tiket dan PIN untuk melacak status.", 30, 475);

      const link = document.createElement("a");
      link.download = `Bukti-Laporan-${nomorTiket}.png`;
      link.href = canvas.toDataURL("image/png");
      link.click();
      toast.success("Bukti laporan berhasil diunduh!");
    };

    return (
      <div className="min-h-screen flex items-center justify-center bg-[var(--background)] px-4">
        <Card className="max-w-md w-full text-center animate-slide-up shadow-lg">
          <CardContent className="pt-8 pb-8">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 dark:bg-emerald-900/30 mb-6"><CheckCircle2 className="h-8 w-8 text-emerald-600" /></div>
            <h2 className="text-xl font-bold font-[family-name:var(--font-heading)] mb-2">Permohonan Terkirim!</h2>
            <p className="text-sm text-[var(--muted-foreground)] mb-6">Simpan kredensial di bawah ini untuk melacak status permohonan Anda.</p>
            
            <div className="rounded-lg bg-[var(--muted)] p-4 mb-3">
              <p className="text-xs text-[var(--muted-foreground)] uppercase tracking-wider font-semibold">Nomor Tiket</p>
              <p className="text-2xl font-mono font-bold text-[var(--primary)] mt-1">{nomorTiket}</p>
            </div>

            <div className="rounded-lg bg-[var(--muted)] p-4 mb-4">
              <p className="text-xs text-[var(--muted-foreground)] uppercase tracking-wider font-semibold">PIN Keamanan</p>
              <p className="text-2xl font-mono font-bold text-[var(--foreground)] mt-1 tracking-[0.3em]">{savedPin}</p>
            </div>

            <div className="flex flex-col gap-2 mb-4">
              <Button onClick={handleCopyAll} variant="outline" className="w-full font-semibold">
                <Copy className="h-4 w-4 mr-2" /> Salin Nomor Tiket & PIN
              </Button>
              <Button onClick={handleDownloadBukti} className="w-full font-semibold bg-emerald-600 hover:bg-emerald-700 text-white">
                <Download className="h-4 w-4 mr-2" /> Unduh Bukti Laporan
              </Button>
            </div>

            <div className="p-3 rounded-lg bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 mb-6">
              <p className="text-xs font-semibold text-amber-700 dark:text-amber-400">⚠ Jika Anda kehilangan Nomor Tiket atau PIN, kami tidak dapat memulihkannya.</p>
            </div>

            <div className="flex gap-3">
              <Button variant="outline" asChild className="flex-1"><Link href="/">Beranda</Link></Button>
              <Button asChild className="flex-1"><Link href="/lacak">Lacak Tiket</Link></Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  // ── Form Utama ──────────────────────────────────────
  return (
    <div className="min-h-screen bg-[var(--background)]">
      <nav className="border-b border-[var(--border)] bg-[var(--card)] sticky top-0 z-10">
        <div className="max-w-3xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/pengaduan" className="flex items-center gap-2 text-sm font-medium text-[var(--muted-foreground)] hover:text-[var(--foreground)] transition-colors"><ArrowLeft className="h-4 w-4" />Kembali ke Katalog</Link>
          <div className="flex items-center gap-2"><Shield className="h-5 w-5 text-[var(--primary)]" /><span className="text-sm font-bold tracking-tight">Helpdesk Metamedia</span></div>
        </div>
      </nav>
      
      <div className="max-w-3xl mx-auto px-4 md:px-6 py-8 animate-fade-in">
        {/* Service Header */}
        <div className="mb-8">
          <p className="text-xs uppercase tracking-widest font-bold text-[var(--primary)] mb-2">{layanan.namaUnitKerja}</p>
          <h1 className="text-2xl sm:text-3xl font-bold font-[family-name:var(--font-heading)]">{layanan.namaLayanan}</h1>
          <p className="text-[var(--muted-foreground)] mt-2">Lengkapi identitas dan detail permohonan Anda di bawah ini.</p>
        </div>
        
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* BLOK ATAS: Identitas Publik */}
          <Card className="shadow-sm border-[var(--border)]">
            <CardHeader className="bg-[var(--muted)]/30 border-b border-[var(--border)]">
              <CardTitle className="text-base text-[var(--primary)]">1. Identitas Pelapor</CardTitle>
              <CardDescription>Informasi ini bersifat rahasia dan tidak ditampilkan ke publik.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4 pt-6">
              <div className="space-y-2">
                <label className="text-sm font-semibold">Nama Lengkap <span className="text-[var(--destructive)]">*</span></label>
                <Input placeholder="Contoh: Budi Santoso" value={namaTamu} onChange={e => setNamaTamu(e.target.value)} required className="bg-[var(--background)]" />
              </div>
              
              {/* Tipe Kontak */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">Tipe Kontak <span className="text-[var(--destructive)]">*</span></label>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => { setTipeKontak("whatsapp"); setKontakTamu(""); }}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                      tipeKontak === "whatsapp" 
                        ? "border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)] ring-1 ring-[var(--primary)]" 
                        : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/40"
                    }`}
                  >
                    <Phone className="h-4 w-4" /> WhatsApp
                  </button>
                  <button
                    type="button"
                    onClick={() => { setTipeKontak("email"); setKontakTamu(""); }}
                    className={`flex-1 flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border-2 text-sm font-semibold transition-all ${
                      tipeKontak === "email" 
                        ? "border-[var(--primary)] bg-[var(--primary)]/5 text-[var(--primary)] ring-1 ring-[var(--primary)]" 
                        : "border-[var(--border)] text-[var(--muted-foreground)] hover:border-[var(--primary)]/40"
                    }`}
                  >
                    <Mail className="h-4 w-4" /> Email
                  </button>
                </div>
              </div>

              {/* Input Kontak Dinamis */}
              <div className="space-y-2">
                <label className="text-sm font-semibold">
                  {tipeKontak === "whatsapp" ? "Nomor WhatsApp" : "Alamat Email"} <span className="text-[var(--destructive)]">*</span>
                </label>
                {tipeKontak === "whatsapp" ? (
                  <Input 
                    type="tel"
                    placeholder="Contoh: 081234567890" 
                    value={kontakTamu} 
                    onChange={e => setKontakTamu(e.target.value.replace(/[^\d]/g, ""))} 
                    maxLength={13}
                    required 
                    className="bg-[var(--background)] font-mono" 
                  />
                ) : (
                  <Input 
                    type="email"
                    placeholder="Contoh: budi@email.com" 
                    value={kontakTamu} 
                    onChange={e => setKontakTamu(e.target.value)} 
                    required 
                    className="bg-[var(--background)]" 
                  />
                )}
                <p className="text-xs text-[var(--muted-foreground)]">
                  {tipeKontak === "whatsapp" 
                    ? "Format: awalan 08 atau 628, panjang 10-13 digit." 
                    : "Pastikan email aktif agar operator bisa menghubungi Anda."}
                </p>
              </div>

              <div className="space-y-2">
                <label className="text-sm font-semibold">PIN Keamanan (6 digit) <span className="text-[var(--destructive)]">*</span></label>
                <Input type="password" inputMode="numeric" pattern="[0-9]*" placeholder="Buat PIN 6 digit..." maxLength={6} value={pinTamu} onChange={e => setPinTamu(e.target.value.replace(/\D/g, ""))} required className="bg-[var(--background)] font-mono text-lg tracking-widest" />
                <p className="text-xs text-[var(--muted-foreground)] flex items-center gap-1 mt-1"><Shield className="h-3 w-3" /> PIN ini WAJIB disimpan untuk melacak status permohonan Anda nanti.</p>
              </div>
            </CardContent>
          </Card>

          {/* BLOK BAWAH: Detail Permohonan (Dynamic Form) */}
          {layanan.strukturFormulir && layanan.strukturFormulir.length > 0 && (
            <Card className="shadow-sm border-[var(--border)]">
              <CardHeader className="bg-[var(--muted)]/30 border-b border-[var(--border)]">
                <CardTitle className="text-base text-[var(--primary)]">2. Detail Permohonan</CardTitle>
                <CardDescription>Lengkapi rincian formulir yang diminta oleh {layanan.namaUnitKerja}.</CardDescription>
              </CardHeader>
              <CardContent className="pt-6">
                <FormRenderer
                  strukturFormulir={layanan.strukturFormulir}
                  values={dataDinamis}
                  onChange={handleDataDinamisChange}
                />
              </CardContent>
            </Card>
          )}

          <Button type="submit" size="lg" className="w-full h-12 text-base font-semibold shadow-md" disabled={loading}>
            {loading ? <><Loader2 className="h-5 w-5 animate-spin mr-2" /> Sedang Memproses Data...</> : <><Send className="h-5 w-5 mr-2" /> Kirim Permohonan Sekarang</>}
          </Button>
        </form>
      </div>
    </div>
  );
}
