"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { 
  Eye, 
  EyeOff, 
  Loader2, 
  ArrowLeft, 
  AlertTriangle, 
  User, 
  Lock, 
  ArrowRight,
  LogIn
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import Link from "next/link";

export default function MasukPage() {
  const router = useRouter();
  const [nomorInduk, setNomorInduk] = useState("");
  const [kataSandi, setKataSandi] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg("");

    if (!nomorInduk || !kataSandi) {
      setErrorMsg("Nomor induk dan kata sandi wajib diisi");
      return;
    }

    setLoading(true);
    try {
      const result = await signIn("credentials", {
        nomorInduk,
        kataSandi,
        redirect: false,
      });

      if (result?.error) {
        setErrorMsg("Nomor induk atau kata sandi salah");
      } else {
        toast.success("Berhasil masuk!");
        // Fetch session to determine role-based redirect
        const sessionRes = await fetch("/api/auth/session");
        const sess = await sessionRes.json();
        const peran = sess?.user?.peran;
        if (peran === "administrator") {
          router.push("/kelola/analitik");
        } else {
          router.push("/tiket");
        }
        router.refresh();
      }
    } catch {
      setErrorMsg("Terjadi kesalahan. Silakan coba lagi.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full animate-slide-up">
      {/* Centered Login Card Container */}
      <div className="w-full max-w-md mx-auto flex flex-col items-stretch">
        {/* Back to home aligned with the card */}
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-sm text-white/70 hover:text-white mb-4 transition-all duration-300 font-semibold self-start hover:translate-x-[-3px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Kembali ke Beranda
        </Link>

        {/* Floating Card Design */}
        <div className="w-full bg-white/95 dark:bg-slate-900/90 backdrop-blur-md border border-white/40 dark:border-slate-800/60 shadow-[0_20px_60px_rgba(0,0,0,0.15)] rounded-[24px] p-8 md:p-10 transition-colors duration-300">
          
          {/* Header / Logo */}
          <div className="text-center flex flex-col items-center mb-8">
            <img
              src="/logo-kemendikbud.png"
              alt="Logo Helpdesk Sekolah"
              className="h-16 w-auto object-contain mb-4"
            />
            <h2 className="text-sm font-black tracking-[0.2em] text-[#0B5ED7] dark:text-[#4d89ff] uppercase">
              HELPDESK SEKOLAH
            </h2>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Sistem Layanan Pengaduan</span>
            
            <h3 className="text-2xl font-black text-slate-900 dark:text-white mt-6 leading-tight">
              Selamat Datang
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 max-w-[240px] mx-auto leading-relaxed font-medium">
              Masuk untuk mengakses layanan Helpdesk Sekolah.
            </p>
          </div>

          {errorMsg && (
            <div className="mb-6 p-3 rounded-xl bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-900/50 text-xs text-red-600 dark:text-red-400 text-center animate-fade-in flex items-center justify-center gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              <p className="font-semibold">{errorMsg}</p>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-2">
              <label
                htmlFor="nomorInduk"
                className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
              >
                Nomor Induk
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <User className="h-5 w-5" />
                </span>
                <Input
                  id="nomorInduk"
                  type="text"
                  placeholder="NISN / NIP"
                  value={nomorInduk}
                  onChange={(e) => setNomorInduk(e.target.value)}
                  disabled={loading}
                  autoComplete="username"
                  autoFocus
                  className="pl-12 h-13 bg-[#FAFAFA] dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-[#0B5ED7] focus-visible:border-[#0B5ED7] font-semibold text-slate-900 dark:text-white transition-all"
                />
              </div>
            </div>

            <div className="space-y-2">
              <label
                htmlFor="kataSandi"
                className="text-xs font-bold text-slate-500 dark:text-slate-400 uppercase tracking-wider"
              >
                Kata Sandi
              </label>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none">
                  <Lock className="h-5 w-5" />
                </span>
                <Input
                  id="kataSandi"
                  type={showPassword ? "text" : "password"}
                  placeholder="Masukkan kata sandi"
                  value={kataSandi}
                  onChange={(e) => setKataSandi(e.target.value)}
                  disabled={loading}
                  autoComplete="current-password"
                  className="pl-12 pr-10 h-13 bg-[#FAFAFA] dark:bg-slate-950/40 border-slate-200 dark:border-slate-800 rounded-xl focus-visible:ring-[#0B5ED7] focus-visible:border-[#0B5ED7] font-semibold text-slate-900 dark:text-white transition-all"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors cursor-pointer"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>

            <Button
              type="submit"
              className="w-full h-13 rounded-xl bg-[#0B5ED7] hover:bg-[#0A4DB5] text-white font-bold shadow-lg shadow-blue-500/20 hover:scale-[1.01] hover:translate-y-[-2px] transition-all duration-300 mt-6"
              size="lg"
              disabled={loading}
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Memproses...
                </>
              ) : (
                <>
                  <LogIn className="h-5 w-5 mr-2" /> Masuk ke Sistem
                </>
              )}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
}
