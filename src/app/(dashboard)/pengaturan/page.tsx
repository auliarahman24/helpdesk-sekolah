"use client";

import { useState } from "react";
import { useSession, signOut } from "next-auth/react";
import { Loader2, Save, User, LogOut } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LABEL_PERAN } from "@/lib/utils";
import { DialogKonfirmasi } from "@/components/shared/DialogKonfirmasi";
import { toast } from "sonner";

export default function PengaturanPage() {
  const { data: session } = useSession();
  const [sandiLama, setSandiLama] = useState("");
  const [sandiBaru, setSandiBaru] = useState("");
  const [konfirmasi, setKonfirmasi] = useState("");
  const [loading, setLoading] = useState(false);
  const [logoutDialogOpen, setLogoutDialogOpen] = useState(false);

  const handleGantiSandi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sandiLama || !sandiBaru || !konfirmasi) { toast.error("Semua field wajib diisi"); return; }
    if (sandiBaru !== konfirmasi) { toast.error("Konfirmasi kata sandi tidak cocok"); return; }
    if (sandiBaru.length < 6) { toast.error("Kata sandi baru minimal 6 karakter"); return; }
    setLoading(true);
    try {
      const res = await fetch("/api/pengaturan/ganti-sandi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ sandiLama, sandiBaru }) });
      if (!res.ok) { const d = await res.json(); throw new Error(d.error); }
      toast.success("Kata sandi berhasil diubah"); setSandiLama(""); setSandiBaru(""); setKonfirmasi("");
    } catch (err: unknown) { toast.error(err instanceof Error ? err.message : "Gagal"); } finally { setLoading(false); }
  };

  return (
    <div className="max-w-2xl space-y-6 animate-fade-in">
      <div><h1 className="text-2xl font-bold font-[family-name:var(--font-heading)]">Pengaturan</h1><p className="text-sm text-[var(--muted-foreground)]">Kelola profil dan keamanan akun Anda.</p></div>
      <Card>
        <CardHeader><CardTitle className="flex items-center gap-2"><User className="h-5 w-5" />Profil</CardTitle></CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div><p className="text-xs text-[var(--muted-foreground)]">Nama Lengkap</p><p className="font-medium mt-0.5">{session?.user?.name}</p></div>
            <div><p className="text-xs text-[var(--muted-foreground)]">Nomor Induk</p><p className="font-medium mt-0.5 font-mono">{session?.user?.nomorInduk}</p></div>
            <div><p className="text-xs text-[var(--muted-foreground)]">Peran</p><p className="font-medium mt-0.5">{session?.user?.peran ? LABEL_PERAN[session.user.peran] : ""}</p></div>
          </div>
        </CardContent>
      </Card>
      <Card>
        <CardHeader><CardTitle>Ganti Kata Sandi</CardTitle><CardDescription>Perbarui kata sandi akun Anda secara berkala.</CardDescription></CardHeader>
        <CardContent>
          <form onSubmit={handleGantiSandi} className="space-y-4">
            <div className="space-y-2"><label className="text-sm font-medium">Kata Sandi Lama</label><Input type="password" value={sandiLama} onChange={e => setSandiLama(e.target.value)} /></div>
            <div className="space-y-2"><label className="text-sm font-medium">Kata Sandi Baru</label><Input type="password" value={sandiBaru} onChange={e => setSandiBaru(e.target.value)} /></div>
            <div className="space-y-2"><label className="text-sm font-medium">Konfirmasi Kata Sandi</label><Input type="password" value={konfirmasi} onChange={e => setKonfirmasi(e.target.value)} /></div>
            <Button type="submit" disabled={loading}>{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}Simpan</Button>
          </form>
        </CardContent>
      </Card>
      
      <Card className="border-red-100 dark:border-red-900/30 bg-red-50/30 dark:bg-red-950/10">
        <CardHeader>
          <CardTitle className="text-red-950 dark:text-red-400 font-bold flex items-center gap-2">
            <LogOut className="h-5 w-5 text-red-600" />
            Keluar Sesi
          </CardTitle>
          <CardDescription className="text-red-800/80 dark:text-red-400/80">
            Keluar dari sesi aktif Anda saat ini di perangkat ini.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            variant="destructive"
            onClick={() => setLogoutDialogOpen(true)}
            className="w-full md:w-auto font-bold gap-2"
          >
            <LogOut className="h-4 w-4" /> Keluar dari Akun
          </Button>
        </CardContent>
      </Card>

      <DialogKonfirmasi
        open={logoutDialogOpen}
        onOpenChange={setLogoutDialogOpen}
        judul="Keluar Sesi"
        deskripsi="Apakah Anda yakin ingin keluar dari sistem? Anda harus masuk kembali untuk mengakses akun Anda."
        labelKonfirmasi="Ya, Keluar"
        variant="destructive"
        onKonfirmasi={() => signOut({ callbackUrl: "/masuk" })}
      />
    </div>
  );
}
