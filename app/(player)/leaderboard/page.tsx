import Link from "next/link";
import { ArrowUpRight, Trophy } from "lucide-react";
import { ActualLeaderboardList } from "@/components/leaderboard/actual-leaderboard-list";
import { LeaderboardList } from "@/components/leaderboard/leaderboard-list";
import { LeaderboardTabs } from "@/components/leaderboard/leaderboard-tabs";
import { PodiumCards } from "@/components/leaderboard/podium-cards";
import {
  SeasonCrowdLeaderboardList,
  SeasonMarketLeaderboardList,
} from "@/components/leaderboard/season-leaderboard-sections";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import {
  getCurrentActualLeaderboardSnapshot,
  getCurrentSeasonLeaderboardSnapshot,
  getCurrentWeeklyLeaderboardSnapshot,
} from "@/features/leaderboards/leaderboard-service";
import { formatPercentage } from "@/lib/utils/numbers";

type LeaderboardPageProps = {
  searchParams?: Promise<{ tab?: string }>;
};

export default async function LeaderboardPage({
  searchParams,
}: LeaderboardPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const activeTab =
    resolvedSearchParams.tab === "actual" ||
    resolvedSearchParams.tab === "season"
      ? resolvedSearchParams.tab
      : "weekly";

  if (activeTab === "actual") {
    const snapshot = await getCurrentActualLeaderboardSnapshot();

    return (
      <main className="space-y-6">
        <SectionHeader
          eyebrow="Leaderboard"
          title="Actual standings"
          description="This view tracks performance against final sold prices only. Withdrawn and unresolved properties stay out of these numbers."
        />
        <LeaderboardTabs activeTab="actual" />
        {snapshot.entries.length === 0 ? (
          <EmptyState
            title="No sold results yet"
            description="The Actual leaderboard will populate once the first property is marked sold and processed server-side."
          />
        ) : (
          <ActualLeaderboardList entries={snapshot.entries} />
        )}
      </main>
    );
  }

  if (activeTab === "season") {
    const snapshot = await getCurrentSeasonLeaderboardSnapshot();

    return (
      <main className="space-y-6">
        <SectionHeader
          eyebrow="Leaderboard"
          title="Season bonus races"
          description="Crowd Master tracks average % to the crowd median across revealed guesses. Market Master tracks average % to actual sold prices during the season settlement window."
        />
        <LeaderboardTabs activeTab={activeTab} />

        {snapshot.crowdEntries.length === 0 &&
        snapshot.marketEntries.length === 0 ? (
          <EmptyState
            title="Season races are still warming up"
            description="Once the first reveal and sold results are computed server-side, the Crowd Master and Market Master bonus races will appear here."
          />
        ) : (
          <div className="space-y-6">
            {snapshot.crowdEntries.length > 0 ? (
              <SeasonCrowdLeaderboardList entries={snapshot.crowdEntries} />
            ) : (
              <EmptyState
                title="Crowd Master has no entries yet"
                description="The Crowd Master race starts once at least one weekly reveal has been computed."
              />
            )}

            {snapshot.marketEntries.length > 0 ? (
              <SeasonMarketLeaderboardList
                entries={snapshot.marketEntries}
                marketCutoffAt={snapshot.marketCutoffAt}
                marketIsOpen={snapshot.marketIsOpen}
              />
            ) : (
              <EmptyState
                title="Market Master has no sold results yet"
                description="This race will populate as sold properties are processed and actual-price standings are updated server-side."
              />
            )}
          </div>
        )}
      </main>
    );
  }

  const snapshot = await getCurrentWeeklyLeaderboardSnapshot();

  return (
    <main className="space-y-6">
      <SectionHeader
        actions={
          snapshot.week ? (
            <Link
              className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:border-sky-300/25 hover:bg-sky-300/10"
              href={`/week/${snapshot.week.id}`}
            >
              View weekly reveal
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          ) : null
        }
        eyebrow="Leaderboard"
        title="Weekly standings"
        description="Friday rankings are precomputed server-side from crowd-median distance, then served back cleanly to the app."
      />

      <LeaderboardTabs activeTab="weekly" />

      {!snapshot.week ? (
        <EmptyState
          title="No weekly leaderboard yet"
          description="Once the first Friday reveal is computed, the weekly standings will land here automatically."
        />
      ) : snapshot.entries.length === 0 ? (
        <EmptyState
          title={`Week ${snapshot.week.weekNumber} results are not live yet`}
          description="The Friday reveal job has not published weekly standings for this week yet."
        />
      ) : (
        <>
          {snapshot.winner ? (
            <section className="surface-card-strong rounded-[1.9rem] p-5 sm:p-6">
              <div className="flex flex-wrap items-start justify-between gap-4">
                <div className="space-y-3">
                  <p className="text-xs font-semibold tracking-[0.3em] text-sky-300/80 uppercase">
                    Weekly winner
                  </p>
                  <div>
                    <h2 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
                      {snapshot.winner.displayName}
                    </h2>
                    <p className="mt-2 max-w-2xl text-sm leading-6 text-slate-300">
                      Lowest average percentage distance to the crowd median
                      across the week, with the 4-of-5 qualification rule
                      applied first.
                    </p>
                  </div>
                </div>

                <div className="rounded-[1.5rem] border border-emerald-400/20 bg-emerald-400/10 px-5 py-4 text-emerald-100">
                  <div className="flex items-center gap-2 text-[11px] font-semibold tracking-[0.18em] uppercase">
                    <Trophy className="h-4 w-4" />
                    $20 won
                  </div>
                  <p className="font-display mt-3 text-3xl font-semibold">
                    {formatPercentage(snapshot.winner.avgPctToMedian, 2)}
                  </p>
                </div>
              </div>
            </section>
          ) : null}

          <PodiumCards entries={snapshot.entries.slice(0, 3)} />
          <LeaderboardList entries={snapshot.entries} />
        </>
      )}
    </main>
  );
}
