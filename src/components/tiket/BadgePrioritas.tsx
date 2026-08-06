import { Prioritas } from "@/lib/enums";
import { LABEL_PRIORITAS, WARNA_PRIORITAS, cn } from "@/lib/utils";
import { AlertTriangle, ArrowDown, ArrowUp, Flame } from "lucide-react";

const IKON_PRIORITAS: Record<Prioritas, React.ComponentType<{ className?: string }>> = {
  RENDAH: ArrowDown,
  SEDANG: ArrowUp,
  TINGGI: AlertTriangle,
  KRITIS: Flame,
};

interface BadgePrioritasProps {
  prioritas: Prioritas;
  className?: string;
  showIcon?: boolean;
}

export function BadgePrioritas({
  prioritas,
  className,
  showIcon = true,
}: BadgePrioritasProps) {
  const warna = WARNA_PRIORITAS[prioritas];
  const label = LABEL_PRIORITAS[prioritas];
  const Icon = IKON_PRIORITAS[prioritas];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        warna.bg,
        warna.text,
        className
      )}
    >
      {showIcon && <Icon className="h-3 w-3" />}
      {label}
    </span>
  );
}
