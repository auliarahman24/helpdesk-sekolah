// prisma/upload-dummy-r2.cjs — CommonJS, jalankan dengan: node prisma/upload-dummy-r2.cjs
"use strict";

const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");
const fs = require("fs");
const path = require("path");
require("dotenv").config();

const r2 = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY,
  },
});

const BUCKET = process.env.R2_BUCKET_NAME;
const PUBLIC_URL = process.env.R2_PUBLIC_URL;

const SRC = path.join(process.cwd(), "public", "dokumen-contoh.pdf");

const FILES = [
  { key: "uploads/output/demo/surat-keterangan-aktif.pdf",  label: "Surat Keterangan Mahasiswa Aktif" },
  { key: "uploads/output/demo/surat-keputusan-cuti.pdf",    label: "Surat Keputusan Cuti Akademik"  },
  { key: "uploads/output/demo/hasil-legalisir.pdf",          label: "Hasil Legalisir Dokumen"        },
];

async function main() {
  console.log("🚀 Mengunggah PDF dummy ke Cloudflare R2...\n");

  if (!fs.existsSync(SRC)) {
    console.error("❌ File sumber tidak ditemukan:", SRC);
    process.exit(1);
  }

  const buffer = fs.readFileSync(SRC);
  const urls = [];

  for (const f of FILES) {
    try {
      await r2.send(new PutObjectCommand({
        Bucket: BUCKET,
        Key: f.key,
        Body: buffer,
        ContentType: "application/pdf",
        CacheControl: "public, max-age=31536000, immutable",
      }));
      const url = `${PUBLIC_URL}/${f.key}`;
      urls.push({ label: f.label, url });
      console.log(`  ✅ ${f.label}`);
      console.log(`     ${url}`);
    } catch (err) {
      console.error(`  ❌ Gagal: ${f.label}`, err.message);
    }
  }

  console.log("\n══════════════════════════════════════════");
  console.log("📋 URL untuk dipakai di seed-tickets.ts:");
  console.log("══════════════════════════════════════════");
  for (const u of urls) {
    console.log(`\n// ${u.label}`);
    console.log(`"${u.url}"`);
  }
}

main().catch((e) => { console.error(e); process.exit(1); });
