import { PrismaClient } from "@prisma/client";
import bcrypt from "bcryptjs";
import { generateTickets } from "./seed-tickets";
import { generateNotifikasi } from "./seed-notifikasi";

const prisma = new PrismaClient();

// Hash password default untuk semua pengguna demo (pw12345)
const HASH = bcrypt.hashSync("pw12345", 10);

// Structure field umum yang digunakan oleh semua formulir
const FIELD_UMUM = [
  { id: "namaLengkap", label: "Nama Lengkap Siswa", tipe: "text", wajib: true },
  { id: "nisn", label: "NISN / Nomor Induk Siswa", tipe: "text", wajib: true },
  {
    id: "kelas",
    label: "Kelas",
    tipe: "select",
    wajib: true,
    pilihan: ["X IPA 1", "X IPS 1", "XI IPA 1", "XI IPS 1", "XII IPA 1", "XII IPS 1"],
  },
  { id: "nomorHp", label: "Nomor WhatsApp / HP Aktif", tipe: "text", wajib: true },
];

async function main() {
  console.log("🧹 Membersihkan data tiket, notifikasi, dan layanan (Data pengguna dipertahankan)...");
  await prisma.notifikasi.deleteMany();
  await prisma.tiket.deleteMany();
  await prisma.layanan.deleteMany();
  console.log("✅ Data tiket, notifikasi, dan layanan telah dibersihkan.\n");

  // ══════════════════════════════════════════════════════════
  // 1. UNIT KERJA (5 Departemen Sekolah Utama)
  // ══════════════════════════════════════════════════════════
  console.log("🏢 Siapkan 5 Unit Kerja Sekolah...");

  async function getOrCreateUnit(nama: string) {
    let u = await prisma.unitKerja.findFirst({ where: { nama } });
    if (!u) {
      u = await prisma.unitKerja.create({ data: { nama } });
    }
    return u;
  }

  const tu = await getOrCreateUnit("Tata Usaha (TU)");
  const akademik = await getOrCreateUnit("Akademik / Kurikulum");
  const bk = await getOrCreateUnit("Bimbingan Konseling (BK)");
  const it = await getOrCreateUnit("IT & Sistem Informasi");
  const sarpras = await getOrCreateUnit("Sarana Prasarana (Sarpras)");

  console.log(`   ✓ ${tu.nama} (${tu.id})`);
  console.log(`   ✓ ${akademik.nama} (${akademik.id})`);
  console.log(`   ✓ ${bk.nama} (${bk.id})`);
  console.log(`   ✓ ${it.nama} (${it.id})`);
  console.log(`   ✓ ${sarpras.nama} (${sarpras.id})\n`);

  // ══════════════════════════════════════════════════════════
  // 2. PENGGUNA (Memeriksa & Mengupdate Akun Demo tanpa menghapus pengguna lain)
  // ══════════════════════════════════════════════════════════
  console.log("👤 Memeriksa & Mengupdate Akun Pengguna Demo...");

  async function upsertPengguna(nomorInduk: string, namaLengkap: string, peran: "administrator" | "operator" | "pengguna", unitKerjaId?: string) {
    const existing = await prisma.pengguna.findUnique({ where: { nomorInduk } });
    if (existing) {
      return await prisma.pengguna.update({
        where: { nomorInduk },
        data: { namaLengkap, peran, unitKerjaId: unitKerjaId || null },
      });
    } else {
      return await prisma.pengguna.create({
        data: { nomorInduk, namaLengkap, sandiHash: HASH, peran, unitKerjaId: unitKerjaId || null },
      });
    }
  }

  // --- Administrator ---
  const admin = await upsertPengguna("ADMIN001", "Administrator Sekolah", "administrator");
  console.log(`   ✓ Admin: ${admin.namaLengkap}`);

  // --- Operator (1 per Unit - Tanpa Gelar) ---
  const oprTU = await upsertPengguna("OPR001", "Endang Setyowati", "operator", tu.id);
  const oprAkademik = await upsertPengguna("OPR002", "Bambang Supriyadi", "operator", akademik.id);
  const oprBK = await upsertPengguna("OPR003", "Ratna Sari", "operator", bk.id);
  const oprIT = await upsertPengguna("OPR004", "Rahmat Hidayat", "operator", it.id);
  const oprSarpras = await upsertPengguna("OPR005", "Hendra Wijaya", "operator", sarpras.id);

  console.log(`   ✓ Operator TU: ${oprTU.namaLengkap}`);
  console.log(`   ✓ Operator Akademik: ${oprAkademik.namaLengkap}`);
  console.log(`   ✓ Operator BK: ${oprBK.namaLengkap}`);
  console.log(`   ✓ Operator IT: ${oprIT.namaLengkap}`);
  console.log(`   ✓ Operator Sarpras: ${oprSarpras.namaLengkap}`);

  // --- Siswa (5 akun demo, NISN: 202601 - 202605) ---
  const siswaList = [];
  const namaSiswa = [
    "Muhammad Rafli Aditya",
    "Nur Aisyah Putri",
    "Andi Pratama Putra",
    "Dinda Permata Sari",
    "Rizky Maulana Akbar",
  ];
  for (let i = 0; i < 5; i++) {
    const nisn = `20260${i + 1}`;
    const s = await upsertPengguna(nisn, namaSiswa[i], "pengguna");
    siswaList.push(s);
    console.log(`   ✓ Siswa: ${s.namaLengkap} (${nisn})`);
  }

  const totalPenggunaCount = await prisma.pengguna.count();
  console.log(`   ℹ Total Pengguna di Database: ${totalPenggunaCount} (Pengguna yang Anda buat manual tetap utuh!)\n`);

  // ══════════════════════════════════════════════════════════
  // 3. LAYANAN (8 Layanan Sekolah dengan Output Operator Wajib & Opsional)
  // ══════════════════════════════════════════════════════════
  console.log("📋 Membuat 8 Layanan Sekolah & Formulir Dinamis...");

  // ── UNIT 1: TATA USAHA (TU) ──
  const l1 = await prisma.layanan.create({
    data: {
      namaLayanan: "Legalisir Ijazah & Transkrip",
      unitKerjaId: tu.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: true,
      prioritas: "SEDANG",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "tahunLulus", label: "Tahun Lulus", tipe: "select", wajib: true, pilihan: ["2023", "2024", "2025"] },
        { id: "dokumenDilegalisir", label: "Dokumen yang Dilegalisir", tipe: "select", wajib: true, pilihan: ["Ijazah", "Transkrip Nilai", "Ijazah & Transkrip Nilai"] },
        { id: "jumlahLembar", label: "Jumlah Lembar Salinan", tipe: "number", wajib: true },
        { id: "keperluanLegalisir", label: "Keperluan Legalisir", tipe: "select", wajib: true, pilihan: ["Pendaftaran Perguruan Tinggi", "Melamar Pekerjaan", "Kedinasan/TNI-Polri", "Lainnya"] },
        { id: "uploadScanIjazah", label: "Upload Scan Ijazah/Dokumen Asli (.pdf/.jpg)", tipe: "file", wajib: true, maksimalUkuranMB: 5, formatDiterima: [".pdf", ".jpg", ".png"] },
      ],
    },
  });

  const l2 = await prisma.layanan.create({
    data: {
      namaLayanan: "Surat Keterangan Siswa Aktif",
      unitKerjaId: tu.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: true,
      prioritas: "RENDAH",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "namaOrangTua", label: "Nama Lengkap Orang Tua", tipe: "text", wajib: true },
        { id: "keperluan", label: "Keperluan Permohonan", tipe: "select", wajib: true, pilihan: ["BPJS", "Tunjangan Orang Tua", "Lomba", "Beasiswa", "Lainnya"] },
        { id: "namaInstansiTujuan", label: "Nama Instansi Tujuan", tipe: "text", wajib: true },
        { id: "keteranganTambahan", label: "Keterangan Tambahan", tipe: "textarea", wajib: false },
      ],
    },
  });

  const l3 = await prisma.layanan.create({
    data: {
      namaLayanan: "Verifikasi Pembayaran SPP",
      unitKerjaId: tu.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: true,
      prioritas: "TINGGI",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "bulanPembayaran", label: "Bulan Pembayaran", tipe: "select", wajib: true, pilihan: ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"] },
        { id: "tahunPembayaran", label: "Tahun Pembayaran", tipe: "select", wajib: true, pilihan: ["2025", "2026"] },
        { id: "jenisPembayaran", label: "Jenis Pembayaran", tipe: "select", wajib: true, pilihan: ["SPP Bulanan", "Uang Pendaftaran / DWP", "Uang Seragam & Buku", "Uang Kegiatan / Ujian"] },
        { id: "nominal", label: "Nominal Transfer (Rp)", tipe: "number", wajib: true },
        { id: "tanggalTransfer", label: "Tanggal Transfer", tipe: "date", wajib: true },
        { id: "uploadBuktiTransfer", label: "Upload Bukti Transfer (.jpg/.png/.pdf)", tipe: "file", wajib: true, maksimalUkuranMB: 5, formatDiterima: [".jpg", ".png", ".pdf"] },
      ],
    },
  });

  console.log(`   ✓ TU: ${l1.namaLayanan}`);
  console.log(`   ✓ TU: ${l2.namaLayanan}`);
  console.log(`   ✓ TU: ${l3.namaLayanan}`);

  // ── UNIT 2: AKADEMIK / KURIKULUM ──
  const l4 = await prisma.layanan.create({
    data: {
      namaLayanan: "Izin Tidak Masuk Sekolah / Sakit",
      unitKerjaId: akademik.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: false,
      prioritas: "SEDANG",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "jenisIzin", label: "Jenis Permohonan Izin", tipe: "select", wajib: true, pilihan: ["Sakit", "Izin", "Keperluan Keluarga", "Lainnya"] },
        { id: "tanggalMulai", label: "Tanggal Mulai Izin", tipe: "date", wajib: true },
        { id: "tanggalSelesai", label: "Tanggal Selesai Izin", tipe: "date", wajib: true },
        { id: "alasan", label: "Alasan Permohonan Izin", tipe: "textarea", wajib: true },
        { id: "uploadSuratDokterOrtu", label: "Upload Surat Dokter / Surat Orang Tua (Opsional)", tipe: "file", wajib: false, maksimalUkuranMB: 5, formatDiterima: [".jpg", ".png", ".pdf"] },
      ],
    },
  });

  const l5 = await prisma.layanan.create({
    data: {
      namaLayanan: "Perbaikan Nilai / E-Rapor",
      unitKerjaId: akademik.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: true,
      prioritas: "TINGGI",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "semester", label: "Semester", tipe: "select", wajib: true, pilihan: ["Semester 1 (Ganjil)", "Semester 2 (Genap)"] },
        { id: "tahunAjaran", label: "Tahun Ajaran", tipe: "select", wajib: true, pilihan: ["2024/2025", "2025/2026"] },
        { id: "mataPelajaran", label: "Mata Pelajaran", tipe: "select", wajib: true, pilihan: ["Matematika", "Bahasa Indonesia", "Bahasa Inggris", "Fisika", "Kimia", "Biologi", "Sejarah", "Ekonomi"] },
        { id: "guruMataPelajaran", label: "Nama Guru Mata Pelajaran", tipe: "text", wajib: true },
        { id: "jenisPermasalahan", label: "Jenis Permasalahan", tipe: "select", wajib: true, pilihan: ["Nilai belum muncul", "Nilai salah", "Mata pelajaran salah", "Akun E-Rapor bermasalah"] },
        { id: "penjelasan", label: "Penjelasan Rinci Kendala", tipe: "textarea", wajib: true },
        { id: "uploadScreenshot", label: "Upload Screenshot Kendala / Bukti Tugas", tipe: "file", wajib: false, maksimalUkuranMB: 5, formatDiterima: [".jpg", ".png", ".pdf"] },
      ],
    },
  });

  console.log(`   ✓ Akademik: ${l4.namaLayanan}`);
  console.log(`   ✓ Akademik: ${l5.namaLayanan}`);

  // ── UNIT 3: BIMBINGAN KONSELING (BK) ──
  const l6 = await prisma.layanan.create({
    data: {
      namaLayanan: "Layanan Konseling Siswa",
      unitKerjaId: bk.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: false,
      prioritas: "SEDANG",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "jenisKonseling", label: "Jenis Layanan Konseling", tipe: "select", wajib: true, pilihan: ["Akademik", "Pribadi", "Sosial", "Karier"] },
        { id: "topikKonseling", label: "Topik Pembahasan Utama", tipe: "select", wajib: true, pilihan: ["Kesulitan belajar", "Hubungan teman", "Bullying", "Motivasi belajar", "Lainnya"] },
        { id: "ceritaSingkat", label: "Cerita Singkat / Keluhan Siswa", tipe: "textarea", wajib: true },
        { id: "jadwalDiinginkan", label: "Rencana Tanggal Konseling", tipe: "date", wajib: true },
        { id: "waktu", label: "Pilihan Waktu Konseling", tipe: "select", wajib: true, pilihan: ["Jam Istirahat Pertama (09.30)", "Jam Istirahat Kedua (12.00)", "Setelah Jam Pulang (14.30)"] },
      ],
    },
  });

  console.log(`   ✓ BK: ${l6.namaLayanan}`);

  // ── UNIT 4: IT & SISTEM INFORMASI ──
  const l7 = await prisma.layanan.create({
    data: {
      namaLayanan: "Reset Password Belajar.id / Google Classroom",
      unitKerjaId: it.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: false,
      prioritas: "TINGGI",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "jenisAkun", label: "Jenis Platform / Akun", tipe: "select", wajib: true, pilihan: ["Belajar.id", "Google Classroom", "LMS Sekolah"] },
        { id: "emailAkun", label: "Email Akun Terkait", tipe: "text", wajib: true },
        { id: "usernameAkun", label: "Username / ID Pengguna", tipe: "text", wajib: true },
        { id: "permasalahan", label: "Jenis Permasalahan Akun", tipe: "select", wajib: true, pilihan: ["Lupa Password", "Akun Terkunci", "Tidak Bisa Login", "Email Tidak Aktif"] },
        { id: "keterangan", label: "Keterangan Tambahan", tipe: "textarea", wajib: false },
      ],
    },
  });

  console.log(`   ✓ IT: ${l7.namaLayanan}`);

  // ── UNIT 5: SARANA PRASARANA (SARPRAS) ──
  const l8 = await prisma.layanan.create({
    data: {
      namaLayanan: "Laporan Kerusakan Fasilitas Sekolah",
      unitKerjaId: sarpras.id,
      aktif: true,
      aksesTamu: false,
      isPublic: false,
      wajibLampiranOutput: false,
      prioritas: "SEDANG",
      strukturFormulir: [
        ...FIELD_UMUM,
        { id: "lokasi", label: "Area / Lokasi Fasilitas", tipe: "select", wajib: true, pilihan: ["Kelas", "Laboratorium", "Perpustakaan", "Toilet", "Aula", "Kantor", "Lapangan"] },
        { id: "ruangan", label: "Nama Ruangan Khusus", tipe: "text", wajib: true },
        { id: "jenisFasilitas", label: "Jenis Fasilitas Rusak", tipe: "select", wajib: true, pilihan: ["Meja", "Kursi", "LCD Proyektor", "Komputer", "AC", "Lampu", "Pintu", "Jendela", "Internet/WiFi", "Lainnya"] },
        { id: "tingkatKerusakan", label: "Tingkat Kerusakan", tipe: "select", wajib: true, pilihan: ["Ringan", "Sedang", "Berat"] },
        { id: "deskripsiKerusakan", label: "Deskripsi Kerusakan Fasilitas", tipe: "textarea", wajib: true },
        { id: "uploadFotoKerusakan", label: "Upload Foto Kerusakan (.jpg/.png)", tipe: "file", wajib: true, maksimalUkuranMB: 5, formatDiterima: [".jpg", ".jpeg", ".png", ".webp"] },
      ],
    },
  });

  console.log(`   ✓ Sarpras: ${l8.namaLayanan}\n`);

  // ══════════════════════════════════════════════════════════
  // 4. GENERATE TIKET REALISTIS
  // ══════════════════════════════════════════════════════════
  console.log("🎫 Membuat Tiket Realistis (30 Hari Terakhir)...");

  const layananList = [l1, l2, l3, l4, l5, l6, l7, l8];
  const unitKerjaListAll = [tu, akademik, bk, it, sarpras];
  const operatorMap: Record<string, any> = {
    [tu.id]: oprTU,
    [akademik.id]: oprAkademik,
    [bk.id]: oprBK,
    [it.id]: oprIT,
    [sarpras.id]: oprSarpras,
  };

  const ticketData = generateTickets(layananList, unitKerjaListAll, operatorMap, siswaList);

  await prisma.tiket.createMany({ data: ticketData });

  const statusCount: Record<string, number> = {};
  for (const t of ticketData) {
    statusCount[t.status] = (statusCount[t.status] || 0) + 1;
  }

  console.log(`   ✓ ${ticketData.length} tiket berhasil dibuat.`);
  for (const [s, c] of Object.entries(statusCount).sort()) {
    console.log(`     ${s}: ${c} tiket`);
  }

  // ══════════════════════════════════════════════════════════
  // 5. NOTIFIKASI REALISTIS
  // ══════════════════════════════════════════════════════════
  console.log("\n🔔 Membuat Notifikasi Realistis...");

  const allTickets = await prisma.tiket.findMany({
    select: {
      id: true, nomorTiket: true, status: true, unitKerjaId: true,
      namaUnitKerja: true, namaLayanan: true, penggunaNomorInduk: true,
      riwayatStatus: true, prioritas: true, dibuat: true,
      alasanPembatalan: true, alasanKomplain: true, alasanTertunda: true,
    },
  });

  const notifData = generateNotifikasi(allTickets, operatorMap, siswaList, admin.id);

  const tiketIdMap = new Map(allTickets.map(t => [t.nomorTiket, t.id]));
  const notifToInsert = notifData.map(n => {
    const { _tiketNomorRef, ...rest } = n;
    return {
      ...rest,
      tiketId: tiketIdMap.get(_tiketNomorRef) || null,
    };
  });

  await prisma.notifikasi.createMany({ data: notifToInsert });

  const oprIds = [oprTU.id, oprAkademik.id, oprBK.id, oprIT.id, oprSarpras.id];
  const notifPerRole = { operator: 0, siswa: 0, admin: 0 };
  for (const n of notifToInsert) {
    if (n.penggunaId === admin.id) notifPerRole.admin++;
    else if (oprIds.includes(n.penggunaId)) notifPerRole.operator++;
    else notifPerRole.siswa++;
  }
  console.log(`   ✓ ${notifToInsert.length} notifikasi dibuat.`);
  console.log(`     Operator: ${notifPerRole.operator} | Siswa: ${notifPerRole.siswa} | Admin: ${notifPerRole.admin}`);

  const unreadCount = notifToInsert.filter(n => !n.dibaca).length;
  console.log(`     Belum dibaca: ${unreadCount}`);

  // ══════════════════════════════════════════════════════════
  // RINGKASAN FINAL
  // ══════════════════════════════════════════════════════════
  console.log("\n══════════════════════════════════════════════");
  console.log("🎉 SEED LENGKAP SELESAI!");
  console.log("══════════════════════════════════════════════");
  console.log(`   Unit Kerja  : 5 (TU, Akademik, BK, IT, Sarpras)`);
  console.log(`   Pengguna    : ${totalPenggunaCount} akun di database (Data pengguna Anda aman & utuh!)`);
  console.log(`   Layanan     : ${layananList.length}`);
  console.log(`   Tiket       : ${ticketData.length}`);
  console.log(`   Notifikasi  : ${notifToInsert.length} (${unreadCount} belum dibaca)`);
  console.log("══════════════════════════════════════════════\n");
}

main()
  .catch((e) => {
    console.error("❌ Seed gagal:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
