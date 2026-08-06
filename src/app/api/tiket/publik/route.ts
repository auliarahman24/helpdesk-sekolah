import { NextResponse, NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";

// Cache untuk request beranda (tanpa parameter filter/pencarian)
let homeCacheData: any = null;
let homeCacheTimestamp = 0;
const CACHE_TTL_MS = 15000; // Cache valid selama 15 detik

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const search = searchParams.get("search") || "";
  const unit = searchParams.get("unit") || "";
  const status = searchParams.get("status") || "";
  const page = parseInt(searchParams.get("page") || "1", 10);
  const limit = parseInt(searchParams.get("limit") || "6", 10);

  // Cek apakah ini kueri default beranda (halaman 1, limit 6, tanpa filter)
  const isHomepageRequest = !search && !unit && !status && page === 1 && limit === 6;

  const now = Date.now();

  // Jika cache beranda masih valid, kembalikan langsung dari memori
  if (isHomepageRequest && homeCacheData && now - homeCacheTimestamp < CACHE_TTL_MS) {
    return NextResponse.json(homeCacheData, {
      headers: {
        "x-cache": "HIT",
      },
    });
  }

  try {
    // Jika request beranda kosong, ambil 6 tiket terbaru
    if (isHomepageRequest || (!search && !unit && !status && searchParams.size === 0)) {
      const tickets = await prisma.tiket.findMany({
        where: { sembunyikanDariPublik: false },
        orderBy: [{ dibuat: "desc" }, { nomorTiket: "desc" }],
        take: 6,
        select: {
          nomorTiket: true,
          namaLayanan: true,
          namaUnitKerja: true,
          status: true,
          penggunaNama: true,
          dibuat: true,
        },
      });

      const responseData = { tickets, total: 6, totalPages: 1 };
      
      // Update cache
      homeCacheData = responseData;
      homeCacheTimestamp = now;

      return NextResponse.json(responseData, {
        headers: {
          "x-cache": "MISS",
        },
      });
    }

    // Kueri dinamis untuk pencarian, filter, dan pagination
    const skip = (page - 1) * limit;

    const whereClause: any = {
      sembunyikanDariPublik: false,
    };

    if (search) {
      whereClause.OR = [
        { nomorTiket: { contains: search, mode: "insensitive" } },
        { namaLayanan: { contains: search, mode: "insensitive" } },
      ];
    }

    if (unit) {
      whereClause.namaUnitKerja = unit;
    }

    if (status) {
      whereClause.status = status;
    }

    // Eksekusi count dan findMany secara paralel
    const [tickets, total] = await Promise.all([
      prisma.tiket.findMany({
        where: whereClause,
        orderBy: [{ dibuat: "desc" }, { nomorTiket: "desc" }],
        skip,
        take: limit,
        select: {
          nomorTiket: true,
          namaLayanan: true,
          namaUnitKerja: true,
          status: true,
          penggunaNama: true,
          dibuat: true,
        },
      }),
      prisma.tiket.count({ where: whereClause }),
    ]);

    const result = {
      tickets,
      total,
      totalPages: Math.ceil(total / limit),
      page,
      limit,
    };

    return NextResponse.json(result, {
      headers: {
        "x-cache": "DYNAMIC",
      },
    });
  } catch (error) {
    console.error("Error fetching public tickets:", error);
    
    // Jika database error tetapi cache beranda ada, gunakan cache sebagai fallback
    if (isHomepageRequest && homeCacheData) {
      return NextResponse.json(homeCacheData, {
        headers: {
          "x-cache": "FALLBACK",
        },
      });
    }
    
    return NextResponse.json(
      { error: "Gagal mengambil data tiket" },
      { status: 500 }
    );
  }
}
