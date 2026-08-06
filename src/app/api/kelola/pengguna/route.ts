import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "10");
  const search = searchParams.get("search") || "";
  const peran = searchParams.get("peran") || "";
  const unitKerjaId = searchParams.get("unitKerjaId") || "";

  const where: any = { 
    OR: [
      { dihapus: { isSet: false } },
      { dihapus: null }
    ]
  };

  if (search) {
    where.AND = [
      {
        OR: [
          { namaLengkap: { contains: search, mode: "insensitive" } },
          { nomorInduk: { contains: search, mode: "insensitive" } },
        ]
      }
    ];
  }

  if (peran) where.peran = peran;
  if (unitKerjaId) where.unitKerjaId = unitKerjaId;

  try {
    const total = await prisma.pengguna.count({ where });
    const pengguna = await prisma.pengguna.findMany({
      where,
      include: { unitKerja: { select: { nama: true } } },
      orderBy: { dibuat: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    });

    return NextResponse.json({
      data: pengguna.map(p => ({
        id: p.id,
        nomorInduk: p.nomorInduk,
        namaLengkap: p.namaLengkap,
        peran: p.peran,
        unitKerja: p.unitKerja,
        unitKerjaId: p.unitKerjaId,
        dibuat: p.dibuat.toISOString()
      })),
      pagination: { total, page, limit, totalPages: Math.ceil(total / limit) }
    });
  } catch (error) {
    return NextResponse.json({ error: "Gagal memuat data pengguna" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const body = await req.json();
  const { nomorInduk, namaLengkap, kataSandi, peran, unitKerjaId } = body;

  if (!nomorInduk || !namaLengkap || !kataSandi || !peran) return NextResponse.json({ error: "Semua field wajib diisi" }, { status: 400 });

  const exists = await prisma.pengguna.findUnique({ where: { nomorInduk } });
  if (exists) return NextResponse.json({ error: "Nomor induk sudah terdaftar" }, { status: 409 });

  const sandiHash = await bcrypt.hash(kataSandi, 10);
  const pengguna = await prisma.pengguna.create({
    data: { nomorInduk, namaLengkap, sandiHash, peran, unitKerjaId: unitKerjaId || null },
  });

  return NextResponse.json({ id: pengguna.id, nomorInduk: pengguna.nomorInduk });
}
