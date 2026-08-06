import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json([], { status: 401 });

  try {
    const layanan = await prisma.layanan.findMany({
      where: { aktif: true },
      include: { unitKerja: { select: { nama: true } } },
      orderBy: { namaLayanan: "asc" },
    });
    return NextResponse.json(layanan.map(l => ({ 
      id: l.id, 
      namaLayanan: l.namaLayanan, 
      namaUnitKerja: l.unitKerja.nama,
      strukturFormulir: l.strukturFormulir
    })));
  } catch {
    return NextResponse.json([], { status: 500 });
  }
}
