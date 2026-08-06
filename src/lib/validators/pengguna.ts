import { z } from "zod";

/**
 * Enum values mirrored from Prisma schema.
 * Defined inline to avoid @prisma/client module resolution issues.
 */
const PERAN = ["administrator", "operator", "pengguna"] as const;

export const SkemaMasuk = z.object({
  nomorInduk: z
    .string()
    .min(1, "Nomor induk wajib diisi")
    .max(20, "Nomor induk terlalu panjang"),
  kataSandi: z
    .string()
    .min(1, "Kata sandi wajib diisi"),
});

export const SkemaBuatPengguna = z.object({
  nomorInduk: z
    .string()
    .min(3, "Nomor induk minimal 3 karakter")
    .max(20, "Nomor induk maksimal 20 karakter"),
  namaLengkap: z
    .string()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(100, "Nama lengkap terlalu panjang"),
  kataSandi: z
    .string()
    .min(6, "Kata sandi minimal 6 karakter"),
  peran: z.enum(PERAN),
  unitKerjaId: z.string().optional(),
});

export const SkemaEditPengguna = z.object({
  namaLengkap: z
    .string()
    .min(2, "Nama lengkap minimal 2 karakter")
    .max(100, "Nama lengkap terlalu panjang"),
  peran: z.enum(PERAN),
  unitKerjaId: z.string().optional().nullable(),
});

export const SkemaGantiSandi = z
  .object({
    sandiLama: z.string().min(1, "Kata sandi lama wajib diisi"),
    sandiBaru: z.string().min(6, "Kata sandi baru minimal 6 karakter"),
    konfirmasiSandi: z.string().min(1, "Konfirmasi kata sandi wajib diisi"),
  })
  .refine((data) => data.sandiBaru === data.konfirmasiSandi, {
    message: "Konfirmasi kata sandi tidak cocok",
    path: ["konfirmasiSandi"],
  });

export type MasukInput = z.infer<typeof SkemaMasuk>;
export type BuatPenggunaInput = z.infer<typeof SkemaBuatPengguna>;
export type EditPenggunaInput = z.infer<typeof SkemaEditPengguna>;
export type GantiSandiInput = z.infer<typeof SkemaGantiSandi>;

