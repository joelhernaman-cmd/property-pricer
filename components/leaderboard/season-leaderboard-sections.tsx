import { Clock3, Trophy } from "lucide-react";
import type {
  ActualLeaderboardEntryView,
  SeasonCrowdLeaderboardEntryView,
} from "@/features/leaderboards/leaderboard-service";
import { formatPerthDate } from "@/lib/time/formatters";
import { cn } from "@/lib/utils";
import { formatPercentage } from "@/lib/utils/numbers";

type SeasonCrowdLeaderboardListProps = {
  entries: SeasonCrowdLeaderboardEntryView[];
};

type SeasonMarketLeaderboardListProps = {
  entries: ActualLeaderboardEntryView[];
  marketCutoffAt: Date | null;
  marketIsOpen: boolean;
};

function QualifierBadge({ qualified }: { qualified: boolean }) {
  return (
    <span
      className={cn(
        "rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] uppercase",
        qualified
          ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100"
          : "border-white/10 bg-white/5 text-slate-300",
      )}
    >
      {qualified ? "Qualified" : "Tracking"}
    </span>
  );
}

export function SeasonCrowdLeaderboardList({
  entries,
}: SeasonCrowdLeaderboardListProps) {
  const leader = entries.find((entry) => entry.qualified) ?? entries[0] ?? null;

  return (
    <section className="space-y-4">
      <article className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.3em] text-sky-300/80 uppercase">
              Crowd Master
            </p>
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {leader?.displayName ?? "Race loading"}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Best average percentage distance to the crowd median across all
                valid revealed guesses, with the 30-submission rule applied.
              </p>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-sky-300/20 bg-sky-300/10 px-5 py-4 text-sky-50">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
              <Trophy className="h-4 w-4" />
              $50 bonus race
            </div>
            <p className="font-display mt-3 text-3xl font-semibold">
              {leader ? formatPercentage(leader.avgPctToMedian, 2) : "TBD"}
            </p>
          </div>
        </div>
      </article>

      <section className="surface-card rounded-[1.8rem] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
              Season bonus race
            </p>
            <h3 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
              Crowd Master standings
            </h3>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
            30 valid submissions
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
                        {entry.totalValidSubmissions} valid submissions
                      </p>
                    </div>
                  </div>
                </div>

                <QualifierBadge qualified={entry.qualified} />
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
                    Valid guesses
                  </p>
                  <p className="font-display mt-2 text-xl font-semibold text-white">
                    {entry.totalValidSubmissions}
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
    </section>
  );
}

export function SeasonMarketLeaderboardList({
  entries,
  marketCutoffAt,
  marketIsOpen,
}: SeasonMarketLeaderboardListProps) {
  const leader = entries.find((entry) => entry.qualified) ?? entries[0] ?? null;

  return (
    <section className="space-y-4">
      <article className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-3">
            <p className="text-xs font-semibold tracking-[0.3em] text-emerald-300/80 uppercase">
              Market Master
            </p>
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                {leader?.displayName ?? "Race loading"}
              </h2>
              <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                Best average percentage error to actual sold prices across
                resolved eligible properties, with the season participation and
                resolved-property rules applied.
              </p>
            </div>
          </div>

          <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 px-5 py-4 text-emerald-100">
            <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
              <Trophy className="h-4 w-4" />
              $50 bonus race
            </div>
            <p className="font-display mt-3 text-3xl font-semibold">
              {leader ? formatPercentage(leader.avgPctToActual, 2) : "TBD"}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap items-center gap-3 text-xs font-medium text-slate-300">
          <span
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-2 tracking-[0.16em] uppercase",
              marketIsOpen
                ? "border-amber-400/20 bg-amber-400/10 text-amber-100"
                : "border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
            )}
          >
            <Clock3 className="h-3.5 w-3.5" />
            {marketIsOpen ? "Settlement window open" : "Season settled"}
          </span>
          {marketCutoffAt ? (
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 tracking-[0.16em] uppercase">
              Cutoff {formatPerthDate(marketCutoffAt)}
            </span>
          ) : null}
        </div>
      </article>

      <section className="surface-card rounded-[1.8rem] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 border-b border-white/8 pb-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
              Season bonus race
            </p>
            <h3 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
              Market Master standings
            </h3>
          </div>
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
            30 total • 15 resolved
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
                        {entry.resolvedCount} resolved • {entry.propertyWins}{" "}
                        wins
                      </p>
                    </div>
                  </div>
                </div>

                <QualifierBadge qualified={entry.qualified} />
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
    </section>
  );
}
