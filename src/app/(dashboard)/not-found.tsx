import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function DashboardNotFound() {
  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center animate-fade-in px-4">
      <div className="h-20 w-20 rounded-full bg-[var(--muted)] flex items-center justify-center">
        <FileQuestion className="h-10 w-10 text-[var(--muted-foreground)]" />
      </div>
      <div>
        <h2 className="text-xl font-bold text-[var(--foreground)]">Halaman Tidak Ditemukan</h2>
        <p className="text-sm text-[var(--muted-foreground)] mt-2 max-w-md">
          Halaman yang Anda cari tidak tersedia atau telah dipindahkan.
        </p>
      </div>
      <Button asChild className="gap-2 font-semibold">
        <Link href="/tiket">
          Kembali ke Beranda
        </Link>
      </Button>
    </div>
  );
}
