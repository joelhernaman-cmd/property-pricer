import { formatAudCurrency } from "@/lib/utils/numbers";
import { cn } from "@/lib/utils";

type DistributionChartProps = {
  guesses: number[];
  highlightValue?: number | null;
  className?: string;
};

type DistributionBucket = {
  count: number;
  label: string;
  isHighlighted: boolean;
};

function buildDistributionBuckets(
  guesses: number[],
  highlightValue: number | null | undefined,
) {
  if (guesses.length === 0) {
    return [] as DistributionBucket[];
  }

  const minValue = Math.min(...guesses);
  const maxValue = Math.max(...guesses);

  if (minValue === maxValue) {
    return [
      {
        count: guesses.length,
        label: formatAudCurrency(minValue),
        isHighlighted: highlightValue === minValue,
      },
    ] satisfies DistributionBucket[];
  }

  const bucketCount = Math.min(6, Math.max(4, guesses.length));
  const range = maxValue - minValue;
  const bucketSize = range / bucketCount;
  const buckets = Array.from({ length: bucketCount }, (_, index) => {
    const startValue = minValue + bucketSize * index;
    const endValue =
      index === bucketCount - 1
        ? maxValue
        : minValue + bucketSize * (index + 1);
    const lowerBound = Math.round(startValue);
    const upperBound = Math.round(endValue);
    const isHighlighted =
      highlightValue !== null &&
      highlightValue !== undefined &&
      highlightValue >= lowerBound &&
      (index === bucketCount - 1
        ? highlightValue <= upperBound
        : highlightValue < upperBound);

    return {
      count: 0,
      label:
        index === bucketCount - 1
          ? formatAudCurrency(upperBound)
          : formatAudCurrency(lowerBound),
      isHighlighted,
    };
  });

  for (const guess of guesses) {
    const bucketIndex = Math.min(
      bucketCount - 1,
      Math.floor(((guess - minValue) / range) * bucketCount),
    );

    buckets[bucketIndex]!.count += 1;
  }

  return buckets;
}

export function DistributionChart({
  guesses,
  highlightValue,
  className,
}: DistributionChartProps) {
  const buckets = buildDistributionBuckets(guesses, highlightValue);
  const maxCount = Math.max(...buckets.map((bucket) => bucket.count), 1);

  if (buckets.length === 0) {
    return (
      <div
        className={cn(
          "rounded-[1.4rem] border border-white/10 bg-white/5 px-4 py-5 text-sm text-slate-400",
          className,
        )}
      >
        No crowd data yet.
      </div>
    );
  }

  return (
    <div
      className={cn(
        "rounded-[1.4rem] border border-white/10 bg-white/5 p-4",
        className,
      )}
    >
      <div className="grid grid-cols-[repeat(auto-fit,minmax(2.25rem,1fr))] items-end gap-2">
        {buckets.map((bucket) => (
          <div className="space-y-2 text-center" key={bucket.label}>
            <div className="flex h-28 items-end justify-center rounded-[1rem] bg-black/20 px-1 py-2">
              <div
                className={cn(
                  "w-full rounded-[0.8rem] transition",
                  bucket.isHighlighted
                    ? "bg-emerald-400 shadow-[0_0_22px_rgba(74,222,128,0.3)]"
                    : "bg-sky-300/70",
                )}
                style={{
                  height: `${Math.max(
                    (bucket.count / maxCount) * 100,
                    bucket.count > 0 ? 14 : 4,
                  )}%`,
                }}
              />
            </div>
            <div className="space-y-1">
              <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
                {bucket.count}
              </p>
              <p className="text-[10px] leading-4 text-slate-400">
                {bucket.label}
              </p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
