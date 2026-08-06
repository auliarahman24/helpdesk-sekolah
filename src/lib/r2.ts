/**
 * =======================================================
 * FITUR INTI: INTEGRASI PENYIMPANAN BERKAS (CLOUDFLARE R2)
 * =======================================================
 * Mengatur inisialisasi Client S3 untuk terhubung ke Cloudflare R2
 * guna menangani unggahan berkas persyaratan mahasiswa & dokumen output operator.
 * 
 * Lokasi file: src/lib/r2.ts
 */

import { S3Client } from "@aws-sdk/client-s3";

/**
 * Cloudflare R2 Client — S3-compatible Object Storage.
 *
 * Cloudflare R2 menggunakan API yang kompatibel dengan Amazon S3,
 * sehingga kita dapat menggunakan AWS SDK secara langsung.
 * Endpoint menggunakan Account ID, bukan region.
 */
export const r2Client = new S3Client({
  region: "auto",
  endpoint: `https://${process.env.R2_ACCOUNT_ID}.r2.cloudflarestorage.com`,
  credentials: {
    accessKeyId: process.env.R2_ACCESS_KEY_ID!,
    secretAccessKey: process.env.R2_SECRET_ACCESS_KEY!,
  },
});

export const R2_BUCKET = process.env.R2_BUCKET_NAME!;
export const R2_PUBLIC_URL = process.env.R2_PUBLIC_URL!;
