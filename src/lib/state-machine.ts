import { StatusTiket, Peran } from "@/lib/enums";

type PeranAtauSistem = Peran | "sistem" | "tamu";

/**
 * State machine transisi status tiket — ITIL v4 compliant.
 * Setiap status memiliki map ke status tujuan beserta role yang diizinkan.
 */
const TRANSISI: Record<
  StatusTiket,
  Partial<Record<StatusTiket, PeranAtauSistem[]>>
> = {
  MASUK: {
    DIPROSES: ["operator", "administrator"],
    DIBATALKAN: ["operator", "administrator", "pengguna", "tamu"],
  },
  DIPROSES: {
    MENUNGGU_KONFIRMASI: ["operator", "administrator"],
    TERTUNDA: ["operator", "administrator"],
    DIBATALKAN: ["operator", "administrator"],
  },
  TERTUNDA: {
    DIPROSES: ["operator", "administrator"],
    MENUNGGU_KONFIRMASI: ["operator", "administrator"],
    DIBATALKAN: ["operator", "administrator"],
  },
  MENUNGGU_KONFIRMASI: {
    DITUTUP: ["pengguna", "tamu", "sistem"],
    KOMPLAIN: ["pengguna", "tamu"],
  },
  KOMPLAIN: {
    DIPROSES: ["operator", "administrator"],
    TERTUNDA: ["operator", "administrator"],
    DIBATALKAN: ["operator", "administrator"],
  },
  DIBATALKAN: {},
  DITUTUP: {},
};

/**
 * Cek apakah transisi dari status A ke B diizinkan untuk role tertentu.
 */
export function bisaTransisi(
  dari: StatusTiket,
  ke: StatusTiket,
  peran: PeranAtauSistem
): boolean {
  return !!TRANSISI[dari]?.[ke]?.includes(peran);
}

/**
 * Mendapatkan daftar status tujuan yang tersedia dari status saat ini untuk role tertentu.
 */
export function transisiTersedia(
  dari: StatusTiket,
  peran: PeranAtauSistem
): StatusTiket[] {
  const t = TRANSISI[dari] || {};
  return Object.entries(t)
    .filter(([, roles]) => roles?.includes(peran))
    .map(([status]) => status as StatusTiket);
}

/**
 * Label UI untuk status tiket.
 */
export const LABEL_STATUS: Record<StatusTiket, string> = {
  MASUK: "Masuk",
  DIPROSES: "Diproses",
  TERTUNDA: "Tertunda",
  MENUNGGU_KONFIRMASI: "Menunggu Konfirmasi",
  KOMPLAIN: "Komplain",
  DIBATALKAN: "Dibatalkan",
  DITUTUP: "Ditutup",
};

/**
 * Warna badge per status.
 */
export const WARNA_STATUS: Record<
  StatusTiket,
  { bg: string; text: string; dot: string }
> = {
  MASUK: {
    bg: "bg-blue-100 dark:bg-blue-900/30",
    text: "text-blue-700 dark:text-blue-300",
    dot: "bg-blue-500",
  },
  DIPROSES: {
    bg: "bg-indigo-100 dark:bg-indigo-900/30",
    text: "text-indigo-700 dark:text-indigo-300",
    dot: "bg-indigo-500",
  },
  TERTUNDA: {
    bg: "bg-orange-100 dark:bg-orange-900/30",
    text: "text-orange-700 dark:text-orange-300",
    dot: "bg-orange-500",
  },
  MENUNGGU_KONFIRMASI: {
    bg: "bg-emerald-100 dark:bg-emerald-900/30",
    text: "text-emerald-700 dark:text-emerald-300",
    dot: "bg-emerald-500",
  },
  KOMPLAIN: {
    bg: "bg-red-100 dark:bg-red-900/30",
    text: "text-red-700 dark:text-red-300",
    dot: "bg-red-500",
  },
  DIBATALKAN: {
    bg: "bg-gray-100 dark:bg-gray-800/50",
    text: "text-gray-600 dark:text-gray-400",
    dot: "bg-gray-400",
  },
  DITUTUP: {
    bg: "bg-green-100 dark:bg-green-900/30",
    text: "text-green-700 dark:text-green-300",
    dot: "bg-green-600",
  },
};
