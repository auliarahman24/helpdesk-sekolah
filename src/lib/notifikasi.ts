/**
 * =======================================================
 * FITUR INTI: SISTEM NOTIFIKASI KUSTOM (NOTIFICATION ENGINE)
 * =======================================================
 * Mengatur pembuatan dan pengiriman notifikasi real-time ke akun
 * pengguna (mahasiswa, operator, admin) saat terjadi transisi status
 * tiket atau peringatan dari cron job SLA.
 * 
 * Lokasi file: src/lib/notifikasi.ts
 */

import { prisma } from "@/lib/prisma";
import type { JenisNotifikasi } from "@/lib/enums";

/**
 * Helper untuk membuat notifikasi.
 * Dipanggil dari API transisi tiket, CRON SLA, dan lainnya.
 */

interface BuatNotifikasiInput {
  penggunaId: string;
  tiketId?: string;
  judul: string;
  pesan: string;
  jenisNotifikasi?: JenisNotifikasi;
}

/**
 * Kirim notifikasi ke satu pengguna.
 */
export async function kirimNotifikasi(input: BuatNotifikasiInput) {
  return prisma.notifikasi.create({
    data: {
      penggunaId: input.penggunaId,
      tiketId: input.tiketId,
      judul: input.judul,
      pesan: input.pesan,
      jenisNotifikasi: input.jenisNotifikasi || "INFO",
    },
  });
}

/**
 * Kirim notifikasi ke banyak pengguna sekaligus (batch).
 * Digunakan untuk notifikasi ke semua operator di satu unit kerja.
 */
export async function kirimNotifikasiBatch(
  penggunaIds: string[],
  data: Omit<BuatNotifikasiInput, "penggunaId">
) {
  if (penggunaIds.length === 0) return;

  return prisma.notifikasi.createMany({
    data: penggunaIds.map((id) => ({
      penggunaId: id,
      tiketId: data.tiketId,
      judul: data.judul,
      pesan: data.pesan,
      jenisNotifikasi: data.jenisNotifikasi || "INFO",
    })),
  });
}

/**
 * Ambil ID semua operator aktif di suatu unit kerja.
 */
export async function getOperatorUnitKerja(unitKerjaId: string): Promise<string[]> {
  const operators = await prisma.pengguna.findMany({
    where: {
      unitKerjaId,
      peran: "operator",
    },
    select: { id: true },
  });
  return operators.map((op) => op.id);
}

/**
 * Ambil ID semua administrator aktif.
 */
export async function getAdminIds(): Promise<string[]> {
  const admins = await prisma.pengguna.findMany({
    where: {
      peran: "administrator",
    },
    select: { id: true },
  });
  return admins.map((a) => a.id);
}
