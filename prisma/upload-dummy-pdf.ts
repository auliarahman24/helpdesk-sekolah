// prisma/upload-dummy-pdf.ts
// Skrip sekali jalan: upload file PDF dummy ke Cloudflare R2
// Jalankan dengan: npx ts-node --skip-project prisma/upload-dummy-pdf.ts

import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import * as fs from "fs";
import * as path from "path";
import * as dotenv from "dotenv";

dotenv.config();

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME!;
const PUBLIC_URL = process.env.R2_PUBLIC_URL!;

// ── Daftar file yang akan diunggah ─────────────────────
const FILES = [
  {
    localPath: path.join(process.cwd(), "public", "dokumen-contoh.pdf"),
    r2Key: "uploads/output/demo/surat-keterangan-aktif.pdf",
    label: "Surat Keterangan Mahasiswa Aktif",
  },
  {
    localPath: path.join(process.cwd(), "public", "dokumen-contoh.pdf"),
    r2Key: "uploads/output/demo/surat-keputusan-cuti.pdf",
    label: "Surat Keputusan Cuti Akademik",
  },
  {
    localPath: path.join(process.cwd(), "public", "dokumen-contoh.pdf"),
    r2Key: "uploads/output/demo/hasil-legalisir.pdf",
    label: "Hasil Legalisir Dokumen",
  },
];

async function main() {
  console.log("🚀 Mengunggah file PDF dummy ke Cloudflare R2...\n");

  const results: { label: string; url: string }[] = [];

  for (const f of FILES) {
    if (!fs.existsSync(f.localPath)) {
      console.error(`  ❌ File tidak ditemukan: ${f.localPath}`);
      continue;
    }

    const buffer = fs.readFileSync(f.localPath);

    try {
      await r2.send(
        new PutObjectCommand({
          Bucket: BUCKET,
          Key: f.r2Key,
          Body: buffer,
          ContentType: "application/pdf",
          CacheControl: "public, max-age=31536000, immutable",
        })
      );

      const url = `${PUBLIC_URL}/${f.r2Key}`;
      results.push({ label: f.label, url });
      console.log(`  ✅ ${f.label}`);
      console.log(`     → ${url}\n`);
    } catch (err) {
      console.error(`  ❌ Gagal upload ${f.label}:`, err);
    }
  }

  // ── Cetak konstanta untuk dipakai di seed-tickets.ts ──
  console.log("══════════════════════════════════════════════");
  console.log("📋 Salin konstanta ini ke prisma/seed-tickets.ts:");
  console.log("══════════════════════════════════════════════");
  console.log("\nexport const DUMMY_PDF_URLS = {");
  for (const r of results) {
    const key = r.label
      .replace(/[^a-zA-Z ]/g, "")
      .trim()
      .split(" ")
      .map((w, i) => (i === 0 ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1).toLowerCase()))
      .join("");
    console.log(`  ${key}: "${r.url}",`);
  }
  console.log("};");
}

main().catch((e) => {
  console.error("❌ Error:", e);
  process.exit(1);
});
