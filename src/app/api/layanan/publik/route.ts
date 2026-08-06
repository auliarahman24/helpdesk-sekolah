import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  try {
    const layanan = await prisma.layanan.findMany({
      where: { aktif: true, aksesTamu: true },
      include: { unitKerja: { select: { nama: true } } },
      orderBy: { namaLayanan: "asc" },
    });
    const result = layanan.map((l) => ({
      id: l.id,
      namaLayanan: l.namaLayanan,
      unitKerjaId: l.unitKerjaId,
      namaUnitKerja: l.unitKerja.nama,
      strukturFormulir: l.strukturFormulir,
    }));
    return NextResponse.json(result);
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
