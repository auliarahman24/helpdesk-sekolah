import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { checkRateLimit, getClientIp, RATE_LIMIT_LACAK } from "@/lib/rate-limit";

export async function POST(req: NextRequest) {
  // ── Rate Limit ──────────────────────────────────────
  const ip = getClientIp(req);
  const rl = checkRateLimit(`lacak:${ip}`, RATE_LIMIT_LACAK);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  try {
    const body = await req.json();
    const { nomorTiket, pin } = body;

    if (!nomorTiket || !pin) {
      return NextResponse.json({ error: "Nomor tiket dan PIN wajib diisi" }, { status: 400 });
    }

    const tiket = await prisma.tiket.findUnique({ where: { nomorTiket: nomorTiket.toUpperCase() } });
    if (!tiket || !tiket.adalahTamu || !tiket.pinTamuHash) {
      return NextResponse.json({ error: "Tiket tidak ditemukan atau bukan tiket tamu" }, { status: 404 });
    }

    const pinValid = await bcrypt.compare(pin, tiket.pinTamuHash);
    if (!pinValid) {
      return NextResponse.json({ error: "PIN tidak valid" }, { status: 401 });
    }

    return NextResponse.json({
      nomorTiket: tiket.nomorTiket,
      namaLayanan: tiket.namaLayanan,
      namaUnitKerja: tiket.namaUnitKerja,
      status: tiket.status,
      prioritas: tiket.prioritas,
      penggunaNama: tiket.penggunaNama,
      dibuat: tiket.dibuat.toISOString(),
      riwayatStatus: tiket.riwayatStatus,
      dataDinamis: tiket.dataDinamis,
      snapshotFormulir: tiket.snapshotFormulir,
    });
  } catch (err) {
    console.error("Error tracking ticket:", err);
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 });
  }
}
