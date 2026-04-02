import { ActivityFeed } from "@/components/activity/activity-feed";
import { ErrorTrendChart } from "@/components/charts/error-trend-chart";
import { ProfileStatCard } from "@/components/profile/profile-stat-card";
import { SectionHeader } from "@/components/shared/section-header";
import { getLatestActivity } from "@/features/activity/activity-service";
import { getUserProfileSnapshot } from "@/features/analytics/analytics-service";
import { requireAuthenticatedUser } from "@/features/auth/auth-guards";
import { formatPercentage } from "@/lib/utils/numbers";
import {
  Award,
  ChartLine,
  CircleGauge,
  Medal,
  Target,
  Trophy,
  Waves,
} from "lucide-react";

function formatRank(rank: number | null) {
  return rank ? `#${rank}` : "—";
}

export default async function ProfilePage() {
  const currentUser = await requireAuthenticatedUser({
    redirectTo: "/profile",
  });
  const [profile, activities] = await Promise.all([
    getUserProfileSnapshot(currentUser.uid),
    getLatestActivity(8),
  ]);
  const displayName =
    currentUser.displayName?.trim() ||
    currentUser.email.split("@")[0] ||
    "Player";

  return (
    <main className="space-y-8">
      <SectionHeader
        eyebrow="Profile"
        title={displayName}
        description="A personal read on how your guesses are stacking up across the weekly race, actual sold results, and the broader season."
        badge={
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
            Private player profile
          </span>
        }
      />

      <section className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="rounded-[1.5rem] border border-sky-300/18 bg-sky-300/10 p-5">
            <p className="text-xs font-semibold tracking-[0.28em] text-sky-200 uppercase">
              Current weekly rank
            </p>
            <p className="font-display mt-3 text-4xl font-semibold tracking-tight text-white">
              {formatRank(profile.currentWeeklyRank)}
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              Your live position in the current weekly crowd-median race.
            </p>
          </div>

          <div className="rounded-[1.5rem] border border-emerald-400/18 bg-emerald-400/10 p-5">
            <p className="text-xs font-semibold tracking-[0.28em] text-emerald-200 uppercase">
              Current actual rank
            </p>
            <p className="font-display mt-3 text-4xl font-semibold tracking-tight text-white">
              {formatRank(profile.currentActualRank)}
            </p>
            <p className="mt-3 text-sm leading-6 text-slate-200">
              Your standing in the truth-based sold-price table right now.
            </p>
          </div>
        </div>
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ProfileStatCard
          hint="Weekly winner finishes so far."
          icon={<Trophy className="h-4 w-4" />}
          label="Weekly wins"
          tone={profile.totalWeeklyWins > 0 ? "accent" : "default"}
          value={String(profile.totalWeeklyWins)}
        />
        <ProfileStatCard
          hint="Closest-to-sold $5 property wins."
          icon={<Award className="h-4 w-4" />}
          label="Property wins"
          tone={profile.totalPropertyWins > 0 ? "success" : "default"}
          value={String(profile.totalPropertyWins)}
        />
        <ProfileStatCard
          hint="All guesses you've locked in so far."
          icon={<Medal className="h-4 w-4" />}
          label="Total guesses"
          value={String(profile.totalGuessesSubmitted)}
        />
        <ProfileStatCard
          hint="How often your range has contained the sold result."
          icon={<Target className="h-4 w-4" />}
          label="Range hit rate"
          value={
            profile.rangeHitRate !== null
              ? formatPercentage(profile.rangeHitRate, 1)
              : "—"
          }
        />
      </section>

      <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <ProfileStatCard
          hint="Season Crowd Master average across valid revealed guesses."
          icon={<CircleGauge className="h-4 w-4" />}
          label="Avg % to median"
          value={
            profile.avgPctToMedian !== null
              ? formatPercentage(profile.avgPctToMedian, 2)
              : "—"
          }
        />
        <ProfileStatCard
          hint="Season Market Master average across resolved sold results."
          icon={<ChartLine className="h-4 w-4" />}
          label="Avg % to actual"
          value={
            profile.avgPctToActual !== null
              ? formatPercentage(profile.avgPctToActual, 2)
              : "—"
          }
        />
        <ProfileStatCard
          hint="A fast read on your weekly race position."
          icon={<Waves className="h-4 w-4" />}
          label="Weekly table"
          value={formatRank(profile.currentWeeklyRank)}
        />
        <ProfileStatCard
          hint="A fast read on your sold-result position."
          icon={<Target className="h-4 w-4" />}
          label="Actual table"
          value={formatRank(profile.currentActualRank)}
        />
      </section>

      <div className="grid gap-6 xl:grid-cols-[1.1fr_0.9fr]">
        <ErrorTrendChart points={profile.recentActualTrend} />
        <ActivityFeed activities={activities} />
      </div>
    </main>
  );
}
