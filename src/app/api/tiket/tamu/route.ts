import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { generateNomorTiket } from "@/lib/utils";
import { checkRateLimit, getClientIp, RATE_LIMIT_TAMU } from "@/lib/rate-limit";
import { tiketTamuSchema } from "@/lib/validasi-tamu";

export async function POST(req: NextRequest) {
  // ── Rate Limit: 3 pengajuan per jam per IP ──────────
  const ip = getClientIp(req);
  const rl = checkRateLimit(`tamu:${ip}`, RATE_LIMIT_TAMU);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak pengajuan. Silakan coba lagi dalam 1 jam." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  try {
    const body = await req.json();

    // ── Validasi Zod (Server-Side) ────────────────────
    const parsed = tiketTamuSchema.safeParse(body);
    if (!parsed.success) {
      const firstError = parsed.error.issues[0]?.message || "Data tidak valid";
      return NextResponse.json({ error: firstError }, { status: 400 });
    }

    const { layananId, namaTamu, tipeKontak, kontakTamu, pinTamu, dataDinamis } = parsed.data;

    const layanan = await prisma.layanan.findFirst({
      where: { id: layananId, aktif: true, aksesTamu: true },
      include: { unitKerja: true },
    });
    if (!layanan) {
      return NextResponse.json({ error: "Layanan tidak ditemukan atau tidak tersedia untuk publik" }, { status: 404 });
    }

    const pinHash = await bcrypt.hash(pinTamu, 10);
    let nomorTiket = generateNomorTiket();
    // Ensure unique
    let exists = await prisma.tiket.findUnique({ where: { nomorTiket } });
    while (exists) { nomorTiket = generateNomorTiket(); exists = await prisma.tiket.findUnique({ where: { nomorTiket } }); }

    // Format kontak untuk penyimpanan: sertakan tipe agar operator tahu cara menghubungi
    const kontakFormatted = tipeKontak === "whatsapp" ? `WA: ${kontakTamu}` : `Email: ${kontakTamu}`;

    // ── Transform dataDinamis into Snapshot Architecture format ──
    // From: { "field_123": "Ruang 301" } 
    // To: [ { id: "field_123", label: "Lokasi", tipe: "text", jawaban: "Ruang 301" } ]
    const formSchema = layanan.strukturFormulir || [];
    const dinamisSnapshot = Array.isArray(formSchema) ? (formSchema as any[]).map((field: any) => ({
      id: field.id,
      label: field.label,
      tipe: field.tipe,
      jawaban: dataDinamis?.[field.id] || ""
    })) : [];

    const tiket = await prisma.tiket.create({
      data: {
        nomorTiket,
        unitKerjaId: layanan.unitKerjaId,
        namaLayanan: layanan.namaLayanan,
        namaUnitKerja: layanan.unitKerja.nama,
        snapshotFormulir: formSchema,
        prioritas: (layanan as any).prioritas || "SEDANG",
        penggunaNama: namaTamu,
        adalahTamu: true,
        namaTamu,
        kontakTamu: kontakFormatted,
        pinTamuHash: pinHash,
        status: "MASUK",
        dataDinamis: dinamisSnapshot,
        riwayatStatus: [{ status: "MASUK", tanggal: new Date().toISOString(), oleh: "Sistem", catatan: "Tiket tamu dibuat, menunggu verifikasi operator." }],
      },
    });

    return NextResponse.json({ nomorTiket: tiket.nomorTiket, id: tiket.id });
  } catch (err) {
    console.error("Error creating guest ticket:", err);
    return NextResponse.json({ error: "Gagal membuat tiket" }, { status: 500 });
  }
}
