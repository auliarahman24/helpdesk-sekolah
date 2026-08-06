import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const body = await req.json();
  const { sandiLama, sandiBaru } = body;

  if (!sandiLama || !sandiBaru) return NextResponse.json({ error: "Semua field wajib diisi" }, { status: 400 });
  if (sandiBaru.length < 6) return NextResponse.json({ error: "Kata sandi baru minimal 6 karakter" }, { status: 400 });

  const pengguna = await prisma.pengguna.findUnique({ where: { nomorInduk: session.user.nomorInduk } });
  if (!pengguna) return NextResponse.json({ error: "Pengguna tidak ditemukan" }, { status: 404 });

  const valid = await bcrypt.compare(sandiLama, pengguna.sandiHash);
  if (!valid) return NextResponse.json({ error: "Kata sandi lama salah" }, { status: 401 });

  const hash = await bcrypt.hash(sandiBaru, 10);
  await prisma.pengguna.update({ where: { id: pengguna.id }, data: { sandiHash: hash } });

  return NextResponse.json({ success: true });
}
