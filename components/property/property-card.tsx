import Link from "next/link";
import { ArrowRight, CheckCircle2, ImageIcon } from "lucide-react";
import { StatusBadge } from "@/components/property/status-badge";
import { PropertyStatsRow } from "@/components/property/property-stats-row";
import {
  getPropertyAddressLine,
  getPropertyHeadline,
  getPropertyHeroLabel,
  getPropertyPrimaryAction,
  getPropertyTags,
} from "@/features/properties/property-selectors";
import { cn } from "@/lib/utils";
import type { PropertyRecord } from "@/types/property";

type PropertyCardProps = {
  property: PropertyRecord;
  hasSubmitted?: boolean;
};

export function PropertyCard({
  property,
  hasSubmitted = false,
}: PropertyCardProps) {
  const action = getPropertyPrimaryAction(property, hasSubmitted);
  const tags = getPropertyTags(property);
  const hasHeroImage = property.heroImageUrl !== null;

  return (
    <article className="surface-card surface-card-interactive overflow-hidden rounded-[1.9rem]">
      <Link className="block" href={action.href}>
        <div className="relative">
          {hasHeroImage ? (
            <div
              aria-hidden="true"
              className="h-52 bg-cover bg-center sm:h-56"
              style={{
                backgroundImage: `linear-gradient(180deg, rgba(7, 16, 25, 0.04), rgba(7, 16, 25, 0.46)), url("${property.heroImageUrl}")`,
              }}
            />
          ) : (
            <div className="flex h-52 items-center justify-center bg-[radial-gradient(circle_at_top,rgba(98,214,255,0.2),transparent_45%),linear-gradient(135deg,#122031_0%,#0a131f_100%)] sm:h-56">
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
            {hasSubmitted ? (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-400/12 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-emerald-100 uppercase">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Saved
              </span>
            ) : null}
          </div>
        </div>

        <div className="space-y-5 p-5 sm:p-6">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.28em] text-sky-300/80 uppercase">
              {getPropertyHeadline(property)}
            </p>
            <div>
              <h3 className="font-display text-2xl font-semibold tracking-tight text-white">
                {getPropertyAddressLine(property)}
              </h3>
              <p className="mt-1 text-sm text-slate-400">
                {property.propertyType ?? "Property"}{" "}
                {property.postcode ? `- ${property.postcode}` : ""}
              </p>
            </div>
          </div>

          <PropertyStatsRow
            baths={property.baths}
            beds={property.beds}
            cars={property.cars}
            landSize={property.landSize}
          />

          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <span
                  className="rounded-full border border-white/8 bg-white/5 px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] text-slate-300 uppercase"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3 border-t border-white/8 pt-4">
            <div className="min-w-0">
              <p className="text-xs font-semibold tracking-[0.2em] text-slate-500 uppercase">
                Next step
              </p>
              <p
                className={cn(
                  "mt-1 text-sm font-medium",
                  property.status === "open"
                    ? "text-sky-100"
                    : "text-slate-200",
                )}
              >
                {action.label}
              </p>
            </div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/6 px-3 py-2 text-sm font-medium text-white">
              {action.label}
              <ArrowRight className="h-4 w-4" />
            </span>
          </div>
        </div>
      </Link>
    </article>
  );
}
