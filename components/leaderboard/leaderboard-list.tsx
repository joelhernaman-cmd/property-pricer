import { Trophy } from "lucide-react";
import type { WeeklyLeaderboardEntryView } from "@/features/leaderboards/leaderboard-service";
import { cn } from "@/lib/utils";
import { formatPercentage } from "@/lib/utils/numbers";

type LeaderboardListProps = {
  entries: WeeklyLeaderboardEntryView[];
};

export function LeaderboardList({ entries }: LeaderboardListProps) {
  return (
    <section className="surface-card rounded-[1.8rem] p-4 sm:p-5">
      <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
            Weekly standings
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
            Average % to crowd median
          </h2>
        </div>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
          Prize eligible first
        </span>
      </div>

      <div className="mt-4 space-y-3">
        {entries.map((entry) => (
          <article
            className={cn(
              "rounded-[1.4rem] border px-4 py-4 transition sm:px-5",
              entry.isCurrentUser
                ? "border-sky-300/25 bg-sky-300/10"
                : "border-white/10 bg-white/5",
            )}
            key={entry.userId}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-display text-2xl font-semibold tracking-tight text-white">
                    #{entry.rank}
                  </span>
                  <div>
                    <p className="text-base font-semibold text-white">
                      {entry.displayName}
                    </p>
                    <p className="text-xs font-medium tracking-[0.18em] text-slate-500 uppercase">
                      {entry.submittedCount}/5 submitted
                    </p>
                  </div>
                </div>
              </div>

              {entry.qualified ? (
                <span className="inline-flex items-center gap-2 rounded-full border border-emerald-400/25 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-emerald-100 uppercase">
                  <Trophy className="h-3.5 w-3.5" />
                  Qualified
                </span>
              ) : (
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
                  Not qualified
                </span>
              )}
            </div>

            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                  Avg to median
                </p>
                <p className="font-display mt-2 text-xl font-semibold text-white">
                  {formatPercentage(entry.avgPctToMedian, 2)}
                </p>
              </div>
              <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                  Submitted
                </p>
                <p className="font-display mt-2 text-xl font-semibold text-white">
                  {entry.submittedCount}
                </p>
              </div>
              <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                  Status
                </p>
                <p className="mt-2 text-sm font-medium text-slate-200">
                  {entry.qualified ? "Prize live" : "Need 4 of 5"}
                </p>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
