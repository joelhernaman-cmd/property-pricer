import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type StatChipTone = "default" | "accent" | "success" | "warning";

type StatChipProps = {
  label: string;
  value?: string | number | null;
  icon?: ReactNode;
  tone?: StatChipTone;
  className?: string;
};

const TONE_STYLES: Record<StatChipTone, string> = {
  default: "border-white/10 bg-white/5 text-slate-200",
  accent: "border-sky-300/20 bg-sky-300/10 text-sky-100",
  success: "border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
  warning: "border-amber-300/20 bg-amber-300/10 text-amber-100",
};

export function StatChip({
  label,
  value,
  icon,
  tone = "default",
  className,
}: StatChipProps) {
  return (
    <div
      className={cn(
        "surface-card-interactive inline-flex items-center gap-3 rounded-2xl border px-3 py-2.5",
        TONE_STYLES[tone],
        className,
      )}
    >
      {icon ? (
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-black/10 text-current">
          {icon}
        </div>
      ) : null}
      <div className="min-w-0">
        {value !== undefined && value !== null ? (
          <div className="font-display text-base font-semibold text-white">
            {value}
          </div>
        ) : null}
        <div className="text-[11px] font-medium tracking-[0.18em] text-current/80 uppercase">
          {label}
        </div>
      </div>
    </div>
  );
}
