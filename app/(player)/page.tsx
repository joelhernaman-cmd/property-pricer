import { LatestActivityCard } from "@/components/home/latest-activity-card";
import { ProgressCard } from "@/components/home/progress-card";
import { WeekHeroCard } from "@/components/home/week-hero-card";
import { PropertyCard } from "@/components/property/property-card";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { getLatestActivity } from "@/features/activity/activity-service";
import { getHomeProgressSnapshot } from "@/features/guesses/guess-selectors";
import { getUserWeekGuesses } from "@/features/guesses/guess-service";
import { getPublishedWeekHomeProperties } from "@/features/properties/property-service";
import { requireAuthenticatedUser } from "@/features/auth/auth-guards";
import { getCurrentWeekSnapshot } from "@/features/weeks/week-service";

export default async function HomePage() {
  const currentUser = await requireAuthenticatedUser({
    redirectTo: "/",
  });
  const weekSnapshot = await getCurrentWeekSnapshot();

  if (!weekSnapshot.currentWeek || !weekSnapshot.weekLabel) {
    return (
      <main className="space-y-6">
        <SectionHeader
          description="A week will appear here once the season schedule has been seeded in Firestore."
          eyebrow="Current week"
          title="No active week yet"
        />
        <EmptyState
          description="Seed the 8-week schedule first, then publish the first five properties to bring this screen to life."
          title="Season setup still in progress"
        />
      </main>
    );
  }

  const [properties, guesses, activities] = await Promise.all([
    getPublishedWeekHomeProperties(weekSnapshot.currentWeek.id),
    getUserWeekGuesses(currentUser.uid, weekSnapshot.currentWeek.id),
    getLatestActivity(),
  ]);
  const progress = getHomeProgressSnapshot(properties, guesses);

  return (
    <main className="space-y-8">
      <WeekHeroCard
        locksAt={weekSnapshot.currentWeek.locksAt}
        submittedCount={progress.submittedCount}
        totalProperties={properties.length}
        weekLabel={weekSnapshot.weekLabel}
      />

      <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
        <ProgressCard
          openCount={progress.openCount}
          remainingCount={progress.remainingCount}
          submittedCount={progress.submittedCount}
          totalCount={progress.totalCount}
        />
        <LatestActivityCard activities={activities} />
      </div>

      <section className="space-y-5">
        <SectionHeader
          description="Tap into each card, review the listing details, and get your range locked in before Thursday afternoon."
          eyebrow="This week"
          title="Five properties to price"
        />

        {properties.length === 0 ? (
          <EmptyState
            description="The current week exists, but no published properties are live yet. Once the admin publishes the five listings, they will appear here."
            title="Waiting for this week's drop"
          />
        ) : (
          <div className="grid gap-4">
            {properties.map((property) => (
              <PropertyCard
                hasSubmitted={progress.submittedPropertyIds.has(property.id)}
                key={property.id}
                property={property}
              />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
