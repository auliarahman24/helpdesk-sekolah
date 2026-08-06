import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await req.json();
    const nama = body.nama?.trim();
    if (!nama) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

    const exists = await prisma.unitKerja.findFirst({
      where: { nama: { equals: nama, mode: "insensitive" }, id: { not: id } }
    });
    if (exists) return NextResponse.json({ error: "Unit kerja sudah ada" }, { status: 409 });

    await prisma.unitKerja.update({ where: { id }, data: { nama } });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: "Gagal mengupdate unit kerja" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    // Hard Block Data Governance
    const activeTicketsCount = await prisma.tiket.count({
      where: { 
        unitKerjaId: id,
        status: { in: ["MASUK", "DIPROSES", "MENUNGGU_KONFIRMASI"] }
      }
    });

    const activeOperatorsCount = await prisma.pengguna.count({
      where: {
        unitKerjaId: id,
        peran: "operator",
        OR: [{ dihapus: { isSet: false } }, { dihapus: null }]
      }
    });

    if (activeTicketsCount > 0 || activeOperatorsCount > 0) {
      return NextResponse.json({ 
        error: `Gagal menonaktifkan: Unit ini masih memiliki ${activeTicketsCount} tiket aktif dan ${activeOperatorsCount} operator aktif. Harap pindahkan atau selesaikan terlebih dahulu.` 
      }, { status: 400 });
    }

    await prisma.unitKerja.update({ where: { id }, data: { dihapus: new Date(), dihapusOleh: session.user.nomorInduk } });
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ error: "Gagal menonaktifkan unit kerja" }, { status: 500 });
  }
}
