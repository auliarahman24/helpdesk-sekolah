import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  try {
    // ── Database-Level Aggregation (Zero full-table scan) ──
    const [
      totalTiket,
      totalPengguna,
      totalUnitKerja,
      totalLayanan,
      distribusiStatus,
    ] = await Promise.all([
      // Count absolut — MongoDB menghitung di engine, bukan di Node.js
      prisma.tiket.count(),
      prisma.pengguna.count({ where: { dihapus: null } }),
      prisma.unitKerja.count({ where: { dihapus: null } }),
      prisma.layanan.count({ where: { dihapus: null } }),

      // Group-by status — aggregation di database
      prisma.tiket.groupBy({
        by: ["status"],
        _count: true,
      }),
    ]);

    // Transform groupBy result ke Record<string, number>
    const perStatus: Record<string, number> = {};
    distribusiStatus.forEach((group) => {
      perStatus[group.status] = group._count;
    });

    // Hitung metrik turunan dari distribusi (tanpa query tambahan)
    const STATUS_AKTIF = ["MASUK", "DIPROSES", "TERTUNDA", "KOMPLAIN"];
    const STATUS_SELESAI = ["MENUNGGU_KONFIRMASI", "DITUTUP"];

    const tiketAktif = STATUS_AKTIF.reduce((sum, s) => sum + (perStatus[s] || 0), 0);
    const tiketSelesai = STATUS_SELESAI.reduce((sum, s) => sum + (perStatus[s] || 0), 0);

    return NextResponse.json({
      totalTiket,
      tiketAktif,
      tiketSelesai,
      totalPengguna,
      totalUnitKerja,
      totalLayanan,
      perStatus,
    });
  } catch (err) {
    console.error("[ANALITIK_ERROR]", err);
    return NextResponse.json({ error: "Gagal memuat analitik" }, { status: 500 });
  }
}
