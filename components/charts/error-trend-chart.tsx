import { formatPercentage } from "@/lib/utils/numbers";

export type ErrorTrendPoint = {
  id: string;
  label: string;
  value: number;
  addressLine: string;
};

type ErrorTrendChartProps = {
  points: ErrorTrendPoint[];
};

function buildSparklinePath(points: ErrorTrendPoint[]) {
  if (points.length === 0) {
    return "";
  }

  const width = 100;
  const height = 44;
  const maxValue = Math.max(...points.map((point) => point.value), 0.0001);
  const minValue = Math.min(...points.map((point) => point.value), 0);

  return points
    .map((point, index) => {
      const x =
        points.length === 1 ? width / 2 : (index / (points.length - 1)) * width;
      const normalized =
        maxValue === minValue
          ? 0.5
          : (point.value - minValue) / (maxValue - minValue);
      const y = height - normalized * height;

      return `${index === 0 ? "M" : "L"} ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(" ");
}

export function ErrorTrendChart({ points }: ErrorTrendChartProps) {
  if (points.length === 0) {
    return (
      <div className="rounded-[1.6rem] border border-white/10 bg-white/5 p-5 text-sm text-slate-300">
        Actual-price trend will appear once you have guesses on sold properties.
      </div>
    );
  }

  const orderedPoints = [...points].reverse();
  const latestPoint = points[0];

  return (
    <section className="surface-card rounded-[1.8rem] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
            Recent trend
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
            Actual error
          </h2>
        </div>
        <div className="rounded-[1.2rem] border border-white/10 bg-white/5 px-4 py-3">
          <p className="text-[10px] font-semibold tracking-[0.16em] text-slate-500 uppercase">
            Latest sold result
          </p>
          <p className="font-display mt-2 text-xl font-semibold text-white">
            {latestPoint ? formatPercentage(latestPoint.value, 2) : "—"}
          </p>
        </div>
      </div>

      <div className="mt-5 rounded-[1.6rem] border border-white/8 bg-black/16 p-4">
        <svg
          aria-label="Recent actual error trend"
          className="h-28 w-full"
          preserveAspectRatio="none"
          viewBox="0 0 100 44"
        >
          <defs>
            <linearGradient
              id="error-trend-stroke"
              x1="0%"
              x2="100%"
              y1="0%"
              y2="0%"
            >
              <stop offset="0%" stopColor="rgba(125, 211, 252, 0.55)" />
              <stop offset="100%" stopColor="rgba(52, 211, 153, 0.95)" />
            </linearGradient>
          </defs>
          <path
            d={buildSparklinePath(orderedPoints)}
            fill="none"
            stroke="url(#error-trend-stroke)"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="2.6"
          />
          {orderedPoints.map((point, index) => {
            const maxValue = Math.max(
              ...orderedPoints.map((item) => item.value),
              0.0001,
            );
            const minValue = Math.min(
              ...orderedPoints.map((item) => item.value),
              0,
            );
            const x =
              orderedPoints.length === 1
                ? 50
                : (index / (orderedPoints.length - 1)) * 100;
            const normalized =
              maxValue === minValue
                ? 0.5
                : (point.value - minValue) / (maxValue - minValue);
            const y = 44 - normalized * 44;

            return (
              <circle
                cx={x}
                cy={y}
                fill="rgb(125, 211, 252)"
                key={point.id}
                r="1.8"
              />
            );
          })}
        </svg>

        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {points.slice(0, 3).map((point) => (
            <div
              className="rounded-[1.1rem] bg-white/5 px-3 py-3"
              key={point.id}
            >
              <p className="truncate text-xs font-semibold tracking-[0.14em] text-slate-500 uppercase">
                {point.label}
              </p>
              <p className="mt-2 text-sm font-medium text-slate-200">
                {point.addressLine}
              </p>
              <p className="font-display mt-2 text-xl font-semibold text-white">
                {formatPercentage(point.value, 2)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
