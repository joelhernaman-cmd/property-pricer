import type { PropertyStatus } from "@/types/property";
import { cn } from "@/lib/utils";

type StatusBadgeProps = {
  status: PropertyStatus;
  className?: string;
};

const STATUS_STYLES: Record<
  PropertyStatus,
  {
    label: string;
    className: string;
    dotClassName: string;
  }
> = {
  open: {
    label: "Open",
    className: "border-sky-300/20 bg-sky-300/10 text-sky-100",
    dotClassName: "bg-sky-300",
  },
  locked: {
    label: "Locked",
    className: "border-amber-300/20 bg-amber-300/10 text-amber-100",
    dotClassName: "bg-amber-300",
  },
  sold: {
    label: "Sold",
    className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
    dotClassName: "bg-emerald-400",
  },
  withdrawn: {
    label: "Withdrawn",
    className: "border-rose-400/20 bg-rose-400/10 text-rose-100",
    dotClassName: "bg-rose-400",
  },
  unresolved: {
    label: "Unresolved",
    className: "border-white/10 bg-white/5 text-slate-200",
    dotClassName: "bg-slate-400",
  },
};

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];

  return (
    <span
      className={cn(
        "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-[0.22em] uppercase",
        style.className,
        className,
      )}
    >
      <span className={cn("h-2 w-2 rounded-full", style.dotClassName)} />
      {style.label}
    </span>
  );
}
