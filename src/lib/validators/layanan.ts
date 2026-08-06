import { z } from "zod";

/**
 * Schema untuk field formulir dinamis.
 */
export const SkemaFieldFormulir = z.object({
  id: z.string(),
  label: z.string().min(1, "Label wajib diisi"),
  tipe: z.enum(["text", "textarea", "select", "checkbox", "date", "file", "number", "email"]),
  wajib: z.boolean().default(false),
  deskripsi: z.string().optional(),
  pilihan: z.array(z.string()).optional(), // Untuk tipe select & checkbox
  maksimalUkuranMB: z.number().optional(),
  formatDiterima: z.array(z.string()).optional(),
  kompresiOtomatis: z.boolean().optional(),
  validasi: z.object({
    min: z.number().optional(),
    max: z.number().optional(),
    maxPanjang: z.number().optional(),
  }).optional(),
});

export const SkemaBuatLayanan = z.object({
  namaLayanan: z.string().min(2, "Nama layanan minimal 2 karakter"),
  unitKerjaId: z.string().min(1, "Unit kerja wajib dipilih"),
  aksesTamu: z.boolean().default(false),
  strukturFormulir: z.array(SkemaFieldFormulir).min(1, "Minimal 1 field formulir"),
});

export const SkemaEditLayanan = z.object({
  namaLayanan: z.string().min(2, "Nama layanan minimal 2 karakter"),
  aksesTamu: z.boolean(),
  aktif: z.boolean(),
  strukturFormulir: z.array(SkemaFieldFormulir).min(1, "Minimal 1 field formulir"),
});

export const SkemaBuatUnitKerja = z.object({
  nama: z.string().min(2, "Nama unit kerja minimal 2 karakter").max(100),
});

export type FieldFormulir = z.infer<typeof SkemaFieldFormulir>;
export type BuatLayananInput = z.infer<typeof SkemaBuatLayanan>;
export type EditLayananInput = z.infer<typeof SkemaEditLayanan>;
export type BuatUnitKerjaInput = z.infer<typeof SkemaBuatUnitKerja>;
