import Link from "next/link";
import { ArrowUpRight, ChevronLeft, Sparkles, Trophy } from "lucide-react";
import { notFound } from "next/navigation";
import { PodiumCards } from "@/components/leaderboard/podium-cards";
import { ResultSummary } from "@/components/property/result-summary";
import { CountdownTimer } from "@/components/shared/countdown-timer";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { StatChip } from "@/components/shared/stat-chip";
import { requireAuthenticatedUser } from "@/features/auth/auth-guards";
import { getWeeklyLeaderboardByWeek } from "@/features/leaderboards/leaderboard-service";
import { getWeeklyRevealProperties } from "@/features/results/results-service";
import { getWeekById } from "@/features/weeks/week-service";
import { formatPercentage } from "@/lib/utils/numbers";

type WeekPageProps = {
  params: Promise<{ weekId: string }>;
};

export default async function WeekPage({ params }: WeekPageProps) {
  const currentUser = await requireAuthenticatedUser();
  const { weekId } = await params;
  const week = await getWeekById(weekId);

  if (!week) {
    notFound();
  }

  const [leaderboard, revealProperties] = await Promise.all([
    getWeeklyLeaderboardByWeek(weekId, currentUser.uid),
    getWeeklyRevealProperties(weekId, currentUser.uid),
  ]);
  const winner = leaderboard.winner;
  const computedProperties = revealProperties.filter(
    (item) => item.property.crowdMedian !== null,
  );

  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-300/25 hover:bg-sky-300/10"
          href="/leaderboard"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to leaderboard
        </Link>
        <Link
          className="inline-flex items-center gap-2 text-sm font-medium text-sky-100 transition hover:text-white"
          href="/"
        >
          Home
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>

      <SectionHeader
        badge={
          <span className="rounded-full border border-sky-300/15 bg-sky-300/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-sky-100 uppercase">
            Week {week.weekNumber}
          </span>
        }
        eyebrow="Friday reveal"
        title={`Week ${week.weekNumber} reveal live`}
        description="Crowd medians and weekly rankings are generated server-side, then surfaced back here as the main weekly payoff moment."
      />

      {leaderboard.entries.length === 0 ? (
        <>
          <CountdownTimer
            completedLabel="Reveal window is open"
            label="Reveal goes live Friday 9:00am"
            targetDate={week.revealAt}
          />
          <EmptyState
            title="Reveal data is not published yet"
            description="The weekly reveal job has not written the crowd medians and rankings for this week yet."
          />
        </>
      ) : (
        <>
          {winner ? (
            <section className="surface-card-strong rounded-[1.95rem] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-5">
                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-[0.3em] text-sky-300/80 uppercase">
                    Weekly winner
                  </p>
                  <div>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                      {winner.displayName}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                      Lowest average percentage distance to the crowd median
                      across the week’s eligible properties.
                    </p>
                  </div>
                </div>

                <div className="rounded-[1.6rem] border border-emerald-400/20 bg-emerald-400/10 px-5 py-4 text-emerald-100">
                  <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
                    <Trophy className="h-4 w-4" />
                    $20 weekly prize
                  </div>
                  <p className="font-display mt-3 text-3xl font-semibold">
                    {formatPercentage(winner.avgPctToMedian, 2)}
                  </p>
                </div>
              </div>

              <div className="mt-5 grid gap-3 sm:grid-cols-3">
                <StatChip
                  icon={<Sparkles className="h-4 w-4" />}
                  label="Properties revealed"
                  value={`${computedProperties.length}/5`}
                />
                <StatChip
                  label="Your weekly rank"
                  tone={leaderboard.currentUserEntry ? "accent" : "default"}
                  value={
                    leaderboard.currentUserEntry
                      ? `#${leaderboard.currentUserEntry.rank}`
                      : "—"
                  }
                />
                <StatChip
                  label="Your avg to median"
                  value={
                    leaderboard.currentUserEntry
                      ? formatPercentage(
                          leaderboard.currentUserEntry.avgPctToMedian,
                          2,
                        )
                      : "No result"
                  }
                />
              </div>
            </section>
          ) : null}

          <PodiumCards entries={leaderboard.entries.slice(0, 3)} />

          <section className="space-y-4">
            <SectionHeader
              eyebrow="Crowd stats"
              title="Property-by-property reveal"
              description="Each card shows the crowd median, the shape of the guess distribution, and where your own number landed."
            />

            <div className="space-y-4">
              {revealProperties.map((item) => (
                <ResultSummary
                  currentUserGuess={item.currentUserGuess}
                  currentUserPctToMedian={item.currentUserPctToMedian}
                  guesses={item.guesses}
                  key={item.property.id}
                  property={item.property}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </main>
  );
}
