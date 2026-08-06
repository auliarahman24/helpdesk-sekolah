import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { bisaTransisi, LABEL_STATUS } from "@/lib/state-machine";
import { validasiPemilikTiket } from "@/lib/guards";
import { kirimNotifikasi, kirimNotifikasiBatch, getOperatorUnitKerja, getAdminIds } from "@/lib/notifikasi";

const JUSTIFIKASI_WAJIB: Record<string, { field: string; label: string }> = {
  DIBATALKAN: { field: "alasanPembatalan", label: "Alasan pembatalan" },
  MENUNGGU_KONFIRMASI: { field: "catatanPenyelesaian", label: "Catatan penyelesaian" },
  KOMPLAIN: { field: "alasanKomplain", label: "Alasan komplain" },
  TERTUNDA: { field: "alasanTertunda", label: "Alasan penundaan" },
};

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const tiket = await validasiPemilikTiket(id, session);
    const body = await req.json();
    const { statusBaru, catatan, ambilAlih, lampiranOutput } = body;

    if (ambilAlih && !statusBaru) {
      const pengguna = await prisma.pengguna.findUnique({ where: { nomorInduk: session.user.nomorInduk } });
      if (!pengguna) return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });

      const updated = await prisma.tiket.update({
        where: { id },
        data: { penanggungjawabId: pengguna.id }
      });
      return NextResponse.json({ status: updated.status, nomorTiket: updated.nomorTiket, penanggungjawabId: updated.penanggungjawabId });
    }

    if (!statusBaru) return NextResponse.json({ error: "Status baru wajib diisi" }, { status: 400 });
    if (!bisaTransisi(tiket.status, statusBaru, session.user.peran)) {
      return NextResponse.json(
        { error: `Transisi dari ${tiket.status} ke ${statusBaru} tidak diizinkan untuk role ${session.user.peran}` },
        { status: 403 }
      );
    }

    const justifikasi = JUSTIFIKASI_WAJIB[statusBaru];
    if (justifikasi) {
      const nilaiJustifikasi = body[justifikasi.field] || catatan;
      if (!nilaiJustifikasi || !nilaiJustifikasi.trim()) {
        return NextResponse.json(
          { error: `${justifikasi.label} wajib diisi untuk transisi ke status ini.` },
          { status: 400 }
        );
      }
    }

    // Validasi lampiran wajib berdasarkan konfigurasi layanan
    if (statusBaru === "MENUNGGU_KONFIRMASI") {
      const layananMaster = await prisma.layanan.findFirst({
        where: { namaLayanan: tiket.namaLayanan, unitKerjaId: tiket.unitKerjaId, dihapus: null },
        select: { wajibLampiranOutput: true },
      });
      if (layananMaster?.wajibLampiranOutput && (!Array.isArray(lampiranOutput) || lampiranOutput.length === 0)) {
        return NextResponse.json(
          { error: "Layanan ini mewajibkan pengunggahan minimal 1 berkas lampiran hasil penanganan sebelum tiket dapat diselesaikan." },
          { status: 400 }
        );
      }
    }

    const riwayat = Array.isArray(tiket.riwayatStatus) ? [...(tiket.riwayatStatus as unknown[])] : [];
    const entriRiwayat: Record<string, unknown> = {
      status: statusBaru,
      tanggal: new Date().toISOString(),
      oleh: session.user.name,
      catatan: body[justifikasi?.field || "catatanPenyelesaian"] || catatan || undefined,
    };

    if (statusBaru === "MENUNGGU_KONFIRMASI" && Array.isArray(lampiranOutput) && lampiranOutput.length > 0) {
      entriRiwayat.lampiran = lampiranOutput;
    }

    riwayat.push(entriRiwayat);

    const updateData: Record<string, unknown> = {
      status: statusBaru,
      riwayatStatus: riwayat,
    };

    if (statusBaru === "MENUNGGU_KONFIRMASI") {
      updateData.catatanPenyelesaian = body.catatanPenyelesaian || catatan;
      updateData.diselesaikan = new Date();
      if (Array.isArray(lampiranOutput) && lampiranOutput.length > 0) {
        updateData.lampiranOutput = lampiranOutput.map((f: { url: string; namaFile: string; mimeType: string; ukuranBytes: number }) => ({
          url: f.url,
          namaFile: f.namaFile,
          mimeType: f.mimeType,
          ukuranBytes: f.ukuranBytes,
          diunggahOleh: session.user.name,
          diunggahPada: new Date().toISOString(),
        }));
      }
    }
    if (statusBaru === "KOMPLAIN") {
      updateData.alasanKomplain = body.alasanKomplain || catatan;
    }
    if (statusBaru === "DITUTUP") {
      updateData.catatanPenyelesaian = body.catatanPenyelesaian || catatan || "Dikonfirmasi oleh pelapor.";
      updateData.ditutup = new Date();
    }

    if (statusBaru === "TERTUNDA") {
      updateData.alasanTertunda = body.alasanTertunda || catatan;
      updateData.slaTertundaSejak = new Date();
    }

    if (tiket.status === "TERTUNDA" && statusBaru !== "TERTUNDA") {
      const sejak = tiket.slaTertundaSejak;
      if (sejak) {
        const deltaMs = Date.now() - new Date(sejak as unknown as string).getTime();
        const deltaMenit = Math.max(0, Math.round(deltaMs / 60000));
        const akumulasiSebelumnya = (tiket.totalSlaTertunda as number) || 0;
        updateData.totalSlaTertunda = akumulasiSebelumnya + deltaMenit;
      }
      updateData.slaTertundaSejak = null;
    }

    if (statusBaru === "DIPROSES" && !tiket.penanggungjawabId) {
      const pengguna = await prisma.pengguna.findUnique({ where: { nomorInduk: session.user.nomorInduk } });
      if (pengguna) updateData.penanggungjawabId = pengguna.id;
    }

    const updated = await prisma.tiket.update({ where: { id }, data: updateData });

    const nomorTiketLabel = updated.nomorTiket;
    const statusLabel = LABEL_STATUS[statusBaru as keyof typeof LABEL_STATUS] || statusBaru;

    if (tiket.penggunaNomorInduk) {
      const pelapor = await prisma.pengguna.findFirst({
        where: { nomorInduk: tiket.penggunaNomorInduk },
        select: { id: true },
      });
      if (pelapor) {
        const jenisMap: Record<string, "INFO" | "SUCCESS" | "DANGER" | "WARNING"> = {
          DIPROSES: "INFO",
          TERTUNDA: "WARNING",
          MENUNGGU_KONFIRMASI: "SUCCESS",
          DITUTUP: "SUCCESS",
          DIBATALKAN: "INFO",
        };
        const pesanMap: Record<string, string> = {
          DIPROSES: `Tiket ${nomorTiketLabel} sedang ditangani oleh operator.`,
          TERTUNDA: `Tiket ${nomorTiketLabel} ditunda. Alasan: ${body.alasanTertunda || catatan || "-"}`,
          MENUNGGU_KONFIRMASI: `Operator telah menyelesaikan tiket ${nomorTiketLabel}. Silakan konfirmasi atau ajukan komplain.${Array.isArray(lampiranOutput) && lampiranOutput.length > 0 ? ` (${lampiranOutput.length} dokumen tersedia untuk diunduh)` : ""}`,
          DITUTUP: `Tiket ${nomorTiketLabel} telah ditutup. Terima kasih atas konfirmasi Anda.`,
          DIBATALKAN: `Tiket ${nomorTiketLabel} telah dibatalkan.`,
        };
        if (pesanMap[statusBaru]) {
          kirimNotifikasi({
            penggunaId: pelapor.id,
            tiketId: id,
            judul: `Tiket ${statusLabel}`,
            pesan: pesanMap[statusBaru],
            jenisNotifikasi: jenisMap[statusBaru] || "INFO",
          }).catch(console.error);
        }
      }
    }

    if (statusBaru === "KOMPLAIN") {
      const operatorIds = await getOperatorUnitKerja(tiket.unitKerjaId);
      kirimNotifikasiBatch(operatorIds, {
        tiketId: id,
        judul: "Komplain Masuk",
        pesan: `Pelapor mengajukan komplain pada tiket ${nomorTiketLabel}. Harap ditindaklanjuti segera.`,
        jenisNotifikasi: "DANGER",
      }).catch(console.error);

      const adminIds = await getAdminIds();
      kirimNotifikasiBatch(adminIds, {
        tiketId: id,
        judul: "Pemberitahuan Komplain",
        pesan: `Tiket ${nomorTiketLabel} di unit ${tiket.namaUnitKerja} mendapat komplain dari pelapor.`,
        jenisNotifikasi: "DANGER",
      }).catch(console.error);
    }

    return NextResponse.json({ status: updated.status, nomorTiket: updated.nomorTiket });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan";
    console.error("[TIKET_PATCH]", err);
    const statusCode = message.includes("akses") || message.includes("unit kerja") ? 403 : 500;
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}

export async function GET(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { id } = await params;

  try {
    const tiket = await validasiPemilikTiket(id, session);
    const penanggungjawab = tiket.penanggungjawabId
      ? await prisma.pengguna.findUnique({ where: { id: tiket.penanggungjawabId }, select: { namaLengkap: true, nomorInduk: true } })
      : null;

    // Ambil konfigurasi lampiran dari master layanan
    const layananMaster = await prisma.layanan.findFirst({
      where: { namaLayanan: tiket.namaLayanan, unitKerjaId: tiket.unitKerjaId, dihapus: null },
      select: { wajibLampiranOutput: true },
    });

    return NextResponse.json({
      ...tiket,
      wajibLampiranOutput: layananMaster?.wajibLampiranOutput ?? false,
      dibuat: tiket.dibuat.toISOString(),
      diperbarui: tiket.diperbarui.toISOString(),
      diselesaikan: tiket.diselesaikan?.toISOString() || null,
      ditutup: tiket.ditutup?.toISOString() || null,
      penanggungjawab,
    });
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Terjadi kesalahan";
    console.error("[TIKET_GET_ID]", err);
    const statusCode = message.includes("akses") || message.includes("unit kerja") ? 403
      : message.includes("tidak ditemukan") ? 404 : 500;
    return NextResponse.json({ error: message }, { status: statusCode });
  }
}
