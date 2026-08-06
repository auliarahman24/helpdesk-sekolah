import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { bisaTransisi } from "@/lib/state-machine";
import { checkRateLimit, getClientIp, RATE_LIMIT_LACAK } from "@/lib/rate-limit";

/**
 * PATCH /api/tiket/lacak/aksi
 * 
 * Endpoint stateless untuk tamu publik melakukan aksi pada tiketnya.
 * Payload: { nomorTiket, pin, aksi: "DITUTUP" | "KOMPLAIN", catatan? }
 * 
 * Keamanan: bcrypt.compare() dijalankan di setiap request karena
 * tamu tidak memiliki session. Role virtual "tamu" digunakan untuk
 * validasi state machine.
 */
export async function PATCH(req: NextRequest) {
  // ── Rate Limit ──────────────────────────────────────
  const ip = getClientIp(req);
  const rl = checkRateLimit(`lacak-aksi:${ip}`, RATE_LIMIT_LACAK);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak percobaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  try {
    const body = await req.json();
    const { nomorTiket, pin, aksi, catatan } = body;

    // ── 1. Validasi Input ─────────────────────────────
    if (!nomorTiket || !pin) {
      return NextResponse.json({ error: "Nomor tiket dan PIN wajib diisi" }, { status: 400 });
    }
    if (!aksi || !["DITUTUP", "KOMPLAIN", "DIBATALKAN"].includes(aksi)) {
      return NextResponse.json({ error: "Aksi harus DITUTUP, KOMPLAIN, atau DIBATALKAN" }, { status: 400 });
    }
    if (aksi === "KOMPLAIN" && (!catatan || !catatan.trim())) {
      return NextResponse.json({ error: "Catatan wajib diisi untuk komplain" }, { status: 400 });
    }
    if (aksi === "DIBATALKAN" && (!catatan || !catatan.trim())) {
      return NextResponse.json({ error: "Alasan pembatalan wajib diisi" }, { status: 400 });
    }

    // ── 2. Cari Tiket & Verifikasi PIN ────────────────
    const tiket = await prisma.tiket.findUnique({
      where: { nomorTiket: nomorTiket.toUpperCase() },
      select: {
        id: true,
        nomorTiket: true,
        status: true,
        adalahTamu: true,
        pinTamuHash: true,  // Hanya digunakan untuk compare, tidak pernah dikirim ke client
        riwayatStatus: true,
        penggunaNama: true,
        totalSlaTertunda: true,
        slaTertundaSejak: true,
        penanggungjawabId: true,
      },
    });

    if (!tiket || !tiket.adalahTamu || !tiket.pinTamuHash) {
      return NextResponse.json({ error: "Tiket tidak ditemukan atau bukan tiket tamu" }, { status: 404 });
    }

    const pinValid = await bcrypt.compare(pin, tiket.pinTamuHash);
    if (!pinValid) {
      return NextResponse.json({ error: "PIN tidak valid" }, { status: 401 });
    }

    // ── 3. Validasi State Machine ─────────────────────
    if (!bisaTransisi(tiket.status, aksi, "tamu")) {
      return NextResponse.json(
        { error: `Transisi dari ${tiket.status} ke ${aksi} tidak diizinkan` },
        { status: 403 }
      );
    }

    // ── 4. Build Riwayat ──────────────────────────────
    const riwayat = Array.isArray(tiket.riwayatStatus) ? [...(tiket.riwayatStatus as unknown[])] : [];
    riwayat.push({
      status: aksi,
      tanggal: new Date().toISOString(),
      _ts: Date.now(),
      oleh: tiket.penggunaNama,
      catatan: catatan?.trim() || (aksi === "DITUTUP" ? "Dikonfirmasi oleh pelapor (tamu publik)." : undefined),
    });

    // ── 5. Build Update Payload ───────────────────────
    const updateData: Record<string, unknown> = {
      status: aksi,
      riwayatStatus: riwayat,
    };

    if (aksi === "DITUTUP") {
      updateData.catatanPenyelesaian = catatan?.trim() || "Dikonfirmasi oleh pelapor (tamu publik).";
      updateData.ditutup = new Date();
    }

    if (aksi === "KOMPLAIN") {
      updateData.alasanKomplain = catatan.trim();
    }

    if (aksi === "DIBATALKAN") {
      updateData.alasanPembatalan = catatan.trim();
      updateData.ditutup = new Date();
    }

    // ── 6. Execute Update ─────────────────────────────
    const updated = await prisma.tiket.update({
      where: { id: tiket.id },
      data: updateData,
    });

    return NextResponse.json({
      status: updated.status,
      nomorTiket: updated.nomorTiket,
      message: aksi === "DITUTUP"
        ? "Tiket berhasil dikonfirmasi dan ditutup."
        : aksi === "DIBATALKAN"
        ? "Permohonan berhasil dibatalkan."
        : "Komplain berhasil dikirim. Tim akan menindaklanjuti.",
    });
  } catch (err) {
    console.error("[LACAK_AKSI_PATCH]", err);
    return NextResponse.json({ error: "Terjadi kesalahan" }, { status: 500 });
  }
}
