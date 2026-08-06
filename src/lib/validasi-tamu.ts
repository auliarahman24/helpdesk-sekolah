import { z } from "zod/v4";

/**
 * Regex & Validasi Kontak Tamu Publik
 * Digunakan bersama di Client (pengaduan/page.tsx) dan Server (api/tiket/tamu/route.ts)
 */

// ── Regex Patterns ──────────────────────────────────
const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const REGEX_WA = /^(08|628)\d{8,11}$/;

// ── Zod Schemas ─────────────────────────────────────

export const kontakTamuSchema = z.discriminatedUnion("tipeKontak", [
  z.object({
    tipeKontak: z.literal("email"),
    kontak: z.string().regex(REGEX_EMAIL, "Format email tidak valid (contoh: nama@domain.com)"),
  }),
  z.object({
    tipeKontak: z.literal("whatsapp"),
    kontak: z.string().regex(REGEX_WA, "Format WhatsApp tidak valid (contoh: 08123456789 atau 6281234567890)"),
  }),
]);

export const tiketTamuSchema = z.object({
  layananId: z.string().min(1, "Layanan wajib dipilih"),
  namaTamu: z.string().min(2, "Nama minimal 2 karakter").max(100, "Nama terlalu panjang"),
  tipeKontak: z.enum(["email", "whatsapp"]),
  kontakTamu: z.string().min(1, "Kontak wajib diisi"),
  pinTamu: z.string().regex(/^\d{6}$/, "PIN harus tepat 6 digit angka"),
  dataDinamis: z.record(z.string(), z.unknown()).optional(),
}).refine(
  (data) => {
    if (data.tipeKontak === "email") return REGEX_EMAIL.test(data.kontakTamu);
    if (data.tipeKontak === "whatsapp") return REGEX_WA.test(data.kontakTamu);
    return false;
  },
  { message: "Format kontak tidak sesuai dengan tipe yang dipilih", path: ["kontakTamu"] }
);

// ── Tipe hasil validasi ─────────────────────────────
export type TiketTamuInput = z.infer<typeof tiketTamuSchema>;
