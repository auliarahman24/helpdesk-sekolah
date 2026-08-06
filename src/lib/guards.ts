import { Session } from "next-auth";
import { prisma } from "./prisma";

/**
 * Field yang AMAN untuk dikembalikan ke client.
 * pinTamuHash dan sandiHash TIDAK pernah keluar dari database layer.
 */
const TIKET_SAFE_SELECT = {
  id: true,
  nomorTiket: true,
  unitKerjaId: true,
  namaLayanan: true,
  namaUnitKerja: true,
  snapshotFormulir: true,
  penggunaNomorInduk: true,
  penggunaNama: true,
  adalahTamu: true,
  namaTamu: true,
  kontakTamu: true,
  // pinTamuHash: EXCLUDED — never leaves DB
  status: true,
  prioritas: true,
  dataDinamis: true,
  penanggungjawabId: true,
  riwayatStatus: true,
  sembunyikanDariPublik: true,
  alasanPembatalan: true,
  catatanPenyelesaian: true,
  alasanKomplain: true,
  alasanTertunda: true,
  slaTertundaSejak: true,
  totalSlaTertunda: true,
  lampiran: true,
  dibuat: true,
  diperbarui: true,
  diselesaikan: true,
  ditutup: true,
} as const;

/** Tipe hasil query dengan select aman */
export type TiketSafe = NonNullable<Awaited<ReturnType<typeof validasiPemilikTiket>>>;

/**
 * Validasi kepemilikan tiket — mencegah IDOR.
 * - Pengguna hanya bisa akses tiket sendiri (by nomorInduk).
 * - Operator hanya bisa akses tiket unit kerjanya.
 * - Administrator bisa akses semua.
 *
 * Menggunakan Prisma `select` eksplisit agar field sensitif
 * (pinTamuHash) tidak pernah keluar dari memori database server.
 */
export async function validasiPemilikTiket(
  tiketId: string,
  session: Session
) {
  // Validasi format MongoDB ObjectID (24 karakter heksadesimal)
  if (!/^[0-9a-fA-F]{24}$/.test(tiketId)) {
    throw new Error("Tiket tidak ditemukan");
  }

  const tiket = await prisma.tiket.findUnique({
    where: { id: tiketId },
    select: TIKET_SAFE_SELECT,
  });
  if (!tiket) throw new Error("Tiket tidak ditemukan");

  const peran = session.user.peran;

  if (
    peran === "pengguna" &&
    tiket.penggunaNomorInduk !== session.user.nomorInduk
  ) {
    throw new Error("Anda tidak memiliki akses ke tiket ini");
  }

  if (
    peran === "operator" &&
    tiket.unitKerjaId !== session.user.unitKerjaId
  ) {
    throw new Error("Tiket bukan milik unit kerja Anda");
  }

  return tiket;
}
