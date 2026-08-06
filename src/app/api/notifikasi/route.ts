import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

/**
 * GET /api/notifikasi
 * Mengambil daftar notifikasi milik user yang sedang login.
 * Query params:
 *   - limit (default: 15)
 * 
 * Response juga menyertakan jumlah unread untuk badge counter.
 */
export async function GET(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(req.url);
  const limit = Math.min(Number(searchParams.get("limit")) || 15, 50);

  const [notifikasi, belumDibaca] = await Promise.all([
    prisma.notifikasi.findMany({
      where: { penggunaId: session.user.id },
      orderBy: { dibuat: "desc" },
      take: limit,
      select: {
        id: true,
        tiketId: true,
        judul: true,
        pesan: true,
        jenisNotifikasi: true,
        dibaca: true,
        dibuat: true,
      },
    }),
    prisma.notifikasi.count({
      where: { penggunaId: session.user.id, dibaca: false },
    }),
  ]);

  // ── Background Cleanup: hapus notifikasi dibaca > 30 hari ──
  // Fire-and-forget agar tidak memperlambat response GET
  const batas30Hari = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  prisma.notifikasi.deleteMany({
    where: {
      penggunaId: session.user.id,
      dibaca: true,
      dibuat: { lte: batas30Hari },
    },
  }).catch((err) => console.error("[NOTIF_CLEANUP]", err));

  return NextResponse.json({ notifikasi, belumDibaca });
}

/**
 * PATCH /api/notifikasi
 * Tandai notifikasi sebagai dibaca.
 * Body:
 *   - id: string (tandai satu) — ATAU —
 *   - semua: true (tandai semua milik user)
 */
export async function PATCH(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (body.semua === true) {
    // Tandai semua notifikasi milik user sebagai dibaca
    await prisma.notifikasi.updateMany({
      where: { penggunaId: session.user.id, dibaca: false },
      data: { dibaca: true },
    });
    return NextResponse.json({ success: true });
  }

  if (body.id) {
    // Tandai satu notifikasi sebagai dibaca (hanya jika milik user)
    await prisma.notifikasi.updateMany({
      where: { id: body.id, penggunaId: session.user.id },
      data: { dibaca: true },
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}

/**
 * DELETE /api/notifikasi
 * Hapus notifikasi.
 * Body:
 *   - id: string (hapus satu notifikasi)  — ATAU —
 *   - semuaDibaca: true (hapus seluruh notifikasi yang sudah dibaca)
 */
export async function DELETE(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();

  if (body.semuaDibaca === true) {
    // Hapus semua notifikasi yang sudah dibaca milik user
    const result = await prisma.notifikasi.deleteMany({
      where: { penggunaId: session.user.id, dibaca: true },
    });
    return NextResponse.json({ success: true, dihapus: result.count });
  }

  if (body.id) {
    // Hapus satu notifikasi (hanya jika milik user)
    await prisma.notifikasi.deleteMany({
      where: { id: body.id, penggunaId: session.user.id },
    });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Bad request" }, { status: 400 });
}
