import Link from "next/link";
import { ArrowUpRight, CircleOff, ImageIcon, User } from "lucide-react";
import { DistributionChart } from "@/components/charts/distribution-chart";
import { StatusBadge } from "@/components/property/status-badge";
import {
  getPropertyAddressLine,
  getPropertyHeadline,
  getPropertyHeroLabel,
} from "@/features/properties/property-selectors";
import { formatAudCurrency, formatPercentage } from "@/lib/utils/numbers";
import type { GuessRecord } from "@/types/guess";
import type { PropertyRecord } from "@/types/property";

type ResultSummaryProps = {
  property: PropertyRecord;
  guesses: GuessRecord[];
  currentUserGuess: GuessRecord | null;
  currentUserPctToMedian: number | null;
};

export function ResultSummary({
  property,
  guesses,
  currentUserGuess,
  currentUserPctToMedian,
}: ResultSummaryProps) {
  const guessValues = guesses.map((guess) => guess.bestGuess);
  const headline = getPropertyHeadline(property);
  const addressLine = getPropertyAddressLine(property);

  return (
    <article className="surface-card overflow-hidden rounded-[1.9rem]">
      <div className="relative">
        {property.heroImageUrl ? (
          <div
            className="h-44 bg-cover bg-center"
            style={{
              backgroundImage: `linear-gradient(180deg, rgba(7,16,25,0.08), rgba(7,16,25,0.6)), url("${property.heroImageUrl}")`,
            }}
          />
        ) : (
          <div className="flex h-44 items-center justify-center bg-[radial-gradient(circle_at_top,rgba(98,214,255,0.2),transparent_45%),linear-gradient(135deg,#122031_0%,#0a131f_100%)]">
            <div className="text-center">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-white/6 text-sky-100">
                <ImageIcon className="h-6 w-6" />
              </div>
              <div className="font-display mt-4 text-3xl font-semibold tracking-[0.18em] text-white/90">
                {getPropertyHeroLabel(property)}
              </div>
            </div>
          </div>
        )}

        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-3 p-4">
          <StatusBadge status={property.status} />
          <span className="rounded-full border border-white/10 bg-black/30 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-white uppercase">
            {headline}
          </span>
        </div>
      </div>

      <div className="space-y-5 p-5 sm:p-6">
        <div className="space-y-2">
          <h3 className="font-display text-2xl font-semibold tracking-tight text-white">
            {addressLine}
          </h3>
          <p className="text-sm text-slate-400">
            {property.propertyType ?? "Property"} • {guesses.length} crowd
            guesses
          </p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div className="rounded-[1.25rem] bg-black/16 px-4 py-4">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
              Crowd median
            </p>
            <p className="font-display mt-2 text-3xl font-semibold text-white">
              {property.crowdMedian
                ? formatAudCurrency(property.crowdMedian)
                : "—"}
            </p>
          </div>
          <div className="rounded-[1.25rem] bg-black/16 px-4 py-4">
            <p className="text-[10px] font-semibold tracking-[0.18em] text-slate-500 uppercase">
              Your result
            </p>
            {currentUserGuess ? (
              <>
                <p className="font-display mt-2 text-3xl font-semibold text-white">
                  {formatAudCurrency(currentUserGuess.bestGuess)}
                </p>
                <p className="mt-2 text-sm text-slate-300">
                  {currentUserPctToMedian !== null
                    ? `${formatPercentage(currentUserPctToMedian, 2)} from median`
                    : "Waiting on crowd median"}
                </p>
              </>
            ) : (
              <p className="mt-2 text-sm text-slate-300">
                No saved guess for this property.
              </p>
            )}
          </div>
        </div>

        <DistributionChart
          guesses={guessValues}
          highlightValue={currentUserGuess?.bestGuess ?? null}
        />

        <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
          <div className="flex items-center gap-2 text-sm text-slate-300">
            {currentUserGuess ? (
              <User className="h-4 w-4 text-emerald-300" />
            ) : (
              <CircleOff className="h-4 w-4 text-slate-500" />
            )}
            {currentUserGuess
              ? "Your guess is highlighted in green."
              : "No player marker on this chart yet."}
          </div>

          <Link
            className="inline-flex items-center gap-2 text-sm font-medium text-sky-100 transition hover:text-white"
            href={`/property/${property.id}`}
          >
            View property
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
