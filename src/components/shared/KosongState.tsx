import { FileQuestion } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";
import { cn } from "@/lib/utils";

interface KosongStateProps {
  icon?: React.ReactNode;
  judul: string;
  deskripsi?: string;
  aksiLabel?: string;
  aksiHref?: string;
  onAksi?: () => void;
  className?: string;
}

export function KosongState({
  icon,
  judul,
  deskripsi,
  aksiLabel,
  aksiHref,
  onAksi,
  className,
}: KosongStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center py-16 px-4 text-center animate-fade-in",
        className
      )}
    >
      <div className="flex h-20 w-20 items-center justify-center rounded-2xl bg-[var(--muted)] mb-6">
        {icon || <FileQuestion className="h-10 w-10 text-[var(--muted-foreground)]" />}
      </div>
      <h3 className="text-lg font-semibold text-[var(--foreground)] mb-2 font-[family-name:var(--font-heading)]">
        {judul}
      </h3>
      {deskripsi && (
        <p className="text-sm text-[var(--muted-foreground)] max-w-sm mb-6">
          {deskripsi}
        </p>
      )}
      {aksiLabel && aksiHref && (
        <Button asChild>
          <Link href={aksiHref}>{aksiLabel}</Link>
        </Button>
      )}
      {aksiLabel && onAksi && !aksiHref && (
        <Button onClick={onAksi}>{aksiLabel}</Button>
      )}
    </div>
  );
}
