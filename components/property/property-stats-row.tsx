import { Bath, BedDouble, CarFront, Ruler } from "lucide-react";
import { cn } from "@/lib/utils";

type PropertyStatsRowProps = {
  beds: number | null;
  baths: number | null;
  cars: number | null;
  landSize: number | null;
  className?: string;
};

type PropertyStatItem = {
  icon: typeof BedDouble;
  label: string;
  value: string;
};

export function PropertyStatsRow({
  beds,
  baths,
  cars,
  landSize,
  className,
}: PropertyStatsRowProps) {
  const stats: PropertyStatItem[] = [];

  if (beds !== null) {
    stats.push({
      icon: BedDouble,
      label: "Beds",
      value: String(beds),
    });
  }

  if (baths !== null) {
    stats.push({
      icon: Bath,
      label: "Baths",
      value: String(baths),
    });
  }

  if (cars !== null) {
    stats.push({
      icon: CarFront,
      label: "Cars",
      value: String(cars),
    });
  }

  if (landSize !== null) {
    stats.push({
      icon: Ruler,
      label: "Land",
      value: `${new Intl.NumberFormat("en-AU").format(landSize)} sqm`,
    });
  }

  if (stats.length === 0) {
    return null;
  }

  return (
    <div className={cn("grid grid-cols-2 gap-2 sm:grid-cols-4", className)}>
      {stats.map((stat) => {
        const Icon = stat.icon;

        return (
          <div
            className="rounded-2xl border border-white/8 bg-black/10 px-3 py-3"
            key={stat.label}
          >
            <div className="flex items-center gap-2 text-slate-400">
              <Icon className="h-4 w-4" />
              <span className="text-[10px] font-semibold tracking-[0.18em] uppercase">
                {stat.label}
              </span>
            </div>
            <div className="font-display mt-2 text-lg font-semibold text-white">
              {stat.value}
            </div>
          </div>
        );
      })}
    </div>
  );
}
