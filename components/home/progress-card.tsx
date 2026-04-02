import { ArrowUpRight, CheckCheck, Hourglass, LayoutList } from "lucide-react";
import { StatChip } from "@/components/shared/stat-chip";

type ProgressCardProps = {
  submittedCount: number;
  totalCount: number;
  remainingCount: number;
  openCount: number;
};

export function ProgressCard({
  submittedCount,
  totalCount,
  remainingCount,
  openCount,
}: ProgressCardProps) {
  return (
    <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">
            Your progress
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
            Keep the streak moving
          </h2>
          <p className="mt-2 text-sm leading-6 text-slate-300">
            Weekly and season rankings become meaningful once reveals are live.
            For now, the goal is simple: finish your week.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <StatChip
            icon={<CheckCheck className="h-4 w-4" />}
            label="Submitted"
            tone="success"
            value={`${submittedCount}/${totalCount || 5}`}
          />
          <StatChip
            icon={<Hourglass className="h-4 w-4" />}
            label="Left to guess"
            tone={remainingCount > 0 ? "warning" : "accent"}
            value={remainingCount}
          />
          <StatChip
            icon={<LayoutList className="h-4 w-4" />}
            label="Open now"
            value={openCount}
          />
          <StatChip
            icon={<ArrowUpRight className="h-4 w-4" />}
            label="Weekly rank"
            value="Pending"
          />
        </div>
      </div>
    </section>
  );
}
