// prisma/seed-notifikasi.ts — Notifikasi Realistis Seed
// Generate notifikasi yang sinkron dengan riwayat tiket & kalimat bahasa Indonesia ramah sekolah

/**
 * Generate notifikasi realistis berdasarkan data tiket seed.
 * Setiap transisi status akan menghasilkan notifikasi yang sesuai.
 */
export function generateNotifikasi(
  tickets: any[],
  operatorMap: Record<string, any>,
  mahasiswaList: any[],
  adminId: string,
) {
  const notifikasi: any[] = [];

  // Helper: cari ID pengguna siswa berdasarkan nomorInduk
  const getMhsId = (nomorInduk: string | null): string | null => {
    if (!nomorInduk) return null;
    const mhs = mahasiswaList.find((m: any) => m.nomorInduk === nomorInduk);
    return mhs?.id || null;
  };

  for (const tiket of tickets) {
    const riwayat = tiket.riwayatStatus as any[];
    const operatorUnit = operatorMap[tiket.unitKerjaId];
    const operatorId = operatorUnit?.id;
    const pelaporId = getMhsId(tiket.penggunaNomorInduk);

    if (!riwayat || riwayat.length === 0) continue;

    for (let i = 0; i < riwayat.length; i++) {
      const entry = riwayat[i];
      const waktu = new Date(entry.tanggal);

      switch (entry.status) {
        // ── MASUK: notif ke operator unit kerja ──
        case "MASUK": {
          if (operatorId) {
            notifikasi.push({
              penggunaId: operatorId,
              tiketId: null, // tiket ID belum ada saat seed, akan di-patch nanti
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Tiket Baru Masuk",
              pesan: `Tiket baru ${tiket.nomorTiket} (${tiket.namaLayanan}) masuk ke antrean ${tiket.namaUnitKerja}.`,
              jenisNotifikasi: "INFO",
              dibaca: true, // tiket lama = sudah dibaca
              dibuat: waktu,
            });
          }
          break;
        }

        // ── DIPROSES: notif ke pelapor ──
        case "DIPROSES": {
          if (pelaporId) {
            notifikasi.push({
              penggunaId: pelaporId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Tiket Sedang Diproses",
              pesan: `Tiket ${tiket.nomorTiket} sedang ditangani oleh operator ${tiket.namaUnitKerja}.`,
              jenisNotifikasi: "INFO",
              dibaca: tiket.status !== "DIPROSES",
              dibuat: waktu,
            });
          }
          break;
        }

        // ── TERTUNDA: notif ke pelapor (warning) ──
        case "TERTUNDA": {
          if (pelaporId) {
            notifikasi.push({
              penggunaId: pelaporId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Tiket Ditunda Sementara",
              pesan: `Tiket ${tiket.nomorTiket} ditunda. Alasan: ${tiket.alasanTertunda || "Menunggu kelengkapan informasi/dokumen."}`,
              jenisNotifikasi: "WARNING",
              dibaca: false,
              dibuat: waktu,
            });
          }
          break;
        }

        // ── MENUNGGU_KONFIRMASI: notif ke pelapor (success) ──
        case "MENUNGGU_KONFIRMASI": {
          if (pelaporId) {
            notifikasi.push({
              penggunaId: pelaporId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Konfirmasi Diperlukan",
              pesan: `Operator telah menyelesaikan tiket ${tiket.nomorTiket}. Silakan konfirmasi atau ajukan komplain.`,
              jenisNotifikasi: "SUCCESS",
              dibaca: tiket.status !== "MENUNGGU_KONFIRMASI",
              dibuat: waktu,
            });
          }
          break;
        }

        // ── DITUTUP: notif ke pelapor ──
        case "DITUTUP": {
          if (pelaporId) {
            notifikasi.push({
              penggunaId: pelaporId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Tiket Selesai",
              pesan: `Tiket ${tiket.nomorTiket} telah ditutup. Terima kasih atas konfirmasi Anda.`,
              jenisNotifikasi: "SUCCESS",
              dibaca: true,
              dibuat: waktu,
            });
          }
          break;
        }

        // ── KOMPLAIN: notif ke operator + admin ──
        case "KOMPLAIN": {
          if (operatorId) {
            notifikasi.push({
              penggunaId: operatorId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Komplain Masuk",
              pesan: `Pelapor mengajukan komplain pada tiket ${tiket.nomorTiket}. Harap ditindaklanjuti segera.`,
              jenisNotifikasi: "DANGER",
              dibaca: false,
              dibuat: waktu,
            });
          }
          // Eskalasi ke admin
          notifikasi.push({
            penggunaId: adminId,
            _tiketNomorRef: tiket.nomorTiket,
            judul: "Pemberitahuan Komplain",
            pesan: `Tiket ${tiket.nomorTiket} di unit ${tiket.namaUnitKerja} mendapat komplain dari pelapor.`,
            jenisNotifikasi: "DANGER",
            dibaca: false,
            dibuat: waktu,
          });
          break;
        }

        // ── DIBATALKAN: notif ke pelapor ──
        case "DIBATALKAN": {
          if (pelaporId) {
            notifikasi.push({
              penggunaId: pelaporId,
              _tiketNomorRef: tiket.nomorTiket,
              judul: "Tiket Dibatalkan",
              pesan: `Tiket ${tiket.nomorTiket} telah dibatalkan. Alasan: ${tiket.alasanPembatalan || "Tiket dibatalkan oleh pengguna."}`,
              jenisNotifikasi: "INFO",
              dibaca: true,
              dibuat: waktu,
            });
          }
          break;
        }
      }
    }

    // ── PENULISAN BATAS WAKTU (Ganti SLA ke Bahasa Indonesia Ramah Sekolah) ──
    if (["MASUK", "DIPROSES"].includes(tiket.status)) {
      const SLA_MAP: Record<string, number> = { KRITIS: 4, TINGGI: 24, SEDANG: 72, RENDAH: 168 };
      const slaHours = SLA_MAP[tiket.prioritas] || 72;
      const slaBatasMs = slaHours * 60 * 60 * 1000;
      const elapsed = Date.now() - new Date(tiket.dibuat).getTime();

      if (elapsed > slaBatasMs) {
        // Melewati Batas Waktu
        if (operatorId) {
          notifikasi.push({
            penggunaId: operatorId,
            _tiketNomorRef: tiket.nomorTiket,
            judul: "Batas Waktu Terlewati",
            pesan: `Tiket ${tiket.nomorTiket} telah melewati batas waktu penanganan (${slaHours} jam). Harap segera ditindaklanjuti.`,
            jenisNotifikasi: "DANGER",
            dibaca: false,
            dibuat: new Date(new Date(tiket.dibuat).getTime() + slaBatasMs + 60000),
          });
        }
        notifikasi.push({
          penggunaId: adminId,
          _tiketNomorRef: tiket.nomorTiket,
          judul: "Pemberitahuan Batas Waktu Terlewati",
          pesan: `Tiket ${tiket.nomorTiket} di unit ${tiket.namaUnitKerja} telah melewati batas waktu penanganan.`,
          jenisNotifikasi: "DANGER",
          dibaca: false,
          dibuat: new Date(new Date(tiket.dibuat).getTime() + slaBatasMs + 60000),
        });
      } else if (elapsed > slaBatasMs * 0.8) {
        // Peringatan Batas Waktu (80% terpakai)
        const jamTersisa = Math.max(1, Math.round((slaBatasMs - elapsed) / (60 * 60 * 1000)));
        if (operatorId) {
          notifikasi.push({
            penggunaId: operatorId,
            _tiketNomorRef: tiket.nomorTiket,
            judul: "Peringatan Batas Waktu",
            pesan: `Waktu pengerjaan tiket ${tiket.nomorTiket} tersisa ${jamTersisa} jam!`,
            jenisNotifikasi: "WARNING",
            dibaca: false,
            dibuat: new Date(Date.now() - jamTersisa * 60 * 60 * 1000),
          });
        }
      }
    }
  }

  return notifikasi;
}
