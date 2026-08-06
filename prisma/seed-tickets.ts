// prisma/seed-tickets.ts — Ticket generation helper with strictly School Operating Hours (07:30 - 16:00 WIB)
import bcrypt from "bcryptjs";

/**
 * Generate tanggal realistis pada JAM KERJA SEKOLAH (07:30 s/d 16:00 WIB).
 * Bebas dari jam malam/dini hari (21:00 s/d 05:00) dan akhir pekan.
 */
function randSchoolDate(daysAgoStart: number, daysAgoEnd = 0): Date {
  const daysAgo = daysAgoStart === daysAgoEnd 
    ? daysAgoStart 
    : daysAgoEnd + Math.floor(Math.random() * (daysAgoStart - daysAgoEnd + 1));

  const d = new Date();
  d.setDate(d.getDate() - daysAgo);

  // Hindari akhir pekan (Sabtu=6, Minggu=0) -> mundurkan ke Jumat
  if (d.getDay() === 0) d.setDate(d.getDate() - 2);
  if (d.getDay() === 6) d.setDate(d.getDate() - 1);

  // Jam sekolah: 07:30 s/d 15:30 (WIB)
  const hour = 7 + Math.floor(Math.random() * 9); // 7 s/d 15
  const minute = hour === 7 ? 30 + Math.floor(Math.random() * 30) : Math.floor(Math.random() * 60);
  const second = Math.floor(Math.random() * 60);

  d.setHours(hour, minute, second, 0);
  return d;
}

function pick<T>(arr: T[]): T {
  return arr[Math.floor(Math.random() * arr.length)];
}

function genNomor(i: number) {
  return `TKT-${String(new Date().getFullYear()).slice(2)}${String(new Date().getMonth() + 1).padStart(2, "0")}${String(i).padStart(4, "0")}`;
}

function getOutputDocumentForService(namaLayanan: string, operatorNama: string, date: Date) {
  const isSarpras = namaLayanan.toLowerCase().includes("fasilitas");
  const url = isSarpras
    ? "https://pub-3f7ae09a441c4db090b598ec7b606d9c.r2.dev/uploads/output/demo/foto-perbaikan-fasilitas.jpg"
    : "https://pub-3f7ae09a441c4db090b598ec7b606d9c.r2.dev/uploads/output/demo/surat-keterangan-aktif.pdf";

  let fileName = "Surat_Keterangan_Siswa_Aktif_Terbit.pdf";
  let mimeType = "application/pdf";

  if (namaLayanan.includes("Legalisir")) {
    fileName = "Dokumen_Ijazah_Terlegalisir_Stempel.pdf";
  } else if (namaLayanan.includes("Surat Keterangan")) {
    fileName = "Surat_Keterangan_Siswa_Aktif_Terbit.pdf";
  } else if (namaLayanan.includes("SPP")) {
    fileName = "Kwitansi_Verifikasi_Pembayaran_SPP_Lunas.pdf";
  } else if (namaLayanan.includes("Perbaikan Nilai")) {
    fileName = "Berita_Acara_Perbaikan_Nilai_Erapor.pdf";
  } else if (namaLayanan.includes("Izin")) {
    fileName = "Surat_Persetujuan_Izin_Sekolah_Disetujui.pdf";
  } else if (namaLayanan.includes("Konseling")) {
    fileName = "Jadwal_&_Ringkasan_Sesi_Konseling_BK.pdf";
  } else if (namaLayanan.includes("Reset Password")) {
    fileName = "Tanda_Terima_Reset_Akun_BelajarID.pdf";
  } else if (namaLayanan.includes("Fasilitas")) {
    fileName = "Foto_Bukti_Perbaikan_Fasilitas_Selesai.jpg";
    mimeType = "image/jpeg";
  }

  return [
    {
      url,
      namaFile: fileName,
      mimeType,
      ukuranBytes: mimeType === "image/jpeg" ? 245120 : 678901,
      diunggahOleh: operatorNama,
      diunggahPada: date.toISOString(),
    },
  ];
}

function buildRiwayat(flow: string[], start: Date, pelapor: string, operator: string, lampiranOutput?: any[]) {
  const notes: Record<string, string> = {
    MASUK: "Tiket pengaduan sekolah berhasil diajukan.",
    DIPROSES: "Sedang ditangani oleh operator unit kerja sekolah.",
    TERTUNDA: "Menunggu verifikasi berkas/informasi tambahan.",
    MENUNGGU_KONFIRMASI: "Pekerjaan selesai, berkas/dokumen hasil layanan telah diunggah oleh operator.",
    DITUTUP: "Permohonan telah disetujui dan tiket ditutup oleh siswa.",
    KOMPLAIN: "Pelapor mengajukan komplain atas hasil penanganan.",
    DIBATALKAN: "Tiket dibatalkan.",
  };

  const r: any[] = [];
  let currDate = new Date(start.getTime());

  for (let i = 0; i < flow.length; i++) {
    const s = flow[i];

    if (i > 0) {
      // Jeda jam kerja antar status (1-3 jam)
      const hoursToAdd = 1 + Math.floor(Math.random() * 3);
      currDate = new Date(currDate.getTime() + hoursToAdd * 3600000);

      // Jika melebihi jam 16:00 sore, pindahkan ke esok hari jam 08:15 pagi
      if (currDate.getHours() >= 16 || currDate.getHours() < 7) {
        currDate.setDate(currDate.getDate() + 1);
        currDate.setHours(8, 15 + Math.floor(Math.random() * 30), 0, 0);
      }
      // Hindari weekend
      if (currDate.getDay() === 6) currDate.setDate(currDate.getDate() + 2);
      if (currDate.getDay() === 0) currDate.setDate(currDate.getDate() + 1);
    }

    const t = new Date(currDate.getTime());
    const oleh = s === "MASUK" || s === "DITUTUP" || s === "KOMPLAIN" ? pelapor : operator;
    
    let entryLampiran = undefined;
    if ((s === "MENUNGGU_KONFIRMASI" || (s === "DITUTUP" && !flow.includes("MENUNGGU_KONFIRMASI"))) && lampiranOutput && lampiranOutput.length > 0) {
      entryLampiran = lampiranOutput;
    }

    r.push({
      status: s,
      tanggal: t.toISOString(),
      oleh,
      catatan: notes[s],
      ...(entryLampiran ? { lampiran: entryLampiran } : {}),
    });
  }
  return r;
}

// ── Realistic answers per service (by layanan index 0-7) ──
const ANSWERS: Record<number, (mhsName: string, nisn: string) => Record<string, any>> = {
  // 0: Legalisir Ijazah & Transkrip (TU)
  0: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["XII IPA 1", "XII IPS 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    tahunLulus: pick(["2023", "2024", "2025"]),
    dokumenDilegalisir: pick(["Ijazah", "Transkrip Nilai", "Ijazah & Transkrip Nilai"]),
    jumlahLembar: pick([5, 10]),
    keperluanLegalisir: pick(["Pendaftaran Perguruan Tinggi", "Melamar Pekerjaan", "Kedinasan/TNI-Polri", "Lainnya"]),
    uploadScanIjazah: "Scan_Ijazah_Asli_Siswa.pdf",
  }),

  // 1: Surat Keterangan Siswa Aktif (TU)
  1: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["XI IPA 1", "XI IPS 1", "XII IPA 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    namaOrangTua: pick(["Hendra Wijaya", "Bambang Hartono", "Siti Aminah", "Rahmat Kartoso"]),
    keperluan: pick(["BPJS", "Tunjangan Orang Tua", "Lomba", "Beasiswa", "Lainnya"]),
    namaInstansiTujuan: pick(["PT PLN (Persero)", "Kantor BPJS Kesehatan", "Panitia OSN 2026", "Dinas Pendidikan"]),
    keteranganTambahan: "Mohon permohonan surat keterangan siswa aktif diterbitkan untuk keperluan tunjangan dinas orang tua.",
  }),

  // 2: Verifikasi Pembayaran SPP (TU)
  2: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["X IPA 1", "XI IPA 1", "XII IPS 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    bulanPembayaran: pick(["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus"]),
    tahunPembayaran: pick(["2025", "2026"]),
    jenisPembayaran: pick(["SPP Bulanan", "Uang Pendaftaran / DWP", "Uang Seragam & Buku", "Uang Kegiatan / Ujian"]),
    nominal: pick([350000, 500000, 750000]),
    tanggalTransfer: "2026-08-01",
    uploadBuktiTransfer: "Bukti_Transfer_Bank_SPP.jpg",
  }),

  // 3: Izin Tidak Masuk Sekolah / Sakit (Akademik)
  3: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["X IPS 1", "XI IPA 1", "XII IPA 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    jenisIzin: pick(["Sakit", "Izin", "Keperluan Keluarga", "Lainnya"]),
    tanggalMulai: "2026-08-04",
    tanggalSelesai: "2026-08-05",
    alasan: pick(["Sakit demam dan flu tinggi.", "Menghadiri acara pernikahan keluarga di luar kota.", "Izin rawat jalan di rumah sakit."]),
    uploadSuratDokterOrtu: "Surat_Keterangan_Dokter.pdf",
  }),

  // 4: Perbaikan Nilai / E-Rapor (Akademik)
  4: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["XI IPA 1", "XII IPA 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    semester: pick(["Semester 1 (Ganjil)", "Semester 2 (Genap)"]),
    tahunAjaran: pick(["2024/2025", "2025/2026"]),
    mataPelajaran: pick(["Matematika", "Bahasa Indonesia", "Bahasa Inggris", "Fisika", "Kimia", "Biologi", "Sejarah", "Ekonomi"]),
    guruMataPelajaran: pick(["Drs. Supriadi", "Siti Aminah, S.Pd", "Ahmad Fauzi, M.Pd"]),
    jenisPermasalahan: pick(["Nilai belum muncul", "Nilai salah", "Mata pelajaran salah", "Akun E-Rapor bermasalah"]),
    penjelasan: "Nilai tugas akhir pada portal E-Rapor belum terinput padahal sudah dikumpulkan tepat waktu ke guru mapel.",
    uploadScreenshot: "Screenshot_Erapor_Bermasalah.png",
  }),

  // 5: Layanan Konseling Siswa (BK)
  5: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["X IPA 1", "XI IPS 1", "XII IPA 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    jenisKonseling: pick(["Akademik", "Pribadi", "Sosial", "Karier"]),
    topikKonseling: pick(["Kesulitan belajar", "Hubungan teman", "Bullying", "Motivasi belajar", "Lainnya"]),
    ceritaSingkat: "Ingin berkonsultasi mengenai peminatan jurusan kuliah serta strategi belajar efektif untuk kelulusan.",
    jadwalDiinginkan: "2026-08-10",
    waktu: pick(["Jam Istirahat Pertama (09.30)", "Jam Istirahat Kedua (12.00)", "Setelah Jam Pulang (14.30)"]),
  }),

  // 6: Reset Password Belajar.id / Google Classroom (IT)
  6: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["X IPA 1", "XI IPA 1", "XII IPS 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    jenisAkun: pick(["Belajar.id", "Google Classroom", "LMS Sekolah"]),
    emailAkun: `${mhsName.toLowerCase().replace(/\s+/g, ".")}@sekolah.belajar.id`,
    usernameAkun: nisn,
    permasalahan: pick(["Lupa Password", "Akun Terkunci", "Tidak Bisa Login", "Email Tidak Aktif"]),
    keterangan: "Lupa kata sandi akun belajar.id setelah mengganti perangkat HP baru.",
  }),

  // 7: Laporan Kerusakan Fasilitas Sekolah (Sarpras)
  7: (mhsName, nisn) => ({
    namaLengkap: mhsName,
    nisn: nisn,
    kelas: pick(["X IPA 1", "XI IPS 1", "XII IPA 1"]),
    nomorHp: pick(["081234567890", "085298761234", "082176543210"]),
    lokasi: pick(["Kelas", "Laboratorium", "Perpustakaan", "Toilet", "Aula", "Kantor", "Lapangan"]),
    ruangan: pick(["Ruang X-IPA-1", "Lab Komputer 2", "Perpustakaan Lt 2", "Toilet Siswa Lantai 1"]),
    jenisFasilitas: pick(["Meja", "Kursi", "LCD Proyektor", "Komputer", "AC", "Lampu", "Pintu", "Jendela", "Internet/WiFi", "Lainnya"]),
    tingkatKerusakan: pick(["Ringan", "Sedang", "Berat"]),
    deskripsiKerusakan: "LCD Proyektor tidak mau menyala dan kabel VGA longgar saat jam pelajaran.",
    uploadFotoKerusakan: "Foto_Kerusakan_Fasilitas.jpg",
  }),
};

export function generateTickets(
  layananList: any[],
  unitKerjaList: any[],
  operatorMap: Record<string, any>,
  siswaList: any[],
) {
  let siswaIdx = 0;
  const tickets: any[] = [];

  // Generate target list of statuses for 120 tickets
  const statusesToGen: string[] = [
    ...Array(50).fill("DITUTUP"),
    ...Array(25).fill("DIPROSES"),
    ...Array(15).fill("MASUK"),
    ...Array(10).fill("MENUNGGU_KONFIRMASI"),
    ...Array(8).fill("TERTUNDA"),
    ...Array(6).fill("DIBATALKAN"),
    ...Array(6).fill("KOMPLAIN")
  ];

  // Shuffle statuses to mix them up naturally
  statusesToGen.sort(() => Math.random() - 0.5);

  for (let i = 0; i < statusesToGen.length; i++) {
    const status = statusesToGen[i];
    const lIdx = i % layananList.length;
    const layanan = layananList[lIdx];
    const unitKerja = unitKerjaList.find((u: any) => u.id === layanan.unitKerjaId);
    const operator = operatorMap[layanan.unitKerjaId];
    const nomorTiket = genNomor(i + 1);

    let createdAt: Date;
    switch (status) {
      case "MASUK":
        createdAt = randSchoolDate(3, 0);
        break;
      case "DIPROSES":
        createdAt = randSchoolDate(7, 0);
        break;
      case "TERTUNDA":
        createdAt = randSchoolDate(10, 1);
        break;
      case "MENUNGGU_KONFIRMASI":
        createdAt = randSchoolDate(12, 1);
        break;
      case "KOMPLAIN":
        createdAt = randSchoolDate(15, 2);
        break;
      case "DITUTUP":
      case "DIBATALKAN":
      default:
        createdAt = randSchoolDate(30, 1);
        break;
    }

    const s = siswaList[siswaIdx % siswaList.length];
    siswaIdx++;
    const penggunaNomorInduk = s.nomorInduk;
    const penggunaNama = s.namaLengkap;

    // Snapshot answers
    const answerGen = ANSWERS[lIdx] || ANSWERS[0];
    const rawAnswers = answerGen(penggunaNama, penggunaNomorInduk);
    const schema = layanan.strukturFormulir as any[];
    const dataDinamis = schema.map((f: any) => ({
      id: f.id,
      label: f.label,
      tipe: f.tipe,
      jawaban: rawAnswers[f.id] !== undefined ? rawAnswers[f.id] : "",
    }));

    // Additional output attachments if MENUNGGU_KONFIRMASI / DITUTUP / KOMPLAIN
    let lampiranOutput: any[] = [];
    if (status === "MENUNGGU_KONFIRMASI" || status === "DITUTUP" || status === "KOMPLAIN") {
      lampiranOutput = getOutputDocumentForService(
        layanan.namaLayanan,
        operator.namaLengkap,
        new Date(createdAt.getTime() + 3600000)
      );
    }

    // Build flow history with embedded operator output attachment
    let flow: string[];
    switch (status) {
      case "DITUTUP":
        flow = ["MASUK", "DIPROSES", "MENUNGGU_KONFIRMASI", "DITUTUP"];
        break;
      case "MENUNGGU_KONFIRMASI":
        flow = ["MASUK", "DIPROSES", "MENUNGGU_KONFIRMASI"];
        break;
      case "KOMPLAIN":
        flow = ["MASUK", "DIPROSES", "MENUNGGU_KONFIRMASI", "KOMPLAIN"];
        break;
      case "TERTUNDA":
        flow = ["MASUK", "DIPROSES", "TERTUNDA"];
        break;
      case "DIBATALKAN":
        flow = ["MASUK", "DIBATALKAN"];
        break;
      case "DIPROSES":
        flow = ["MASUK", "DIPROSES"];
        break;
      case "MASUK":
      default:
        flow = ["MASUK"];
        break;
    }

    const riwayatStatus = buildRiwayat(flow, createdAt, penggunaNama, operator.namaLengkap, lampiranOutput);
    const lastEntry = riwayatStatus[riwayatStatus.length - 1];
    const lastDate = new Date(lastEntry.tanggal);

    const resolvedEntry = riwayatStatus.find(r => r.status === "MENUNGGU_KONFIRMASI" || r.status === "DITUTUP");
    const closedEntry = riwayatStatus.find(r => r.status === "DITUTUP");

    tickets.push({
      nomorTiket,
      unitKerjaId: unitKerja.id,
      namaLayanan: layanan.namaLayanan,
      namaUnitKerja: unitKerja.nama,
      snapshotFormulir: schema,
      penggunaNomorInduk,
      penggunaNama,
      adalahTamu: false,
      namaTamu: null,
      kontakTamu: null,
      pinTamuHash: null,
      status,
      prioritas: layanan.prioritas || "SEDANG",
      dataDinamis,
      penanggungjawabId: status === "MASUK" ? null : operator.id,
      riwayatStatus,
      sembunyikanDariPublik: false,
      lampiranOutput,
      dibuat: createdAt,
      diperbarui: lastDate,
      diselesaikan: resolvedEntry ? new Date(resolvedEntry.tanggal) : null,
      ditutup: closedEntry ? new Date(closedEntry.tanggal) : null,
    });
  }

  return tickets;
}
