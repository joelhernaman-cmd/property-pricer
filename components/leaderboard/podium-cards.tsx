import { Crown } from "lucide-react";
import type { WeeklyLeaderboardEntryView } from "@/features/leaderboards/leaderboard-service";
import { cn } from "@/lib/utils";
import { formatPercentage } from "@/lib/utils/numbers";

type PodiumCardsProps = {
  entries: WeeklyLeaderboardEntryView[];
};

export function PodiumCards({ entries }: PodiumCardsProps) {
  return (
    <section className="grid gap-4 md:grid-cols-3">
      {entries.map((entry, index) => (
        <article
          className={cn(
            "surface-card-strong rounded-[1.8rem] p-5",
            index === 0 ? "border-sky-300/25" : "",
            entry.isCurrentUser ? "ring-1 ring-sky-300/25" : "",
          )}
          key={entry.userId}
        >
          <div className="flex items-center justify-between gap-3">
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
              Rank {entry.rank}
            </span>
            {index === 0 ? (
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-sky-300 text-slate-950">
                <Crown className="h-5 w-5" />
              </span>
            ) : null}
          </div>
          <div className="mt-5">
            <p className="text-sm font-medium text-slate-400">
              {entry.displayName}
            </p>
            <p className="font-display mt-2 text-4xl font-semibold tracking-tight text-white">
              {formatPercentage(entry.avgPctToMedian, 2)}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              {entry.qualified
                ? `${entry.submittedCount}/5 submitted`
                : "Not prize-qualified yet"}
            </p>
          </div>
        </article>
      ))}
    </section>
  );
}
