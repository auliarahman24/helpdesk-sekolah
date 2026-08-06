/**
 * Enum constants mirrored from Prisma schema.
 *
 * These are defined inline to avoid @prisma/client module resolution issues
 * where TypeScript fails to follow the re-export chain:
 *   @prisma/client → .prisma/client/default → ./index
 *
 * Values MUST stay in sync with prisma/schema.prisma.
 */

// ── Peran ──────────────────────────────────────────
export const Peran = {
  administrator: "administrator",
  operator: "operator",
  pengguna: "pengguna",
} as const;
export type Peran = (typeof Peran)[keyof typeof Peran];

// ── StatusTiket ────────────────────────────────────
export const StatusTiket = {
  MASUK: "MASUK",
  DIPROSES: "DIPROSES",
  TERTUNDA: "TERTUNDA",
  MENUNGGU_KONFIRMASI: "MENUNGGU_KONFIRMASI",
  DITUTUP: "DITUTUP",
  KOMPLAIN: "KOMPLAIN",
  DIBATALKAN: "DIBATALKAN",
} as const;
export type StatusTiket = (typeof StatusTiket)[keyof typeof StatusTiket];

// ── Prioritas ──────────────────────────────────────
export const Prioritas = {
  RENDAH: "RENDAH",
  SEDANG: "SEDANG",
  TINGGI: "TINGGI",
  KRITIS: "KRITIS",
} as const;
export type Prioritas = (typeof Prioritas)[keyof typeof Prioritas];

// ── JenisNotifikasi ────────────────────────────────
export const JenisNotifikasi = {
  INFO: "INFO",
  WARNING: "WARNING",
  DANGER: "DANGER",
  SUCCESS: "SUCCESS",
} as const;
export type JenisNotifikasi = (typeof JenisNotifikasi)[keyof typeof JenisNotifikasi];
