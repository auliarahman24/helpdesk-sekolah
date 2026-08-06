import { z } from "zod";

/**
 * Enum values mirrored from Prisma schema.
 * Defined inline to avoid @prisma/client module resolution issues.
 */
const STATUS_TIKET = [
  "MASUK", "DIPROSES", "TERTUNDA",
  "MENUNGGU_KONFIRMASI", "KOMPLAIN", "DIBATALKAN", "DITUTUP",
] as const;

const PRIORITAS = ["RENDAH", "SEDANG", "TINGGI", "KRITIS"] as const;

/**
 * Tipe skalar aman — menolak objek bersarang, array, dan NoSQL operator ($gt, $ne, dll).
 * Hanya menerima: string, number, boolean, null.
 */
const SkalarAman = z.union([z.string(), z.number(), z.boolean(), z.null()]);

export const SkemaBuatTiket = z.object({
  layananId: z.string().min(1, "Layanan wajib dipilih"),
  dataDinamis: z.record(z.string(), SkalarAman),
  prioritas: z.enum(PRIORITAS).optional().default("SEDANG"),
});

export const SkemaTransisiStatus = z.object({
  tiketId: z.string(),
  statusBaru: z.enum(STATUS_TIKET),
  catatan: z.string().optional(),
});

export type BuatTiketInput = z.infer<typeof SkemaBuatTiket>;
export type TransisiStatusInput = z.infer<typeof SkemaTransisiStatus>;

