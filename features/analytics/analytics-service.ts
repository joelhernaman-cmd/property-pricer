import "server-only";
import { cache } from "react";
import {
  analyticsEventsCollection,
  guessesCollection,
  propertiesCollection,
  withDocumentId,
} from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import {
  getActualResultEntryByUser,
  getSeasonCrowdResultEntryByUser,
  getWeeklyResultEntryByUser,
} from "@/features/results/results-service";
import { isValueWithinSubmittedRange } from "@/features/results/tie-breakers";
import { calculatePctErrorToSold } from "@/features/results/scoring";
import { getAllWeeks } from "@/features/weeks/week-service";
import { selectRelevantWeeklyLeaderboardWeek } from "@/features/weeks/week-selectors";
import type { GuessRecord } from "@/types/guess";
import type { PropertyRecord } from "@/types/property";

export type AnalyticsEventType =
  | "property_view"
  | "guess_submission"
  | "weekly_qualification";

export type AnalyticsEventMetadata = Record<
  string,
  boolean | number | string | null | undefined
>;

export type AnalyticsEventInput = {
  id?: string;
  type: AnalyticsEventType;
  userId: string;
  propertyId?: string | null;
  weekId?: string | null;
  source: "app" | "function";
  metadata?: AnalyticsEventMetadata;
  createdAt?: Date;
};

export type ProfileTrendPoint = {
  id: string;
  label: string;
  value: number;
  addressLine: string;
  soldDate: Date | null;
};

export type ProfileSnapshot = {
  currentWeeklyRank: number | null;
  currentActualRank: number | null;
  totalWeeklyWins: number;
  totalPropertyWins: number;
  avgPctToMedian: number | null;
  avgPctToActual: number | null;
  rangeHitRate: number | null;
  totalGuessesSubmitted: number;
  recentActualTrend: ProfileTrendPoint[];
};

function sortTrendPoints(points: ProfileTrendPoint[]) {
  return [...points].sort((left, right) => {
    const leftTime = left.soldDate?.getTime() ?? 0;
    const rightTime = right.soldDate?.getTime() ?? 0;

    return rightTime - leftTime;
  });
}

export async function recordAnalyticsEvent({
  id,
  type,
  userId,
  propertyId = null,
  weekId = null,
  source,
  metadata = {},
  createdAt = new Date(),
}: AnalyticsEventInput) {
  const collection = analyticsEventsCollection(getFirebaseAdminDb());
  const reference = id ? collection.doc(id) : collection.doc();

  await reference.set({
    type,
    userId,
    propertyId,
    weekId,
    source,
    metadata,
    createdAt,
  });

  return reference.id;
}

export const getUserProfileSnapshot = cache(
  async (userId: string): Promise<ProfileSnapshot> => {
    const db = getFirebaseAdminDb();
    const [
      weeks,
      seasonCrowdEntry,
      actualEntry,
      userGuessesSnapshot,
      soldPropertiesSnapshot,
    ] = await Promise.all([
      getAllWeeks(),
      getSeasonCrowdResultEntryByUser(userId),
      getActualResultEntryByUser(userId),
      guessesCollection(db).where("userId", "==", userId).get(),
      propertiesCollection(db).where("status", "==", "sold").get(),
    ]);
    const currentWeek = selectRelevantWeeklyLeaderboardWeek(weeks);
    const weeklyEntries = await Promise.all(
      weeks.map((week) => getWeeklyResultEntryByUser(week.id, userId)),
    );
    const currentWeeklyEntry = currentWeek
      ? await getWeeklyResultEntryByUser(currentWeek.id, userId)
      : null;
    const totalWeeklyWins = weeklyEntries.filter(
      (entry) => entry?.qualified && entry.rank === 1,
    ).length;
    const guesses = userGuessesSnapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
    const soldPropertiesById = new Map(
      soldPropertiesSnapshot.docs
        .map(
          (document) =>
            withDocumentId(document.id, document.data()) as PropertyRecord,
        )
        .filter(
          (property) => property.soldPrice !== null && property.soldPrice > 0,
        )
        .map((property) => [property.id, property] as const),
    );
    const resolvedGuesses = guesses
      .map((guess) => {
        const property = soldPropertiesById.get(guess.propertyId);

        if (
          !property ||
          property.soldPrice === null ||
          property.soldPrice <= 0
        ) {
          return null;
        }

        return {
          guess,
          property,
          pctError: calculatePctErrorToSold(
            guess.bestGuess,
            property.soldPrice,
          ),
          rangeHit: isValueWithinSubmittedRange(
            property.soldPrice,
            guess.lowGuess,
            guess.highGuess,
          ),
        };
      })
      .filter(
        (
          entry,
        ): entry is {
          guess: GuessRecord;
          property: PropertyRecord;
          pctError: number;
          rangeHit: boolean;
        } => entry !== null,
      );
    const rangeHitRate =
      resolvedGuesses.length > 0
        ? resolvedGuesses.filter((entry) => entry.rangeHit).length /
          resolvedGuesses.length
        : null;
    const recentActualTrend = sortTrendPoints(
      resolvedGuesses.map((entry) => ({
        id: entry.property.id,
        label: entry.property.suburb || entry.property.addressLine || "Sold",
        value: entry.pctError,
        addressLine: entry.property.addressLine || entry.property.title,
        soldDate: entry.property.soldDate,
      })),
    ).slice(0, 6);

    return {
      currentWeeklyRank: currentWeeklyEntry?.rank ?? null,
      currentActualRank: actualEntry?.rank ?? null,
      totalWeeklyWins,
      totalPropertyWins: actualEntry?.propertyWins ?? 0,
      avgPctToMedian: seasonCrowdEntry?.avgPctToMedian ?? null,
      avgPctToActual: actualEntry?.avgPctToActual ?? null,
      rangeHitRate,
      totalGuessesSubmitted: guesses.length,
      recentActualTrend,
    };
  },
);
