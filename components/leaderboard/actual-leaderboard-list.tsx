import { Award, Trophy } from "lucide-react";
import type { ActualLeaderboardEntryView } from "@/features/leaderboards/leaderboard-service";
import { cn } from "@/lib/utils";
import { formatPercentage } from "@/lib/utils/numbers";

type ActualLeaderboardListProps = {
  entries: ActualLeaderboardEntryView[];
};

export function ActualLeaderboardList({ entries }: ActualLeaderboardListProps) {
  const leader = entries[0] ?? null;
  const podium = entries.slice(0, 3);

  return (
    <div className="space-y-6">
      {leader ? (
        <section className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="space-y-3">
              <p className="text-xs font-semibold tracking-[0.3em] text-emerald-300/80 uppercase">
                Actual leader
              </p>
              <div>
                <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                  {leader.displayName}
                </h2>
                <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                  Ranked by average percentage error to actual sold price across
                  resolved sold properties only.
                </p>
              </div>
            </div>

            <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 px-5 py-4 text-emerald-100">
              <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
                <Trophy className="h-4 w-4" />
                Top actual score
              </div>
              <p className="font-display mt-3 text-3xl font-semibold">
                {formatPercentage(leader.avgPctToActual, 2)}
              </p>
            </div>
          </div>
        </section>
      ) : null}

      {podium.length > 0 ? (
        <section className="grid gap-4 md:grid-cols-3">
          {podium.map((entry) => (
            <article
              className={cn(
                "surface-card rounded-[1.75rem] p-5",
                entry.isCurrentUser ? "ring-1 ring-sky-300/25" : "",
              )}
              key={entry.userId}
            >
              <div className="flex items-center justify-between gap-3">
                <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
                  Rank {entry.rank}
                </span>
                <Award className="h-5 w-5 text-amber-200" />
              </div>
              <div className="mt-4">
                <p className="text-sm font-medium text-slate-400">
                  {entry.displayName}
                </p>
                <p className="font-display mt-2 text-4xl font-semibold tracking-tight text-white">
                  {formatPercentage(entry.avgPctToActual, 2)}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {entry.resolvedCount} resolved • {entry.propertyWins} wins
                </p>
              </div>
            </article>
          ))}
        </section>
      ) : null}

      <section className="surface-card rounded-[1.8rem] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
              Actual standings
            </p>
            <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
              Average % to sold
            </h2>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
            Sold properties only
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
                        {entry.propertyWins} property wins
                      </p>
                    </div>
                  </div>
                </div>

                <span
                  className={cn(
                    "rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase",
                    entry.qualified
                      ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100"
                      : "border-white/10 bg-white/5 text-slate-300",
                  )}
                >
                  {entry.qualified ? "Qualified" : "Tracking"}
                </span>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                    Avg to sold
                  </p>
                  <p className="font-display mt-2 text-xl font-semibold text-white">
                    {formatPercentage(entry.avgPctToActual, 2)}
                  </p>
                </div>
                <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                    Resolved
                  </p>
                  <p className="font-display mt-2 text-xl font-semibold text-white">
                    {entry.resolvedCount}
                  </p>
                </div>
                <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                    Property wins
                  </p>
                  <p className="font-display mt-2 text-xl font-semibold text-white">
                    {entry.propertyWins}
                  </p>
                </div>
                <div className="rounded-[1.1rem] bg-black/16 px-3 py-3">
                  <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                    Bonus status
                  </p>
                  <p className="mt-2 text-sm font-medium text-slate-200">
                    {entry.qualified ? "Live" : "Building"}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
