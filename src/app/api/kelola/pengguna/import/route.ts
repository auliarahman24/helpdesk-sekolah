import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import bcrypt from "bcryptjs";

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session || session.user.peran !== "administrator") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    const { data } = await req.json();
    if (!Array.isArray(data) || data.length === 0) {
      return NextResponse.json({ error: "Data CSV kosong atau tidak valid." }, { status: 400 });
    }

    // 1. Validasi Kolom Wajib
    for (let i = 0; i < data.length; i++) {
      const row = data[i];
      if (!row.nomorInduk || !row.namaLengkap) {
        return NextResponse.json({ error: `Baris ${i + 1} tidak valid: Kolom 'nomorInduk' dan 'namaLengkap' wajib diisi.` }, { status: 400 });
      }
    }

    // 2. Cek Duplikasi di Database
    const nomorInduks = data.map(r => r.nomorInduk.toString());
    const existing = await prisma.pengguna.findMany({
      where: { nomorInduk: { in: nomorInduks } },
      select: { nomorInduk: true }
    });

    if (existing.length > 0) {
      const dupes = existing.map(e => e.nomorInduk).slice(0, 5).join(", ");
      return NextResponse.json({ error: `Ditemukan nomor induk yang sudah terdaftar di sistem: ${dupes}${existing.length > 5 ? '...' : ''}. Perbaiki CSV Anda dan coba lagi.` }, { status: 400 });
    }

    // 3. Generate Hashed Passwords & Build Payload
    // Note: bcrypt.hash is CPU intensive. For 2000 users, it takes time. 
    // We execute sequentially to avoid memory spikes, Node will handle it asynchronously.
    const usersToCreate = [];
    for (const row of data) {
      const password = row.nomorInduk.toString();
      const sandiHash = await bcrypt.hash(password, 10);
      usersToCreate.push({
        nomorInduk: row.nomorInduk.toString().trim(),
        namaLengkap: row.namaLengkap.toString().trim(),
        peran: "pengguna" as const,
        sandiHash,
      });
    }

    // 4. Batch Insert
    const result = await prisma.pengguna.createMany({
      data: usersToCreate
    });

    return NextResponse.json({ success: true, count: result.count });
  } catch (error: any) {
    console.error("[CSV_IMPORT_ERROR]", error);
    return NextResponse.json({ error: "Gagal memproses file CSV: " + (error.message || "Unknown Error") }, { status: 500 });
  }
}
