import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Clock3, ExternalLink } from "lucide-react";
import { notFound } from "next/navigation";
import { PropertyViewTracker } from "@/components/analytics/property-view-tracker";
import { GuessForm } from "@/components/property/guess-form";
import { MapPreview } from "@/components/property/map-preview";
import { PropertyGallery } from "@/components/property/property-gallery";
import { PropertyStatsRow } from "@/components/property/property-stats-row";
import { SoldResultPanel } from "@/components/property/sold-result-panel";
import { StatusBadge } from "@/components/property/status-badge";
import { CountdownTimer } from "@/components/shared/countdown-timer";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { requireAuthenticatedUser } from "@/features/auth/auth-guards";
import { getUserPropertyGuess } from "@/features/guesses/guess-service";
import { getGuessWindowState } from "@/features/guesses/guess-validation";
import {
  getPropertyAddressLine,
  getPropertyGalleryImages,
  getPropertyHeadline,
  getPropertyHeroLabel,
  getPropertyLocationLine,
  getPropertyQuickTags,
} from "@/features/properties/property-selectors";
import { getPropertyById } from "@/features/properties/property-service";
import { getSoldPropertyResultSnapshot } from "@/features/results/results-service";
import { getWeekById } from "@/features/weeks/week-service";
import { formatPerthDateTime } from "@/lib/time/formatters";

type PropertyPageProps = {
  params: Promise<{ propertyId: string }>;
};

export default async function PropertyPage({ params }: PropertyPageProps) {
  const currentUser = await requireAuthenticatedUser();
  const { propertyId } = await params;
  const property = await getPropertyById(propertyId);

  if (!property || !property.publishedAt) {
    notFound();
  }

  const [week, existingGuess, soldResult] = await Promise.all([
    getWeekById(property.weekId),
    getUserPropertyGuess(currentUser.uid, property.id),
    getSoldPropertyResultSnapshot(property.id, currentUser.uid),
  ]);

  if (!week) {
    notFound();
  }

  const guessWindowState = getGuessWindowState({
    propertyStatus: property.status,
    opensAt: week.opensAt,
    locksAt: week.locksAt,
  });
  const propertyTitle = getPropertyAddressLine(property);
  const propertyLocation = getPropertyLocationLine(property);
  const propertyTags = getPropertyQuickTags(property);
  const galleryImages = getPropertyGalleryImages(property);
  const lockLabel = formatPerthDateTime(week.locksAt);

  return (
    <main className="space-y-6 sm:space-y-7">
      <PropertyViewTracker propertyId={property.id} />

      <div className="flex items-center justify-between gap-3">
        <Link
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-300/25 hover:bg-sky-300/10"
          href="/"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to week
        </Link>
        <span className="rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.2em] text-slate-300 uppercase">
          Week {week.weekNumber}
        </span>
      </div>

      <PropertyGallery
        fallbackLabel={getPropertyHeroLabel(property)}
        images={galleryImages}
        title={propertyTitle}
      />

      <section className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
        <div className="space-y-5">
          <div className="flex flex-wrap items-center gap-3">
            <StatusBadge status={property.status} />
            <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-slate-200">
              <Clock3 className="h-3.5 w-3.5" />
              {guessWindowState.title}
            </span>
          </div>

          <SectionHeader
            badge={
              <span className="rounded-full border border-sky-300/15 bg-sky-300/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-sky-100 uppercase">
                {getPropertyHeadline(property)}
              </span>
            }
            description={guessWindowState.description}
            eyebrow="Property detail"
            title={propertyTitle}
          />

          <div className="space-y-3">
            <p className="text-base text-slate-200">{propertyLocation}</p>
            <PropertyStatsRow
              baths={property.baths}
              beds={property.beds}
              cars={property.cars}
              landSize={property.landSize}
            />
          </div>

          {propertyTags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {propertyTags.map((tag) => (
                <span
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] text-slate-300 uppercase"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}

          <div className="grid gap-4 lg:grid-cols-[0.95fr_1.05fr]">
            <div className="rounded-[1.5rem] border border-white/10 bg-black/12 p-4">
              <p className="text-xs font-semibold tracking-[0.22em] text-slate-400 uppercase">
                Official listing
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                Review the source photos, copy, and location context directly on
                the original listing before you lock your number in.
              </p>
              <a
                className="focus-ring mt-4 inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-white transition hover:border-sky-300/25 hover:bg-sky-300/10"
                href={property.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                Open official listing
                <ExternalLink className="h-4 w-4" />
              </a>
            </div>

            {guessWindowState.state === "open" ||
            guessWindowState.state === "scheduled" ||
            guessWindowState.state === "locked" ? (
              <CountdownTimer
                completedLabel="Guess window closed"
                label="Locks Thursday 4:00pm"
                targetDate={week.locksAt}
              />
            ) : (
              <div className="surface-card rounded-[1.6rem] p-4 sm:p-5">
                <p className="text-xs font-semibold tracking-[0.24em] text-slate-400 uppercase">
                  Status update
                </p>
                <h3 className="font-display mt-3 text-2xl font-semibold tracking-tight text-white">
                  {guessWindowState.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-slate-300">
                  {guessWindowState.description}
                </p>
              </div>
            )}
          </div>
        </div>
      </section>

      <div className="grid gap-4 xl:grid-cols-[0.92fr_1.08fr]">
        <MapPreview
          addressLine={propertyTitle}
          lat={property.lat}
          lng={property.lng}
          locationLine={propertyLocation}
        />

        {soldResult ? (
          <SoldResultPanel result={soldResult} />
        ) : (
          <GuessForm
            initialGuess={
              existingGuess
                ? {
                    bestGuess: existingGuess.bestGuess,
                    lowGuess: existingGuess.lowGuess,
                    highGuess: existingGuess.highGuess,
                    note: existingGuess.note ?? "",
                    updatedAtLabel: formatPerthDateTime(
                      existingGuess.updatedAt,
                    ),
                  }
                : null
            }
            isEditable={guessWindowState.isEditable}
            lockLabel={lockLabel}
            propertyId={property.id}
            windowDescription={guessWindowState.description}
            windowTitle={guessWindowState.title}
          />
        )}
      </div>

      {property.listingText ? (
        <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-[0.28em] text-slate-400 uppercase">
                Listing snapshot
              </p>
              <a
                className="inline-flex items-center gap-2 text-sm font-medium text-sky-100 transition hover:text-white"
                href={property.sourceUrl}
                rel="noreferrer"
                target="_blank"
              >
                View full listing
                <ArrowUpRight className="h-4 w-4" />
              </a>
            </div>
            <p className="text-sm leading-7 text-slate-300">
              {property.listingText}
            </p>
          </div>
        </section>
      ) : (
        <EmptyState
          description="The key listing details are above. Use the official listing link for the full marketing copy and source gallery."
          title="No extra listing text cached yet"
        />
      )}
    </main>
  );
}
