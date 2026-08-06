import { prisma } from "@/lib/prisma";
import TransparansiContainer from "./TransparansiContainer";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Papan Transparansi Layanan",
  description: "Pantau status pengaduan dan transparansi layanan sekolah secara real-time.",
};

export default async function TransparansiPage() {
  // Ambil unit kerja aktif untuk dropdown filter
  const unitKerjaList = await prisma.unitKerja.findMany({
    select: { nama: true }
  });

  // Ambil statistik tiket publik ada
  const [totalTiket, tiketDiproses, tiketSelesai] = await Promise.all([
    prisma.tiket.count({ where: { sembunyikanDariPublik: false } }),
    prisma.tiket.count({ where: { sembunyikanDariPublik: false, status: "DIPROSES" } }),
    prisma.tiket.count({ where: { sembunyikanDariPublik: false, status: { in: ["MENUNGGU_KONFIRMASI", "DITUTUP"] } } }),
  ]);

  // Ambil 10 tiket pertama terurut terbaru
  const initialTickets = await prisma.tiket.findMany({
    where: { sembunyikanDariPublik: false },
    orderBy: [{ dibuat: "desc" }, { nomorTiket: "desc" }],
    take: 10,
    select: {
      nomorTiket: true,
      namaLayanan: true,
      namaUnitKerja: true,
      status: true,
      penggunaNama: true,
      dibuat: true,
    },
  });

  const serializedTickets = initialTickets.map(t => ({
    ...t,
    dibuat: t.dibuat.toISOString(),
  }));

  const stats = {
    total: totalTiket,
    diproses: tiketDiproses,
    selesai: tiketSelesai,
  };

  const units = unitKerjaList.map((u) => u.nama);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 font-sans selection:bg-brand-500 selection:text-white pb-16">
      <TransparansiContainer 
        initialTickets={serializedTickets} 
        units={units} 
        stats={stats} 
      />
    </div>
  );
}
