import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";

/**
 * GET /api/notifikasi/count
 * Endpoint ringan untuk polling badge counter.
 * Hanya mengembalikan angka unread — tanpa payload berat.
 * Digunakan oleh SWR dengan refreshInterval 30 detik.
 */
export async function GET() {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ belumDibaca: 0 });
  }

  let targetUserId = session.user.id;
  if (session.user.nomorInduk) {
    const activeUser = await prisma.pengguna.findFirst({
      where: { nomorInduk: session.user.nomorInduk },
      select: { id: true },
    });
    if (activeUser) {
      targetUserId = activeUser.id;
    }
  }

  const belumDibaca = await prisma.notifikasi.count({
    where: { penggunaId: targetUserId, dibaca: false },
  });

  return NextResponse.json({ belumDibaca });
}
