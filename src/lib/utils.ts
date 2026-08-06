import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { Prioritas } from "@/lib/enums";

/**
 * Merge Tailwind classes dengan clsx.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Generate nomor tiket unik: TKT-XXXXXX (6 digit alfanumerik uppercase).
 */
export function generateNomorTiket(): string {
  const chars = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
  let result = "";
  for (let i = 0; i < 6; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return `TKT-${result}`;
}

/**
 * Format tanggal ke locale Indonesia.
 */
export function formatTanggal(
  date: Date | string,
  options?: Intl.DateTimeFormatOptions
): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  if (options) {
    return d.toLocaleDateString("id-ID", options);
  }

  const tgl = d.getDate();
  const bulanDaftar = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
  const bln = bulanDaftar[d.getMonth()];
  const thn = d.getFullYear();
  return `${tgl} ${bln} ${thn}`;
}

/**
 * Format tanggal dengan waktu.
 */
export function formatTanggalWaktu(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  if (isNaN(d.getTime())) return "";

  const tgl = d.getDate();
  const bulanDaftar = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agt", "Sep", "Okt", "Nov", "Des"];
  const bln = bulanDaftar[d.getMonth()];
  const thn = d.getFullYear();

  const jam = String(d.getHours()).padStart(2, "0");
  const menit = String(d.getMinutes()).padStart(2, "0");

  return `${tgl} ${bln} ${thn} ${jam}:${menit}`;
}

/**
 * Format waktu relatif (e.g., "5 menit lalu", "2 jam lalu").
 */
export function waktuRelatif(date: Date | string): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const now = new Date();
  const diff = now.getTime() - d.getTime();
  const seconds = Math.floor(diff / 1000);
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);

  if (seconds < 60) return "Baru saja";
  if (minutes < 60) return `${minutes} menit lalu`;
  if (hours < 24) return `${hours} jam lalu`;
  if (days < 7) return `${days} hari lalu`;
  return formatTanggal(d);
}

/**
 * Masking PII untuk transparansi publik.
 * "Muhammad Rafli" → "Muh*****d R***i"
 */
export function maskNama(nama: string): string {
  if (nama.length <= 3) return nama[0] + "***";
  const parts = nama.split(" ");
  return parts
    .map((part) => {
      if (part.length <= 2) return part;
      return part[0] + "*".repeat(part.length - 2) + part[part.length - 1];
    })
    .join(" ");
}

/**
 * Label prioritas untuk UI.
 */
export const LABEL_PRIORITAS: Record<Prioritas, string> = {
  RENDAH: "Rendah",
  SEDANG: "Sedang",
  TINGGI: "Tinggi",
  KRITIS: "Kritis",
};

/**
 * Warna prioritas untuk badge.
 */
export const WARNA_PRIORITAS: Record<
  Prioritas,
  { bg: string; text: string }
> = {
  RENDAH: {
    bg: "bg-slate-100 dark:bg-slate-800",
    text: "text-slate-600 dark:text-slate-400",
  },
  SEDANG: {
    bg: "bg-blue-100 dark:bg-blue-900/30",
    text: "text-blue-700 dark:text-blue-300",
  },
  TINGGI: {
    bg: "bg-orange-100 dark:bg-orange-900/30",
    text: "text-orange-700 dark:text-orange-300",
  },
  KRITIS: {
    bg: "bg-red-100 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-300",
  },
};

/**
 * Label peran untuk UI.
 */
export const LABEL_PERAN: Record<string, string> = {
  administrator: "Administrator Sekolah",
  operator: "Operator Sekolah",
  pengguna: "Siswa",
};

/**
 * Inisial dari nama lengkap untuk avatar.
 */
export function getInisial(nama: string): string {
  return nama
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/**
 * Konversi URL berkas R2 ke proxy lokal agar tidak kena SSL Privacy Error browser.
 */
export function getProxyUrl(url: string | null | undefined): string {
  if (!url) return "#";
  if (url.includes(".r2.dev/")) {
    return `/api/file?url=${encodeURIComponent(url)}`;
  }
  return url;
}
