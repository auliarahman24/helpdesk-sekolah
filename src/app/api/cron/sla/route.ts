import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { kirimNotifikasi, kirimNotifikasiBatch, getOperatorUnitKerja, getAdminIds } from "@/lib/notifikasi";
import { SLA_HOURS } from "@/lib/sla";

/**
 * SLA Auto-close Cron.
 * Tiket berstatus MENUNGGU_KONFIRMASI yang sudah lebih dari 72 jam tanpa konfirmasi
 * akan otomatis ditutup oleh sistem.
 *
 * Endpoint ini dilindungi oleh CRON_SECRET via header Authorization.
 */
export async function GET(req: NextRequest) {
  // ── 1. Cron Auth Guard ──────────────────────────────
  const cronSecret = process.env.CRON_SECRET;
  if (!cronSecret) {
    console.error("[CRON_SLA] CRON_SECRET tidak dikonfigurasi di .env");
    return NextResponse.json({ error: "Server misconfiguration" }, { status: 500 });
  }

  const authHeader = req.headers.get("authorization");
  if (!authHeader || authHeader !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const batas = new Date(Date.now() - 72 * 60 * 60 * 1000); // 72 jam lalu

    // ── 2. Batch Update (Menggantikan N+1 loop) ───────
    // Tahap 1: Update status secara batch
    const result = await prisma.tiket.updateMany({
      where: {
        status: "MENUNGGU_KONFIRMASI",
        diselesaikan: { lte: batas },
      },
      data: {
        status: "DITUTUP",
        ditutup: new Date(),
        catatanPenyelesaian: "Tiket ditutup otomatis setelah 72 jam tanpa konfirmasi.",
      },
    });

    // Tahap 2: Update riwayatStatus (harus per-dokumen karena append ke JSON array)
    // Hanya jika ada tiket yang di-close
    if (result.count > 0) {
      const tiketYangDitutup = await prisma.tiket.findMany({
        where: {
          status: "DITUTUP",
          ditutup: { gte: new Date(Date.now() - 60000) }, // Ditutup dalam 1 menit terakhir (batch ini)
          catatanPenyelesaian: "Tiket ditutup otomatis setelah 72 jam tanpa konfirmasi.",
        },
        select: { id: true, riwayatStatus: true },
      });

      // Batch riwayat update via $transaction
      await prisma.$transaction(
        tiketYangDitutup.map((tiket) => {
          const riwayatLama = Array.isArray(tiket.riwayatStatus)
            ? (tiket.riwayatStatus as { status: string; tanggal: string; oleh?: string; catatan?: string }[])
            : [];
          const riwayatBaru = [
            ...riwayatLama,
            {
              status: "DITUTUP" as const,
              tanggal: new Date().toISOString(),
              oleh: "Sistem",
              catatan: "Tiket ditutup otomatis setelah 72 jam tanpa konfirmasi.",
            },
          ];
          return prisma.tiket.update({
            where: { id: tiket.id },
            data: { riwayatStatus: JSON.parse(JSON.stringify(riwayatBaru)) },
          });
        })
      );
      // Tahap 3: Kirim notifikasi auto-close ke pelapor
      for (const tiket of tiketYangDitutup) {
        const fullTiket = await prisma.tiket.findUnique({
          where: { id: tiket.id },
          select: { nomorTiket: true, penggunaNomorInduk: true, unitKerjaId: true },
        });
        if (fullTiket?.penggunaNomorInduk) {
          const pelapor = await prisma.pengguna.findFirst({
            where: { nomorInduk: fullTiket.penggunaNomorInduk },
            select: { id: true },
          });
          if (pelapor) {
            await kirimNotifikasi({
              penggunaId: pelapor.id,
              tiketId: tiket.id,
              judul: "Tiket Ditutup Otomatis",
              pesan: `Tiket ${fullTiket.nomorTiket} ditutup otomatis setelah 72 jam tanpa konfirmasi. Buat tiket baru jika masalah belum selesai.`,
              jenisNotifikasi: "INFO",
            }).catch(console.error);
          }
        }
      }
    }

    // ── 3. SLA Warning & Breach Check ─────────────────
    const tiketAktif = await prisma.tiket.findMany({
      where: { status: { in: ["MASUK", "DIPROSES"] } },
      select: {
        id: true, nomorTiket: true, prioritas: true, dibuat: true,
        unitKerjaId: true, namaUnitKerja: true, totalSlaTertunda: true,
      },
    });

    for (const t of tiketAktif) {
      const slaHours = SLA_HOURS[t.prioritas as keyof typeof SLA_HOURS] || 72;
      const slaBatasMs = slaHours * 60 * 60 * 1000;
      const tertundaMs = ((t.totalSlaTertunda as number) || 0) * 60 * 1000;
      const elapsed = Date.now() - new Date(t.dibuat).getTime() - tertundaMs;
      const remaining = slaBatasMs - elapsed;
      const threshold = slaBatasMs * 0.2; // 20% tersisa

      if (remaining <= 0) {
        // SLA Breach → operator + eskalasi admin
        const operatorIds = await getOperatorUnitKerja(t.unitKerjaId);
        await kirimNotifikasiBatch(operatorIds, {
          tiketId: t.id,
          judul: "Batas Waktu Terlewati",
          pesan: `Tiket ${t.nomorTiket} telah melewati batas waktu penanganan. Harap segera ditindaklanjuti.`,
          jenisNotifikasi: "DANGER",
        }).catch(console.error);

        const adminIds = await getAdminIds();
        await kirimNotifikasiBatch(adminIds, {
          tiketId: t.id,
          judul: "Pemberitahuan Batas Waktu Terlewati",
          pesan: `Tiket ${t.nomorTiket} di unit ${t.namaUnitKerja} telah melewati batas waktu penanganan.`,
          jenisNotifikasi: "DANGER",
        }).catch(console.error);
      } else if (remaining <= threshold) {
        // SLA Warning → operator only
        const jamTersisa = Math.max(1, Math.round(remaining / (60 * 60 * 1000)));
        const operatorIds = await getOperatorUnitKerja(t.unitKerjaId);
        await kirimNotifikasiBatch(operatorIds, {
          tiketId: t.id,
          judul: "Peringatan Batas Waktu",
          pesan: `Waktu pengerjaan tiket ${t.nomorTiket} tersisa ${jamTersisa} jam!`,
          jenisNotifikasi: "WARNING",
        }).catch(console.error);
      }
    }

    // ── 4. Pembersihan Notifikasi Lama (>30 hari, sudah dibaca) ──
    const batas30Hari = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const cleanupResult = await prisma.notifikasi.deleteMany({
      where: {
        dibaca: true,
        dibuat: { lte: batas30Hari },
      },
    });
    if (cleanupResult.count > 0) {
      console.log(`[CRON_CLEANUP] Menghapus ${cleanupResult.count} notifikasi lama (>30 hari).`);
    }

    return NextResponse.json({
      message: `Auto-closed ${result.count} tiket, checked ${tiketAktif.length} active tickets for SLA, cleaned ${cleanupResult.count} old notifications`,
      count: result.count,
      cleaned: cleanupResult.count,
    });
  } catch (err) {
    console.error("[CRON_SLA_ERROR]", err);
    return NextResponse.json(
      { error: "Cron execution failed" },
      { status: 500 }
    );
  }
}
