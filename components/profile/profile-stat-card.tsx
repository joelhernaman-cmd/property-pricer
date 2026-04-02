import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

type ProfileStatCardProps = {
  label: string;
  value: string;
  hint: string;
  icon?: ReactNode;
  tone?: "default" | "accent" | "success";
};

export function ProfileStatCard({
  label,
  value,
  hint,
  icon,
  tone = "default",
}: ProfileStatCardProps) {
  return (
    <article
      className={cn(
        "rounded-[1.6rem] border p-4 sm:p-5",
        tone === "accent"
          ? "border-sky-300/20 bg-sky-300/10"
          : tone === "success"
            ? "border-emerald-400/20 bg-emerald-400/10"
            : "border-white/10 bg-white/5",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.18em] text-slate-400 uppercase">
            {label}
          </p>
          <p className="font-display mt-3 text-3xl font-semibold tracking-tight text-white">
            {value}
          </p>
        </div>
        {icon ? (
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-black/16 text-slate-100">
            {icon}
          </div>
        ) : null}
      </div>
      <p className="mt-3 text-sm leading-6 text-slate-300">{hint}</p>
    </article>
  );
}
