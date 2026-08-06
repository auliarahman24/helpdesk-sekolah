import { StatusTiket } from "@/lib/enums";
import { LABEL_STATUS, WARNA_STATUS } from "@/lib/state-machine";
import { cn } from "@/lib/utils";

interface BadgeStatusProps {
  status: StatusTiket;
  className?: string;
  showDot?: boolean;
}

/**
 * Badge status universal — SATU komponen untuk seluruh app.
 */
export function BadgeStatus({
  status,
  className,
  showDot = true,
}: BadgeStatusProps) {
  const warna = WARNA_STATUS[status];
  const label = LABEL_STATUS[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium transition-colors",
        warna.bg,
        warna.text,
        className
      )}
    >
      {showDot && (
        <span
          className={cn("h-1.5 w-1.5 rounded-full", warna.dot)}
          aria-hidden="true"
        />
      )}
      {label}
    </span>
  );
}
