import * as logger from "firebase-functions/logger";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { PERTH_TIME_ZONE } from "./shared/perth-time.js";
import {
  analyticsEventsCollection,
  activityCollection,
  commitBatchOperations,
  getFunctionsFirestore,
  guessesCollection,
  propertiesCollection,
  resultsWeeklyEntriesCollection,
  toDate,
  weeksCollection,
  type BatchSetOperation,
} from "./shared/firestore.js";
import {
  calculateMedian,
  calculatePctDifferenceToMedian,
  calculateSubmittedRangeWidth,
  compareLeaderboardTieBreak,
  isWeeklyQualified,
} from "./shared/scoring.js";
import { recomputeSeasonCrowd } from "./season-settlement.js";

type RevealWeekRecord = {
  id: string;
  weekNumber: number;
  revealAt: Date;
};

type WeeklyRevealEntry = {
  userId: string;
  avgPctToMedian: number;
  submittedCount: number;
  qualified: boolean;
  rank: number;
  computedAt: Date;
};

export type WeeklyRevealGuessInput = {
  userId: string;
  propertyId: string;
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  updatedAt: Date;
};

export type WeeklyRevealSnapshot = {
  crowdMedianByPropertyId: Map<string, number | null>;
  rankedEntries: WeeklyRevealEntry[];
};

export type WeeklyRevealResult =
  | {
      status: "computed";
      weekId: string;
      weekNumber: number;
      propertyCount: number;
      rankedUserCount: number;
      computedAt: Date;
    }
  | {
      status: "skipped";
      reason: "no-week-due";
      weekId: null;
      weekNumber: null;
      propertyCount: 0;
      rankedUserCount: 0;
      computedAt: Date;
    };

function getRevealWeekRecord(snapshot: {
  id: string;
  data(): Record<string, unknown> | undefined;
}) {
  const data = snapshot.data();
  const revealAt = toDate(data?.revealAt as Date | null | undefined);
  const weekNumber =
    typeof data?.weekNumber === "number" ? data.weekNumber : null;

  if (!revealAt || weekNumber === null) {
    return null;
  }

  return {
    id: snapshot.id,
    weekNumber,
    revealAt,
  } satisfies RevealWeekRecord;
}

function selectWeekToReveal(weeks: RevealWeekRecord[], now: Date) {
  const dueWeeks = weeks
    .filter((week) => week.revealAt.getTime() <= now.getTime())
    .sort((left, right) => right.revealAt.getTime() - left.revealAt.getTime());

  return dueWeeks[0] ?? null;
}

function average(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

export function computeWeeklyRevealSnapshot({
  propertyIds,
  guesses,
  now,
}: {
  propertyIds: string[];
  guesses: WeeklyRevealGuessInput[];
  now: Date;
}): WeeklyRevealSnapshot {
  const guessesByPropertyId = new Map<string, number[]>();
  const guessesByUserId = new Map<string, WeeklyRevealGuessInput[]>();

  for (const guess of guesses) {
    const propertyGuesses = guessesByPropertyId.get(guess.propertyId) ?? [];
    propertyGuesses.push(guess.bestGuess);
    guessesByPropertyId.set(guess.propertyId, propertyGuesses);

    const userGuesses = guessesByUserId.get(guess.userId) ?? [];
    userGuesses.push(guess);
    guessesByUserId.set(guess.userId, userGuesses);
  }

  const crowdMedianByPropertyId = new Map<string, number | null>();

  for (const propertyId of propertyIds) {
    const propertyGuesses = guessesByPropertyId.get(propertyId) ?? [];
    crowdMedianByPropertyId.set(
      propertyId,
      propertyGuesses.length > 0 ? calculateMedian(propertyGuesses) : null,
    );
  }

  const rankedEntries = Array.from(guessesByUserId.entries())
    .map(([userId, userGuesses]) => {
      const scoredDiffs = userGuesses
        .map((guess) => {
          const crowdMedian = crowdMedianByPropertyId.get(guess.propertyId);

          if (!crowdMedian || crowdMedian <= 0) {
            return null;
          }

          return calculatePctDifferenceToMedian(guess.bestGuess, crowdMedian);
        })
        .filter((value): value is number => value !== null);
      const avgPctToMedian = average(scoredDiffs);

      if (avgPctToMedian === null) {
        return null;
      }

      const submittedCount = userGuesses.length;

      return {
        userId,
        avgPctToMedian,
        submittedCount,
        qualified: isWeeklyQualified(submittedCount),
        averageRangeWidth:
          average(
            userGuesses.map((guess) =>
              calculateSubmittedRangeWidth(guess.lowGuess, guess.highGuess),
            ),
          ) ?? null,
        aggregateFinalSubmittedAt: new Date(
          Math.max(...userGuesses.map((guess) => guess.updatedAt.getTime())),
        ),
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        userId: string;
        avgPctToMedian: number;
        submittedCount: number;
        qualified: boolean;
        averageRangeWidth: number | null;
        aggregateFinalSubmittedAt: Date;
      } => entry !== null,
    )
    .sort((left, right) => {
      if (left.qualified !== right.qualified) {
        return left.qualified ? -1 : 1;
      }

      if (left.avgPctToMedian !== right.avgPctToMedian) {
        return left.avgPctToMedian - right.avgPctToMedian;
      }

      const tieBreakResult = compareLeaderboardTieBreak(
        {
          id: left.userId,
          qualifiedSubmissionCount: left.submittedCount,
          averageRangeWidth: left.averageRangeWidth,
          aggregateFinalSubmittedAt: left.aggregateFinalSubmittedAt,
        },
        {
          id: right.userId,
          qualifiedSubmissionCount: right.submittedCount,
          averageRangeWidth: right.averageRangeWidth,
          aggregateFinalSubmittedAt: right.aggregateFinalSubmittedAt,
        },
      );

      return tieBreakResult !== 0
        ? tieBreakResult
        : left.userId.localeCompare(right.userId);
    })
    .map(
      (entry, index) =>
        ({
          userId: entry.userId,
          avgPctToMedian: entry.avgPctToMedian,
          submittedCount: entry.submittedCount,
          qualified: entry.qualified,
          rank: index + 1,
          computedAt: now,
        }) satisfies WeeklyRevealEntry,
    );

  return {
    crowdMedianByPropertyId,
    rankedEntries,
  };
}

export async function weeklyReveal({
  now = new Date(),
}: {
  now?: Date;
} = {}): Promise<WeeklyRevealResult> {
  const db = getFunctionsFirestore();
  const weekSnapshot = await weeksCollection(db).get();
  const weeks = weekSnapshot.docs
    .map((document) =>
      getRevealWeekRecord({
        id: document.id,
        data: () => document.data(),
      }),
    )
    .filter((week): week is RevealWeekRecord => week !== null);
  const week = selectWeekToReveal(weeks, now);

  if (!week) {
    return {
      status: "skipped",
      reason: "no-week-due",
      weekId: null,
      weekNumber: null,
      propertyCount: 0,
      rankedUserCount: 0,
      computedAt: now,
    };
  }

  const [propertiesSnapshot, guessesSnapshot, existingResultsSnapshot] =
    await Promise.all([
      propertiesCollection(db)
        .where("weekId", "==", week.id)
        .where("publishedAt", "!=", null)
        .get(),
      guessesCollection(db).where("weekId", "==", week.id).get(),
      resultsWeeklyEntriesCollection(db, week.id).get(),
    ]);

  const weeklyGuesses: WeeklyRevealGuessInput[] = [];

  for (const guessDocument of guessesSnapshot.docs) {
    const data = guessDocument.data();
    const propertyId =
      typeof data.propertyId === "string" ? data.propertyId : null;
    const userId = typeof data.userId === "string" ? data.userId : null;
    const bestGuess =
      typeof data.bestGuess === "number" ? data.bestGuess : null;
    const lowGuess = typeof data.lowGuess === "number" ? data.lowGuess : null;
    const highGuess =
      typeof data.highGuess === "number" ? data.highGuess : null;
    const updatedAt =
      toDate(data.updatedAt as Date | null | undefined) ??
      toDate(data.submittedAt as Date | null | undefined);

    if (
      !propertyId ||
      !userId ||
      bestGuess === null ||
      lowGuess === null ||
      highGuess === null ||
      !updatedAt
    ) {
      continue;
    }

    weeklyGuesses.push({
      userId,
      propertyId,
      bestGuess,
      lowGuess,
      highGuess,
      updatedAt,
    });
  }

  const revealSnapshot = computeWeeklyRevealSnapshot({
    propertyIds: propertiesSnapshot.docs.map((document) => document.id),
    guesses: weeklyGuesses,
    now,
  });
  const propertySetOperations = propertiesSnapshot.docs.map((document) => {
    const crowdMedian =
      revealSnapshot.crowdMedianByPropertyId.get(document.id) ?? null;

    return {
      reference: document.ref,
      data: {
        crowdMedian,
        revealComputedAt: now,
      },
    } satisfies BatchSetOperation;
  });
  const resultSetOperations = revealSnapshot.rankedEntries.map((entry) => ({
    reference: resultsWeeklyEntriesCollection(db, week.id).doc(entry.userId),
    data: entry,
  }));
  const analyticsSetOperations = revealSnapshot.rankedEntries
    .filter((entry) => entry.qualified)
    .map((entry) => ({
      reference: analyticsEventsCollection(db).doc(
        `weekly-qualification-${week.id}-${entry.userId}`,
      ),
      data: {
        type: "weekly_qualification",
        userId: entry.userId,
        propertyId: null,
        weekId: week.id,
        source: "function",
        qualified: true,
        submittedCount: entry.submittedCount,
        rank: entry.rank,
        createdAt: now,
      },
    }));
  const rankedUserIds = new Set(
    revealSnapshot.rankedEntries.map((entry) => entry.userId),
  );
  const staleResultDeletes = existingResultsSnapshot.docs
    .filter((document) => !rankedUserIds.has(document.id))
    .map((document) => ({
      reference: document.ref,
    }));

  await commitBatchOperations({
    setOperations: [
      ...propertySetOperations,
      ...resultSetOperations,
      ...analyticsSetOperations,
    ],
    deleteOperations: staleResultDeletes,
  });

  await activityCollection(db)
    .doc(`weekly-reveal-${week.id}`)
    .set({
      type: "weekly_reveal",
      propertyId: null,
      weekId: week.id,
      title: `Week ${week.weekNumber} reveal is live`,
      body: `Crowd medians and weekly standings are now live for Week ${week.weekNumber}.`,
      createdAt: now,
    });

  await recomputeSeasonCrowd({ now });

  return {
    status: "computed",
    weekId: week.id,
    weekNumber: week.weekNumber,
    propertyCount: propertySetOperations.length,
    rankedUserCount: revealSnapshot.rankedEntries.length,
    computedAt: now,
  };
}

export const scheduledWeeklyReveal = onSchedule(
  {
    schedule: "0 9 * * 5",
    timeZone: PERTH_TIME_ZONE,
  },
  async () => {
    const result = await weeklyReveal();
    logger.info("Weekly reveal job completed.", {
      status: result.status,
      weekId: result.weekId,
      weekNumber: result.weekNumber,
      propertyCount: result.propertyCount,
      rankedUserCount: result.rankedUserCount,
      computedAt: result.computedAt.toISOString(),
      reason: result.status === "skipped" ? result.reason : null,
      timeZone: PERTH_TIME_ZONE,
    });
  },
);
