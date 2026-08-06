import Link from "next/link";
import { StatusTiket, Prioritas } from "@/lib/enums";
import { BadgeStatus } from "./BadgeStatus";
import { BadgePrioritas } from "./BadgePrioritas";
import { cn } from "@/lib/utils";
import { ClientDate } from "@/components/shared/ClientDate";
import { ArrowRight, User, Building2 } from "lucide-react";

interface KartuTiketProps {
  id: string;
  nomorTiket: string;
  namaLayanan: string;
  namaUnitKerja: string;
  status: StatusTiket;
  prioritas: Prioritas;
  penggunaNama: string;
  dibuat: string;
  className?: string;
  href?: string;
}

export function KartuTiket({
  id,
  nomorTiket,
  namaLayanan,
  namaUnitKerja,
  status,
  prioritas,
  penggunaNama,
  dibuat,
  className,
  href,
}: KartuTiketProps) {
  const content = (
    <div
      className={cn(
        "group rounded-xl border border-[var(--border)] bg-[var(--card)] p-5 transition-all duration-200 hover:shadow-md hover:border-[var(--primary)]/30",
        className
      )}
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div>
          <p className="text-xs font-mono text-[var(--muted-foreground)]">
            {nomorTiket}
          </p>
          <h3 className="text-sm font-semibold text-[var(--foreground)] mt-1 line-clamp-1">
            {namaLayanan}
          </h3>
        </div>
        <BadgeStatus status={status} />
      </div>

      {/* Meta */}
      <div className="flex items-center gap-3 text-xs text-[var(--muted-foreground)] mb-3">
        <span className="flex items-center gap-1">
          <Building2 className="h-3 w-3" />
          {namaUnitKerja}
        </span>
        <BadgePrioritas prioritas={prioritas} />
      </div>

      {/* Footer */}
      <div className="flex items-center justify-between pt-3 border-t border-[var(--border)]">
        <div className="flex items-center gap-2">
          <div className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--muted)]">
            <User className="h-3 w-3 text-[var(--muted-foreground)]" />
          </div>
          <span className="text-xs text-[var(--muted-foreground)]">
            {penggunaNama}
          </span>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-[var(--muted-foreground)]">
            <ClientDate date={dibuat} mode="relatif" />
          </span>
          <ArrowRight className="h-4 w-4 text-[var(--muted-foreground)] group-hover:text-[var(--primary)] transition-colors" />
        </div>
      </div>
    </div>
  );

  if (href) {
    return <Link href={href}>{content}</Link>;
  }

  return content;
}
