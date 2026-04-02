import { Crown, Target, TrendingUp } from "lucide-react";
import { StatChip } from "@/components/shared/stat-chip";
import type { SoldPropertyResultSnapshot } from "@/features/results/results-service";
import { formatAudCurrency, formatPercentage } from "@/lib/utils/numbers";

type SoldResultPanelProps = {
  result: SoldPropertyResultSnapshot;
};

export function SoldResultPanel({ result }: SoldResultPanelProps) {
  return (
    <section className="surface-card-strong rounded-[1.75rem] p-5 sm:p-6">
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.28em] text-emerald-300/80 uppercase">
              Sold result
            </p>
            <div>
              <h2 className="font-display text-3xl font-semibold tracking-tight text-white">
                {formatAudCurrency(result.soldPrice)}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                The sold price is locked in now, so the actual leaderboard and
                $5 property winner update from this result only.
              </p>
            </div>
          </div>

          <div className="rounded-[1.3rem] border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-emerald-100">
            <p className="text-[11px] font-semibold tracking-[0.18em] uppercase">
              $5 property prize
            </p>
            <p className="mt-2 text-sm font-medium">
              {result.winnerDisplayName ??
                (result.eligibleForActualScoring
                  ? "No winner yet"
                  : "Not eligible")}
            </p>
          </div>
        </div>

        {!result.eligibleForActualScoring ? (
          <div className="rounded-[1.25rem] border border-amber-400/20 bg-amber-400/10 px-4 py-3 text-sm leading-6 text-amber-100">
            This sold result landed after the Market Master settlement window,
            so it is excluded from the season actual race and the $5 property
            prize.
            {result.marketCutoffAt
              ? ` Cutoff: ${result.marketCutoffAt.toLocaleDateString("en-AU")}.`
              : ""}
          </div>
        ) : null}

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[1.25rem] bg-black/16 px-4 py-4">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
              Your best guess
            </p>
            <p className="font-display mt-2 text-2xl font-semibold text-white">
              {result.currentUserGuess
                ? formatAudCurrency(result.currentUserGuess.bestGuess)
                : "No guess"}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              {result.currentUserPctToSold !== null
                ? `${formatPercentage(result.currentUserPctToSold, 2)} error to sold`
                : "You did not submit a guess for this property."}
            </p>
          </div>

          <div className="rounded-[1.25rem] bg-black/16 px-4 py-4">
            <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
              Winning guess
            </p>
            <p className="font-display mt-2 text-2xl font-semibold text-white">
              {result.winnerGuess
                ? formatAudCurrency(result.winnerGuess.bestGuess)
                : result.eligibleForActualScoring
                  ? "No result"
                  : "Not eligible"}
            </p>
            <p className="mt-2 text-sm text-slate-300">
              {result.winnerPctToSold !== null
                ? `${formatPercentage(result.winnerPctToSold, 2)} error to sold`
                : result.eligibleForActualScoring
                  ? "No winning guess recorded yet."
                  : "This result is outside the season scoring window."}
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <StatChip
            icon={<Target className="h-4 w-4" />}
            label="Crowd median"
            value={
              result.property.crowdMedian
                ? formatAudCurrency(result.property.crowdMedian)
                : "—"
            }
          />
          <StatChip
            icon={<TrendingUp className="h-4 w-4" />}
            label="Median vs sold"
            value={
              result.crowdMedianPctToSold !== null
                ? formatPercentage(result.crowdMedianPctToSold, 2)
                : "—"
            }
          />
          <StatChip
            icon={<Crown className="h-4 w-4" />}
            label="Your actual rank"
            tone={result.currentUserActualEntry ? "accent" : "default"}
            value={
              result.currentUserActualEntry
                ? `#${result.currentUserActualEntry.rank}`
                : "—"
            }
          />
          <StatChip
            label="Property wins"
            value={result.currentUserActualEntry?.propertyWins ?? 0}
          />
        </div>

        <div className="rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-4 text-sm text-slate-300">
          {result.currentUserActualEntry ? (
            <p>
              Your current Actual leaderboard line is{" "}
              <span className="font-semibold text-white">
                #{result.currentUserActualEntry.rank}
              </span>{" "}
              with{" "}
              <span className="font-semibold text-white">
                {formatPercentage(
                  result.currentUserActualEntry.avgPctToActual,
                  2,
                )}
              </span>{" "}
              average error across{" "}
              <span className="font-semibold text-white">
                {result.currentUserActualEntry.resolvedCount}
              </span>{" "}
              sold properties.
            </p>
          ) : (
            <p>
              Your Actual leaderboard line will appear after you have at least
              one guess on a resolved sold property.
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
