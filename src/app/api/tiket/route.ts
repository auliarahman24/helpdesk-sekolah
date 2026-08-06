import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { generateNomorTiket } from "@/lib/utils";
import { SkemaBuatTiket } from "@/lib/validators/tiket";
import { ZodError } from "zod";
import { kirimNotifikasiBatch, getOperatorUnitKerja } from "@/lib/notifikasi";

export async function GET(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });

  const { searchParams } = new URL(req.url);
  const status = searchParams.get("status");
  const page = parseInt(searchParams.get("page") || "1");
  const limit = parseInt(searchParams.get("limit") || "20");
  const skip = (page - 1) * limit;

  try {
    const where: Record<string, unknown> = {};
    if (session.user.peran === "pengguna") { where.penggunaNomorInduk = session.user.nomorInduk; }
    else if (session.user.peran === "operator") { where.unitKerjaId = session.user.unitKerjaId; }
    if (status) { where.status = status; }

    const [tiket, total] = await Promise.all([
      prisma.tiket.findMany({ where, orderBy: { dibuat: "desc" }, skip, take: limit }),
      prisma.tiket.count({ where }),
    ]);

    return NextResponse.json({ tiket: tiket.map(t => ({ ...t, dibuat: t.dibuat.toISOString(), diperbarui: t.diperbarui.toISOString(), diselesaikan: t.diselesaikan?.toISOString() || null, ditutup: t.ditutup?.toISOString() || null })), total, page, totalPages: Math.ceil(total / limit) });
  } catch (err) {
    console.error("[TIKET_GET]", err);
    return NextResponse.json({ error: "Gagal memuat tiket" }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  if (session.user.peran !== "pengguna") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  try {
    // ── 1. Zod Enforcement ────────────────────────────
    const body = await req.json();
    const parsed = SkemaBuatTiket.parse(body);

    // ── 2. Transactional Isolation ────────────────────
    const tiket = await prisma.$transaction(async (tx) => {
      // 2a. Validasi layanan
      const layanan = await tx.layanan.findFirst({
        where: { id: parsed.layananId, aktif: true },
        include: { unitKerja: true },
      });
      if (!layanan) throw new Error("Layanan tidak ditemukan atau tidak aktif");

      // 2b. Validasi pengguna
      const pengguna = await tx.pengguna.findUnique({
        where: { nomorInduk: session.user.nomorInduk },
      });
      if (!pengguna) throw new Error("Pengguna tidak ditemukan");

      // 2c. Generate nomor tiket unik (dengan loop guard)
      const MAX_RETRIES = 5;
      let nomorTiket = "";
      let attempts = 0;

      while (attempts < MAX_RETRIES) {
        nomorTiket = generateNomorTiket();
        const exists = await tx.tiket.findUnique({ where: { nomorTiket } });
        if (!exists) break;
        attempts++;
        if (attempts >= MAX_RETRIES) {
          throw new Error("Gagal menghasilkan nomor tiket unik setelah beberapa percobaan. Silakan coba lagi.");
        }
      }

      // 2d. Transform dataDinamis into Snapshot Architecture format
      // From: { "field_123": "Ruang 301" } 
      // To: [ { id: "field_123", label: "Lokasi", tipe: "text", jawaban: "Ruang 301" } ]
      const formSchema = layanan.strukturFormulir || [];
      const dinamisSnapshot = Array.isArray(formSchema) ? formSchema.map((field: any) => ({
        id: field.id,
        label: field.label,
        tipe: field.tipe,
        jawaban: parsed.dataDinamis?.[field.id] || ""
      })) : [];

      // 2e. Create tiket (atomic)
      return tx.tiket.create({
        data: {
          nomorTiket,
          unitKerjaId: layanan.unitKerjaId,
          namaLayanan: layanan.namaLayanan,
          namaUnitKerja: layanan.unitKerja.nama,
          snapshotFormulir: formSchema,
          penggunaNomorInduk: session.user.nomorInduk,
          penggunaNama: pengguna.namaLengkap,
          status: "MASUK",
          prioritas: layanan.prioritas || "SEDANG",
          dataDinamis: dinamisSnapshot,
          riwayatStatus: [{
            status: "MASUK",
            tanggal: new Date().toISOString(),
            oleh: pengguna.namaLengkap,
            catatan: "Tiket dibuat.",
          }],
        },
      });
    });

    // Trigger notifikasi ke operator unit kerja
    try {
      const operatorIds = await getOperatorUnitKerja(tiket.unitKerjaId);
      console.log("[NOTIF] Operator IDs for unit", tiket.unitKerjaId, ":", operatorIds);
      if (operatorIds.length > 0) {
        await kirimNotifikasiBatch(operatorIds, {
          tiketId: tiket.id,
          judul: "Tiket Baru Masuk",
          pesan: `Tiket baru ${tiket.nomorTiket} (${tiket.namaLayanan}) masuk ke antrean ${tiket.namaUnitKerja}.`,
          jenisNotifikasi: "INFO",
        });
        console.log("[NOTIF] Berhasil kirim notifikasi ke", operatorIds.length, "operator");
      } else {
        console.log("[NOTIF] Tidak ada operator untuk unit", tiket.namaUnitKerja);
      }
    } catch (notifErr) {
      console.error("[NOTIF_ERROR]", notifErr);
    }

    return NextResponse.json({ nomorTiket: tiket.nomorTiket, id: tiket.id });
  } catch (err: unknown) {
    if (err instanceof ZodError) {
      const pesan = (err as ZodError).issues.map((e) => `${e.path.join(".")}: ${e.message}`).join("; ");
      return NextResponse.json({ error: `Validasi gagal: ${pesan}` }, { status: 400 });
    }
    const message = err instanceof Error ? err.message : "Gagal membuat tiket";
    console.error("[TIKET_POST]", err);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
