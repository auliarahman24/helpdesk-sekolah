import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const session = await auth();
  if (!session) return NextResponse.json([], { status: 401 });

  const unitKerja = await prisma.unitKerja.findMany({
    where: { OR: [{ dihapus: { isSet: false } }, { dihapus: null }] },
    orderBy: { nama: "asc" },
    include: {
      _count: { select: { layanan: true, pengguna: true } }
    }
  });
  
  return NextResponse.json(unitKerja.map(u => ({ 
    id: u.id, 
    nama: u.nama, 
    _count: u._count,
    dibuat: u.dibuat.toISOString() 
  })));
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const nama = body.nama?.trim();
  if (!nama) return NextResponse.json({ error: "Nama wajib diisi" }, { status: 400 });

  const exists = await prisma.unitKerja.findFirst({ 
    where: { nama: { equals: nama, mode: "insensitive" } } 
  });
  if (exists) return NextResponse.json({ error: "Unit kerja sudah ada" }, { status: 409 });

  const unitKerja = await prisma.unitKerja.create({ data: { nama } });
  return NextResponse.json({ id: unitKerja.id, nama: unitKerja.nama });
}
