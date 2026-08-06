import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json([], { status: 403 });
  const layanan = await prisma.layanan.findMany({ include: { unitKerja: { select: { nama: true } } }, orderBy: { namaLayanan: "asc" } });
  const aktif = layanan.filter(l => !l.dihapus);
  return NextResponse.json(aktif.map(l => ({ 
    id: l.id, 
    namaLayanan: l.namaLayanan, 
    unitKerja: l.unitKerja, 
    unitKerjaId: l.unitKerjaId, 
    aktif: l.aktif, 
    aksesTamu: l.aksesTamu,
    wajibLampiranOutput: l.wajibLampiranOutput,
    prioritas: l.prioritas,
    strukturFormulir: l.strukturFormulir 
  })));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const body = await req.json();
  if (!body.namaLayanan || !body.unitKerjaId) return NextResponse.json({ error: "Field wajib diisi" }, { status: 400 });
  const layanan = await prisma.layanan.create({ 
    data: { 
      namaLayanan: body.namaLayanan, 
      unitKerjaId: body.unitKerjaId, 
      aksesTamu: body.aksesTamu || false,
      wajibLampiranOutput: body.wajibLampiranOutput ?? false,
      prioritas: body.prioritas || "SEDANG",
      strukturFormulir: body.strukturFormulir || [] 
    } 
  });
  return NextResponse.json({ id: layanan.id });
}
