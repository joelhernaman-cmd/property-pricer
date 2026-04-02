import type { ReactNode } from "react";
import { Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";

type EmptyStateProps = {
  eyebrow?: string;
  title: string;
  description: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
};

export function EmptyState({
  eyebrow = "Coming next",
  title,
  description,
  icon,
  action,
  className,
}: EmptyStateProps) {
  return (
    <section
      className={cn(
        "surface-card rounded-[1.75rem] p-6 sm:p-8",
        "surface-card-interactive",
        className,
      )}
    >
      <div className="flex flex-col gap-6 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-sky-300/10 text-sky-200">
            {icon ?? <Sparkles className="h-5 w-5" />}
          </div>
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.28em] text-slate-400 uppercase">
              {eyebrow}
            </p>
            <div className="space-y-2">
              <h2 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                {title}
              </h2>
              <p className="max-w-xl text-sm leading-6 text-slate-300 sm:text-[15px]">
                {description}
              </p>
            </div>
          </div>
        </div>
        {action ? <div className="shrink-0">{action}</div> : null}
      </div>
    </section>
  );
}
