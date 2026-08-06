import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await req.json();
    const { namaLengkap, peran, unitKerjaId, kataSandi } = body;

    // Proteksi: Jangan biarkan admin terakhir mengubah perannya sendiri menjadi non-admin
    if (peran && peran !== "administrator") {
      const targetUser = await prisma.pengguna.findUnique({ where: { id } });
      if (targetUser?.peran === "administrator") {
        const adminCount = await prisma.pengguna.count({
          where: { peran: "administrator", OR: [{ dihapus: { isSet: false } }, { dihapus: null }] }
        });
        if (adminCount <= 1) {
          return NextResponse.json({ error: "Aksi ditolak: Sistem harus memiliki minimal 1 Administrator aktif." }, { status: 400 });
        }
      }
    }

    const updateData: Record<string, unknown> = {};
    if (namaLengkap) updateData.namaLengkap = namaLengkap;
    if (peran) updateData.peran = peran;
    if (unitKerjaId !== undefined) updateData.unitKerjaId = unitKerjaId || null;
    if (kataSandi) updateData.sandiHash = await bcrypt.hash(kataSandi, 10);

    await prisma.pengguna.update({ where: { id }, data: updateData });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal mengupdate pengguna" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    // Proteksi: Jangan hapus/nonaktifkan jika dia adalah admin terakhir
    const targetUser = await prisma.pengguna.findUnique({ where: { id } });
    if (targetUser?.peran === "administrator") {
      const adminCount = await prisma.pengguna.count({
        where: { peran: "administrator", OR: [{ dihapus: { isSet: false } }, { dihapus: null }] }
      });
      if (adminCount <= 1) {
        return NextResponse.json({ error: "Aksi ditolak: Anda adalah satu-satunya Administrator. Buat akun admin lain sebelum menonaktifkan akun ini." }, { status: 400 });
      }
    }

    await prisma.pengguna.update({ where: { id }, data: { dihapus: new Date(), dihapusOleh: session.user.nomorInduk } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal menonaktifkan pengguna" }, { status: 500 });
  }
}
