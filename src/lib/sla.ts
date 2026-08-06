/**
 * =======================================================
 * FITUR INTI: SERVICE LEVEL AGREEMENT (SLA) CALCULATION
 * =======================================================
 * File ini mengatur logika perhitungan batas waktu SLA (Service Level Agreement)
 * berdasarkan tingkat prioritas tiket, serta logika kompensasi penundaan (SLA Pause).
 * 
 * Lokasi file: src/lib/sla.ts
 */

import type { Prioritas } from "./enums";

/**
 * Peta Batas Waktu SLA (Service Level Agreement) berdasarkan Prioritas
 * Nilai disimpan dalam satuan JAM.
 */
export const SLA_HOURS: Record<Prioritas, number> = {
  KRITIS: 4,     // 4 Jam
  TINGGI: 24,    // 24 Jam (1 Hari)
  SEDANG: 72,    // 72 Jam (3 Hari)
  RENDAH: 168,   // 168 Jam (7 Hari)
};

/**
 * Fungsi untuk menghitung kapan SLA berakhir berdasarkan waktu masuk tiket
 * @param tanggalDibuat Waktu tiket dibuat (ISO string atau Date)
 * @param prioritas Prioritas tiket
 * @param slaTertundaMenit Total menit tiket berada dalam status TERTUNDA
 * @returns Date objek penanda batas waktu SLA
 */
export function calculateSLADeadline(
  tanggalDibuat: string | Date, 
  prioritas: Prioritas,
  slaTertundaMenit: number = 0
): Date {
  const dibuat = new Date(tanggalDibuat);
  const jamSLA = SLA_HOURS[prioritas] || SLA_HOURS.SEDANG;
  
  // Tambahkan jam SLA dasar
  dibuat.setHours(dibuat.getHours() + jamSLA);
  
  // Tambahkan kompensasi waktu jika tiket pernah ditunda
  if (slaTertundaMenit > 0) {
    dibuat.setMinutes(dibuat.getMinutes() + slaTertundaMenit);
  }
  
  return dibuat;
}

/**
 * Fungsi untuk menghitung dan memformat sisa waktu SLA ke string yang mudah dibaca
 * @param deadline Waktu SLA berakhir (Date)
 * @returns String format "Sisa X Jam" atau "Terlambat X Jam"
 */
export function formatSisaSLA(deadline: Date): { text: string; isTerlambat: boolean; isWarning: boolean } {
  const sekarang = new Date();
  const sisaMs = deadline.getTime() - sekarang.getTime();
  const isTerlambat = sisaMs < 0;
  
  const absMs = Math.abs(sisaMs);
  const jam = Math.floor(absMs / (1000 * 60 * 60));
  const menit = Math.floor((absMs % (1000 * 60 * 60)) / (1000 * 60));
  
  // Format waktu ramah pengguna: Hari + Jam + Menit
  let waktuFormatted = "";
  if (jam >= 24) {
    const hari = Math.floor(jam / 24);
    const sisaJam = jam % 24;
    waktuFormatted = `${hari} hari${sisaJam > 0 ? ` ${sisaJam} jam` : ""}${menit > 0 ? ` ${menit} menit` : ""}`;
  } else if (jam > 0) {
    waktuFormatted = `${jam} jam${menit > 0 ? ` ${menit} menit` : ""}`;
  } else {
    waktuFormatted = `${menit} menit`;
  }
  
  // Warning jika sisa waktu kurang dari 20% dari SLA atau kurang dari 2 jam
  const isWarning = !isTerlambat && jam <= 2;
  
  if (isTerlambat) {
    return { 
      text: `Terlambat ${waktuFormatted}`, 
      isTerlambat: true,
      isWarning: false
    };
  }
  
  return { 
    text: `Sisa ${waktuFormatted}`, 
    isTerlambat: false,
    isWarning
  };
}
