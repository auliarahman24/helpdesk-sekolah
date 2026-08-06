import { NextRequest, NextResponse } from "next/server";
import { GetObjectCommand } from "@aws-sdk/client-s3";
import { r2Client, R2_BUCKET } from "@/lib/r2";

export async function GET(req: NextRequest) {
  const urlParam = req.nextUrl.searchParams.get("url");
  if (!urlParam) {
    return NextResponse.json({ error: "URL wajib diisi" }, { status: 400 });
  }

  try {
    // ── 1. Coba ambil berkas langsung dari Cloudflare R2 via S3 SDK ──
    let key = urlParam;
    if (urlParam.startsWith("http://") || urlParam.startsWith("https://")) {
      try {
        const parsed = new URL(urlParam);
        key = decodeURIComponent(parsed.pathname.replace(/^\//, ""));
      } catch {
        // Abaikan jika parsing URL gagal
      }
    }

    try {
      const command = new GetObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
      });

      const r2Res = await r2Client.send(command);
      const contentType = r2Res.ContentType || "application/octet-stream";
      const bytes = await r2Res.Body?.transformToByteArray();

      if (bytes) {
        return new NextResponse(Buffer.from(bytes), {
          status: 200,
          headers: {
            "Content-Type": contentType,
            "Content-Disposition": "inline",
            "Cache-Control": "public, max-age=31536000, immutable",
          },
        });
      }
    } catch (r2Error) {
      console.warn("[FILE_PROXY_S3_WARN] S3 GetObject failed, fallback ke HTTP fetch:", r2Error);
    }

    // ── 2. Fallback: HTTP fetch dengan User-Agent ──
    const fetchRes = await fetch(urlParam, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
      },
    });

    if (!fetchRes.ok) {
      return NextResponse.json({ error: "Gagal mengambil file" }, { status: fetchRes.status });
    }

    const contentType = fetchRes.headers.get("content-type") || "application/octet-stream";
    const arrayBuffer = await fetchRes.arrayBuffer();

    return new NextResponse(Buffer.from(arrayBuffer), {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": "inline",
        "Cache-Control": "public, max-age=3600",
      },
    });
  } catch (err) {
    console.error("[FILE_PROXY_GET_ERROR]", err);
    return NextResponse.json({ error: "Gagal memuat berkas" }, { status: 500 });
  }
}
