import "server-only";
import { cache } from "react";
import {
  getCurrentUser,
  resolveUserIdentityMap,
} from "@/features/auth/auth-service";
import {
  getActualResultEntries,
  getSeasonCrowdResultEntries,
  getWeeklyResultEntries,
} from "@/features/results/results-service";
import {
  getSeasonMarketMasterCutoff,
  isSeasonMarketMasterOpen,
} from "@/features/results/qualification";
import { getAllWeeks } from "@/features/weeks/week-service";
import {
  selectFinalWeek,
  selectRelevantWeeklyLeaderboardWeek,
} from "@/features/weeks/week-selectors";
import type {
  ActualSeasonResultEntryRecord,
  SeasonCrowdResultEntryRecord,
  WeeklyResultEntryRecord,
} from "@/types/results";
import type { WeekRecord } from "@/types/week";

export type WeeklyLeaderboardEntryView = WeeklyResultEntryRecord & {
  displayName: string;
  email: string | null;
  isCurrentUser: boolean;
};

export type ActualLeaderboardEntryView = ActualSeasonResultEntryRecord & {
  displayName: string;
  email: string | null;
  isCurrentUser: boolean;
};

export type SeasonCrowdLeaderboardEntryView = SeasonCrowdResultEntryRecord & {
  displayName: string;
  email: string | null;
  isCurrentUser: boolean;
};

export type WeeklyLeaderboardSnapshot = {
  week: WeekRecord | null;
  entries: WeeklyLeaderboardEntryView[];
  winner: WeeklyLeaderboardEntryView | null;
  currentUserEntry: WeeklyLeaderboardEntryView | null;
};

export type ActualLeaderboardSnapshot = {
  entries: ActualLeaderboardEntryView[];
  winner: ActualLeaderboardEntryView | null;
  currentUserEntry: ActualLeaderboardEntryView | null;
};

export type SeasonLeaderboardSnapshot = {
  crowdEntries: SeasonCrowdLeaderboardEntryView[];
  crowdWinner: SeasonCrowdLeaderboardEntryView | null;
  currentUserCrowdEntry: SeasonCrowdLeaderboardEntryView | null;
  marketEntries: ActualLeaderboardEntryView[];
  marketWinner: ActualLeaderboardEntryView | null;
  currentUserMarketEntry: ActualLeaderboardEntryView | null;
  marketCutoffAt: Date | null;
  marketIsOpen: boolean;
  finalWeek: WeekRecord | null;
};

async function enrichEntries<
  Entry extends {
    userId: string;
  },
>(entries: Entry[], currentUserId: string | null) {
  const userIdentityMap = await resolveUserIdentityMap(
    entries.map((entry) => entry.userId),
  );

  return entries.map((entry) => {
    const identity = userIdentityMap.get(entry.userId);

    return {
      ...entry,
      displayName: identity?.displayName ?? entry.userId,
      email: identity?.email ?? null,
      isCurrentUser: currentUserId === entry.userId,
    };
  });
}

export const getWeeklyLeaderboardByWeek = cache(
  async (
    weekId: string,
    currentUserId: string | null,
  ): Promise<WeeklyLeaderboardSnapshot> => {
    const [weeks, entries] = await Promise.all([
      getAllWeeks(),
      getWeeklyResultEntries(weekId),
    ]);
    const week = weeks.find((item) => item.id === weekId) ?? null;
    const enrichedEntries = (await enrichEntries(
      entries,
      currentUserId,
    )) as WeeklyLeaderboardEntryView[];

    return {
      week,
      entries: enrichedEntries,
      winner:
        enrichedEntries.find((entry) => entry.qualified) ??
        enrichedEntries[0] ??
        null,
      currentUserEntry:
        enrichedEntries.find((entry) => entry.userId === currentUserId) ?? null,
    };
  },
);

export const getCurrentWeeklyLeaderboardSnapshot = cache(
  async (): Promise<WeeklyLeaderboardSnapshot> => {
    const [weeks, currentUser] = await Promise.all([
      getAllWeeks(),
      getCurrentUser(),
    ]);
    const week = selectRelevantWeeklyLeaderboardWeek(weeks);

    if (!week) {
      return {
        week: null,
        entries: [],
        winner: null,
        currentUserEntry: null,
      };
    }

    return getWeeklyLeaderboardByWeek(week.id, currentUser?.uid ?? null);
  },
);

export const getCurrentActualLeaderboardSnapshot = cache(
  async (): Promise<ActualLeaderboardSnapshot> => {
    const [entries, currentUser] = await Promise.all([
      getActualResultEntries(),
      getCurrentUser(),
    ]);
    const enrichedEntries = (await enrichEntries(
      entries,
      currentUser?.uid ?? null,
    )) as ActualLeaderboardEntryView[];

    return {
      entries: enrichedEntries,
      winner: enrichedEntries[0] ?? null,
      currentUserEntry:
        enrichedEntries.find((entry) => entry.userId === currentUser?.uid) ??
        null,
    };
  },
);

export const getCurrentSeasonLeaderboardSnapshot = cache(
  async (): Promise<SeasonLeaderboardSnapshot> => {
    const [weeks, crowdEntries, marketEntries, currentUser] = await Promise.all(
      [
        getAllWeeks(),
        getSeasonCrowdResultEntries(),
        getActualResultEntries(),
        getCurrentUser(),
      ],
    );
    const currentUserId = currentUser?.uid ?? null;
    const finalWeek = selectFinalWeek(weeks);
    const crowdEnrichedEntries = (await enrichEntries(
      crowdEntries,
      currentUserId,
    )) as SeasonCrowdLeaderboardEntryView[];
    const marketEnrichedEntries = (await enrichEntries(
      marketEntries,
      currentUserId,
    )) as ActualLeaderboardEntryView[];
    const marketCutoffAt = finalWeek
      ? getSeasonMarketMasterCutoff(finalWeek.revealAt)
      : null;

    return {
      crowdEntries: crowdEnrichedEntries,
      crowdWinner:
        crowdEnrichedEntries.find((entry) => entry.qualified) ??
        crowdEnrichedEntries[0] ??
        null,
      currentUserCrowdEntry:
        crowdEnrichedEntries.find((entry) => entry.userId === currentUserId) ??
        null,
      marketEntries: marketEnrichedEntries,
      marketWinner:
        marketEnrichedEntries.find((entry) => entry.qualified) ??
        marketEnrichedEntries[0] ??
        null,
      currentUserMarketEntry:
        marketEnrichedEntries.find((entry) => entry.userId === currentUserId) ??
        null,
      marketCutoffAt,
      marketIsOpen: finalWeek
        ? isSeasonMarketMasterOpen(finalWeek.revealAt)
        : true,
      finalWeek,
    };
  },
);
