import { NextResponse } from "next/server";
import { PutObjectCommand } from "@aws-sdk/client-s3";
import path from "path";
import { auth } from "@/lib/auth";
import { checkRateLimit, getClientIp, RATE_LIMIT_UPLOAD } from "@/lib/rate-limit";
import { r2Client, R2_BUCKET, R2_PUBLIC_URL } from "@/lib/r2";

// ── Konstanta Keamanan ──────────────────────────────
const MAX_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_EXTENSIONS = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
]);

// Ekstensi yang diblokir absolut (defense-in-depth)
const BLOCKED_EXTENSIONS = new Set([
  ".svg", ".html", ".htm", ".exe", ".bat", ".cmd",
  ".sh", ".php", ".jsp", ".asp", ".aspx", ".js", ".ts",
]);

export async function POST(request: Request) {
  // ── 0. Rate Limit ──────────────────────────────────
  const ip = getClientIp(request);
  const rl = checkRateLimit(`upload:${ip}`, RATE_LIMIT_UPLOAD);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: "Terlalu banyak permintaan. Coba lagi nanti." },
      { status: 429, headers: { "Retry-After": String(Math.ceil(rl.retryAfterMs / 1000)) } }
    );
  }

  // ── 1. Auth Guard ───────────────────────────────────
  const session = await auth();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    // ── 2. Size Limit (Pre-buffer check) ──────────────
    const contentLength = request.headers.get("content-length");
    if (contentLength && parseInt(contentLength, 10) > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: `Ukuran file melebihi batas maksimal (${MAX_SIZE_BYTES / 1024 / 1024}MB)` },
        { status: 413 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file") as File | null;

    // ── 3. Baca konteks & tiketId dari FormData ────────
    // konteks: "input" (lampiran pelapor) | "output" (dokumen hasil operator)
    const konteks = (formData.get("konteks") as string) || "input";
    const tiketId = (formData.get("tiketId") as string) || "misc";

    // Validasi nilai konteks
    if (!["input", "output"].includes(konteks)) {
      return NextResponse.json({ error: "Konteks upload tidak valid." }, { status: 400 });
    }

    // Guard: hanya operator/admin yang boleh upload ke konteks "output"
    if (konteks === "output" && !["operator", "administrator"].includes(session.user.peran)) {
      return NextResponse.json(
        { error: "Hanya operator atau administrator yang dapat mengunggah dokumen output." },
        { status: 403 }
      );
    }

    if (!file) {
      return NextResponse.json({ error: "Tidak ada file yang diterima." }, { status: 400 });
    }

    // Double-check ukuran aktual (content-length bisa dipalsukan)
    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: `Ukuran file melebihi batas maksimal (${MAX_SIZE_BYTES / 1024 / 1024}MB)` },
        { status: 413 }
      );
    }

    // ── 4. MIME Type Validation ────────────────────────
    if (!ALLOWED_MIME_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: `Tipe file "${file.type}" tidak diizinkan. Gunakan: JPG, PNG, WebP, atau PDF.` },
        { status: 415 }
      );
    }

    // ── 5. Extension Whitelist & Path Traversal Fix ────
    // Ambil basename murni (strip path traversal seperti ../../)
    const rawBasename = path.basename(file.name);
    // Ambil ekstensi TERAKHIR saja (mitigasi double extension: evil.html.png → .png)
    const ext = path.extname(rawBasename).toLowerCase();

    if (!ALLOWED_EXTENSIONS.has(ext) || BLOCKED_EXTENSIONS.has(ext)) {
      return NextResponse.json(
        { error: `Ekstensi file "${ext}" tidak diizinkan. Gunakan: .jpg, .png, .webp, atau .pdf.` },
        { status: 415 }
      );
    }

    // Sanitasi nama file: hanya alfanumerik, dash, underscore
    const baseName = path
      .basename(rawBasename, ext)
      .replace(/[^a-zA-Z0-9\-_]/g, "")
      .slice(0, 50); // Batasi panjang nama

    // Guard: jika baseName kosong setelah sanitasi (dot-only filename)
    const safeName = baseName || "file";
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    const finalFilename = `${safeName}-${uniqueSuffix}${ext}`;

    // ── 6. Upload ke Cloudflare R2 dengan path tersegmentasi ──
    // 🔔 FITUR INTI: PROSES TRANSFER BERKAS KE BUCKET CLOUDFLARE R2 OBJECT STORAGE
    // Path: uploads/{konteks}/{tiketId}/{filename}
    // Contoh: uploads/output/abc123/surat-1234567890-123456789.pdf
    const buffer = Buffer.from(await file.arrayBuffer());
    const key = `uploads/${konteks}/${tiketId}/${finalFilename}`;

    await r2Client.send(
      new PutObjectCommand({
        Bucket: R2_BUCKET,
        Key: key,
        Body: buffer,
        ContentType: file.type,
        // Cache file di browser selama 1 tahun (immutable content)
        CacheControl: "public, max-age=31536000, immutable",
      })
    );

    // URL publik dari R2 (melalui custom domain / public bucket)
    const fileUrl = `${R2_PUBLIC_URL}/${key}`;
    return NextResponse.json({
      url: fileUrl,
      namaFile: rawBasename,
      mimeType: file.type,
      ukuranBytes: file.size,
    });
  } catch (error) {
    console.error("[UPLOAD_ERROR]", error);
    return NextResponse.json({ error: "Gagal mengunggah file ke server." }, { status: 500 });
  }
}
