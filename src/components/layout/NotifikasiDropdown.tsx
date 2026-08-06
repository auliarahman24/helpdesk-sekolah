"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import useSWR from "swr";
import {
  Bell,
  Info,
  AlertTriangle,
  AlertCircle,
  CheckCircle2,
  CheckCheck,
  Loader2,
  Trash2,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatTanggalWaktu } from "@/lib/utils";
import type { JenisNotifikasi } from "@/lib/enums";

interface NotifikasiItem {
  id: string;
  tiketId: string | null;
  judul: string;
  pesan: string;
  jenisNotifikasi: JenisNotifikasi;
  dibaca: boolean;
  dibuat: string;
}

const fetcher = (url: string) => fetch(url).then((r) => r.json());

/**
 * Ikon dan warna berdasarkan severity notifikasi.
 */
function getNotifStyle(jenis: JenisNotifikasi) {
  switch (jenis) {
    case "DANGER":
      return {
        icon: AlertCircle,
        iconColor: "text-red-500",
        bgColor: "bg-red-50 dark:bg-red-950/30",
        dotColor: "bg-red-500",
      };
    case "WARNING":
      return {
        icon: AlertTriangle,
        iconColor: "text-amber-500",
        bgColor: "bg-amber-50 dark:bg-amber-950/30",
        dotColor: "bg-amber-500",
      };
    case "SUCCESS":
      return {
        icon: CheckCircle2,
        iconColor: "text-emerald-500",
        bgColor: "bg-emerald-50 dark:bg-emerald-950/30",
        dotColor: "bg-emerald-500",
      };
    default:
      return {
        icon: Info,
        iconColor: "text-blue-500",
        bgColor: "bg-blue-50 dark:bg-blue-950/30",
        dotColor: "bg-blue-500",
      };
  }
}

export function NotifikasiDropdown() {
  const router = useRouter();
  const { data: session } = useSession();
  const [open, setOpen] = useState(false);
  const [markingAll, setMarkingAll] = useState(false);
  const [deletingAll, setDeletingAll] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  // SWR polling untuk badge counter (setiap 30 detik)
  const { data: countData, mutate: mutateCount } = useSWR(
    session?.user ? "/api/notifikasi/count" : null,
    fetcher,
    { refreshInterval: 30000, revalidateOnFocus: true }
  );

  // SWR untuk daftar notifikasi (hanya saat dropdown terbuka)
  const {
    data: listData,
    mutate: mutateList,
    isLoading,
  } = useSWR(
    open && session?.user ? "/api/notifikasi?limit=50" : null,
    fetcher,
    { revalidateOnFocus: false }
  );

  const belumDibaca: number = countData?.belumDibaca ?? 0;
  const notifikasi: NotifikasiItem[] = listData?.notifikasi ?? [];
  const adaYangDibaca = notifikasi.some((n) => n.dibaca);

  // Close dropdown saat klik di luar
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    if (open) document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [open]);

  // Klik notifikasi: tandai dibaca + navigasi ke tiket
  const handleKlik = useCallback(
    async (notif: NotifikasiItem) => {
      // Tandai dibaca (optimistic)
      if (!notif.dibaca) {
        fetch("/api/notifikasi", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: notif.id }),
        }).then(() => {
          mutateCount();
          mutateList();
        });
      }

      setOpen(false);

      // Navigasi ke tiket jika ada tiketId
      if (notif.tiketId) {
        router.push(`/tiket/${notif.tiketId}`);
      }
    },
    [router, mutateCount, mutateList]
  );

  // Tandai semua dibaca
  const handleTandaiSemua = async () => {
    setMarkingAll(true);
    try {
      await fetch("/api/notifikasi", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ semua: true }),
      });
      mutateCount();
      mutateList();
    } finally {
      setMarkingAll(false);
    }
  };

  // Hapus satu notifikasi
  const handleHapusSatu = async (e: React.MouseEvent, id: string) => {
    e.stopPropagation(); // Jangan trigger navigasi ke tiket
    setDeletingId(id);
    try {
      await fetch("/api/notifikasi", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      mutateCount();
      mutateList();
    } finally {
      setDeletingId(null);
    }
  };

  // Hapus semua notifikasi yang sudah dibaca
  const handleHapusSemuaDibaca = async () => {
    setDeletingAll(true);
    try {
      await fetch("/api/notifikasi", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ semuaDibaca: true }),
      });
      mutateCount();
      mutateList();
    } finally {
      setDeletingAll(false);
    }
  };

  return (
    <div ref={dropdownRef} className="relative">
      {/* Bell Button */}
      <Button
        variant="ghost"
        size="icon"
        className="relative text-white md:text-[var(--foreground)] hover:bg-white/10 md:hover:bg-[var(--muted)]"
        onClick={() => setOpen((prev) => !prev)}
        aria-label="Notifikasi"
      >
        <Bell className="h-5 w-5" />
        {belumDibaca > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white shadow-sm animate-pulse">
            {belumDibaca > 9 ? "9+" : belumDibaca}
          </span>
        )}
      </Button>

      {/* Dropdown Panel */}
      {open && (
        <div className="fixed md:absolute inset-x-4 md:inset-x-auto md:right-0 top-16 md:top-full mt-2 md:w-96 max-h-[480px] bg-[var(--card)] border border-[var(--border)] rounded-xl shadow-2xl overflow-hidden z-50 animate-fade-in">
          {/* Header */}
          <div className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)] bg-[var(--muted)]/50">
            <h3 className="font-semibold text-sm text-[var(--foreground)]">
              Notifikasi {belumDibaca > 0 && `(${belumDibaca} baru)`}
            </h3>
            <div className="flex items-center gap-2">
              {/* Tombol Hapus Semua Dibaca */}
              {adaYangDibaca && (
                <button
                  onClick={handleHapusSemuaDibaca}
                  disabled={deletingAll}
                  className="text-xs text-red-500 hover:text-red-600 font-medium flex items-center gap-1 disabled:opacity-50"
                  title="Hapus semua notifikasi yang sudah dibaca"
                >
                  {deletingAll ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Trash2 className="h-3 w-3" />
                  )}
                  Hapus Dibaca
                </button>
              )}
              {/* Tombol Tandai Semua Dibaca */}
              {belumDibaca > 0 && (
                <button
                  onClick={handleTandaiSemua}
                  disabled={markingAll}
                  className="text-xs text-brand-600 hover:text-brand-700 font-medium flex items-center gap-1 disabled:opacity-50"
                >
                  {markingAll ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <CheckCheck className="h-3 w-3" />
                  )}
                  Tandai Dibaca
                </button>
              )}
            </div>
          </div>

          {/* List */}
          <div className="overflow-y-auto max-h-[400px]">
            {isLoading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="h-5 w-5 animate-spin text-[var(--muted-foreground)]" />
              </div>
            ) : notifikasi.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
                <Bell className="h-10 w-10 text-[var(--muted-foreground)] mb-3 opacity-30" />
                <p className="text-sm text-[var(--muted-foreground)]">
                  Belum ada notifikasi
                </p>
              </div>
            ) : (
              notifikasi.map((notif) => {
                const style = getNotifStyle(notif.jenisNotifikasi);
                const Icon = style.icon;
                const isDeleting = deletingId === notif.id;

                return (
                  <div
                    key={notif.id}
                    onClick={() => handleKlik(notif)}
                    className={`group flex items-start gap-3 px-4 py-3 cursor-pointer border-b border-[var(--border)] last:border-none transition-colors ${
                      notif.dibaca
                        ? "hover:bg-[var(--muted)]/30"
                        : `${style.bgColor} hover:opacity-90`
                    } ${isDeleting ? "opacity-50 pointer-events-none" : ""}`}
                  >
                    {/* Ikon Severity */}
                    <div className={`mt-0.5 shrink-0 ${style.iconColor}`}>
                      <Icon className="h-5 w-5" />
                    </div>

                    {/* Konten */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <p
                          className={`text-sm leading-tight line-clamp-1 ${
                            notif.dibaca
                              ? "text-[var(--muted-foreground)] font-normal"
                              : "text-[var(--foreground)] font-semibold"
                          }`}
                        >
                          {notif.judul}
                        </p>
                        {!notif.dibaca && (
                          <span
                            className={`shrink-0 h-2 w-2 rounded-full ${style.dotColor}`}
                          />
                        )}
                      </div>
                      <p className="text-xs text-[var(--muted-foreground)] line-clamp-2 mt-0.5">
                        {notif.pesan}
                      </p>
                      <p className="text-[10px] text-[var(--muted-foreground)] mt-1 opacity-70">
                        {formatTanggalWaktu(notif.dibuat)}
                      </p>
                    </div>

                    {/* Tombol Hapus (muncul saat hover) */}
                    <button
                      onClick={(e) => handleHapusSatu(e, notif.id)}
                      className="shrink-0 mt-0.5 opacity-0 group-hover:opacity-100 transition-opacity text-[var(--muted-foreground)] hover:text-red-500"
                      title="Hapus notifikasi"
                    >
                      {isDeleting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <X className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                );
              })
            )}
          </div>

          {/* Footer info */}
          {notifikasi.length > 0 && (
            <div className="px-4 py-2 border-t border-[var(--border)] bg-[var(--muted)]/30">
              <p className="text-[10px] text-[var(--muted-foreground)] text-center">
                Notifikasi yang sudah dibaca akan dihapus otomatis setelah 30 hari
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
