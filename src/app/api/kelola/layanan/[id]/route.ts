import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;

  try {
    const body = await req.json();
    const updateData: Record<string, unknown> = {};
    if (body.namaLayanan) updateData.namaLayanan = body.namaLayanan;
    if (body.unitKerjaId) updateData.unitKerjaId = body.unitKerjaId;
    if (body.aksesTamu !== undefined) updateData.aksesTamu = body.aksesTamu;
    if (body.wajibLampiranOutput !== undefined) updateData.wajibLampiranOutput = body.wajibLampiranOutput;
    if (body.aktif !== undefined) updateData.aktif = body.aktif;
    if (body.prioritas) updateData.prioritas = body.prioritas;
    if (body.strukturFormulir) updateData.strukturFormulir = body.strukturFormulir;

    await prisma.layanan.update({ where: { id }, data: updateData });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("[LAYANAN_PATCH]", error);
    return NextResponse.json({ error: "Gagal mengupdate layanan" }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { id } = await params;
  await prisma.layanan.update({ where: { id }, data: { dihapus: new Date() } });
  return NextResponse.json({ success: true });
}
