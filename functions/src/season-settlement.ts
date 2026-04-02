import * as logger from "firebase-functions/logger";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { PERTH_TIME_ZONE } from "./shared/perth-time.js";
import {
  commitBatchOperations,
  type FirestoreDateValue,
  getFunctionsFirestore,
  guessesCollection,
  propertiesCollection,
  resultsSeasonCrowdEntriesCollection,
  toDate,
  weeksCollection,
} from "./shared/firestore.js";
import {
  calculatePctDifferenceToMedian,
  calculateSubmittedRangeWidth,
  compareLeaderboardTieBreak,
  getSeasonMarketMasterCutoff,
  isSeasonCrowdQualified,
  isSeasonMarketMasterOpen,
} from "./shared/scoring.js";
import {
  recomputeActual,
  type RecomputeActualResult,
} from "./recompute-actual.js";

type CrowdPropertyRecord = {
  id: string;
  crowdMedian: number;
};

type GuessForCrowd = {
  id: string;
  userId: string;
  propertyId: string;
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  finalSubmittedAt: Date;
};

type RevealWeekRecord = {
  id: string;
  weekNumber: number;
  revealAt: Date;
};

export type RecomputeSeasonCrowdResult =
  | {
      status: "computed";
      propertyCount: number;
      rankedUserCount: number;
      computedAt: Date;
    }
  | {
      status: "skipped";
      reason: "no-revealed-properties";
      propertyCount: 0;
      rankedUserCount: 0;
      computedAt: Date;
    };

export type SeasonSettlementResult =
  | {
      status: "settled";
      cutoffAt: Date;
      crowd: RecomputeSeasonCrowdResult;
      market: RecomputeActualResult;
      computedAt: Date;
    }
  | {
      status: "skipped";
      reason: "cutoff-not-reached" | "no-final-week";
      cutoffAt: Date | null;
      computedAt: Date;
    };

function average(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readFirestoreDate(value: unknown) {
  return toDate(value as FirestoreDateValue);
}

function parseCrowdPropertyDocument(
  id: string,
  data: Record<string, unknown> | undefined,
): CrowdPropertyRecord | null {
  if (!data) {
    return null;
  }

  const crowdMedian = readNumber(data.crowdMedian);

  if (crowdMedian === null || crowdMedian <= 0) {
    return null;
  }

  return {
    id,
    crowdMedian,
  };
}

function parseGuessDocument(
  id: string,
  data: Record<string, unknown> | undefined,
  now: Date,
): GuessForCrowd | null {
  if (!data) {
    return null;
  }

  const userId = readString(data.userId);
  const propertyId = readString(data.propertyId);
  const bestGuess = readNumber(data.bestGuess);
  const lowGuess = readNumber(data.lowGuess);
  const highGuess = readNumber(data.highGuess);

  if (
    userId === null ||
    propertyId === null ||
    bestGuess === null ||
    lowGuess === null ||
    highGuess === null
  ) {
    return null;
  }

  return {
    id,
    userId,
    propertyId,
    bestGuess,
    lowGuess,
    highGuess,
    finalSubmittedAt:
      readFirestoreDate(data.finalLockedAt) ??
      readFirestoreDate(data.updatedAt) ??
      readFirestoreDate(data.submittedAt) ??
      now,
  };
}

function parseRevealWeekDocument(
  id: string,
  data: Record<string, unknown> | undefined,
): RevealWeekRecord | null {
  if (!data) {
    return null;
  }

  const weekNumber = readNumber(data.weekNumber);
  const revealAt = readFirestoreDate(data.revealAt);

  if (weekNumber === null || !revealAt) {
    return null;
  }

  return {
    id,
    weekNumber,
    revealAt,
  };
}

function selectFinalWeek(weeks: RevealWeekRecord[]) {
  return (
    [...weeks].sort((left, right) => right.weekNumber - left.weekNumber)[0] ??
    null
  );
}

export async function recomputeSeasonCrowd({
  now = new Date(),
}: {
  now?: Date;
} = {}): Promise<RecomputeSeasonCrowdResult> {
  const db = getFunctionsFirestore();
  const [propertiesSnapshot, guessesSnapshot, existingResultsSnapshot] =
    await Promise.all([
      propertiesCollection(db).get(),
      guessesCollection(db).get(),
      resultsSeasonCrowdEntriesCollection(db).get(),
    ]);
  const crowdProperties = propertiesSnapshot.docs
    .map((document) =>
      parseCrowdPropertyDocument(
        document.id,
        document.data() as Record<string, unknown> | undefined,
      ),
    )
    .filter((property): property is CrowdPropertyRecord => property !== null);

  if (crowdProperties.length === 0) {
    const deleteOperations = existingResultsSnapshot.docs.map((document) => ({
      reference: document.ref,
    }));

    await commitBatchOperations({
      setOperations: [],
      deleteOperations,
    });

    return {
      status: "skipped",
      reason: "no-revealed-properties",
      propertyCount: 0,
      rankedUserCount: 0,
      computedAt: now,
    };
  }

  const crowdMedianByPropertyId = new Map(
    crowdProperties.map((property) => [property.id, property.crowdMedian]),
  );
  const guesses = guessesSnapshot.docs
    .map((document) =>
      parseGuessDocument(
        document.id,
        document.data() as Record<string, unknown> | undefined,
        now,
      ),
    )
    .filter((guess): guess is GuessForCrowd => guess !== null)
    .filter((guess) => crowdMedianByPropertyId.has(guess.propertyId));

  const guessesByUserId = new Map<string, GuessForCrowd[]>();

  for (const guess of guesses) {
    const userGuesses = guessesByUserId.get(guess.userId) ?? [];
    userGuesses.push(guess);
    guessesByUserId.set(guess.userId, userGuesses);
  }

  const nextEntries = Array.from(guessesByUserId.entries())
    .map(([userId, userGuesses]) => {
      const pctDiffs = userGuesses
        .map((guess) => {
          const crowdMedian = crowdMedianByPropertyId.get(guess.propertyId);

          if (!crowdMedian || crowdMedian <= 0) {
            return null;
          }

          return calculatePctDifferenceToMedian(guess.bestGuess, crowdMedian);
        })
        .filter((value): value is number => value !== null);
      const avgPctToMedian = average(pctDiffs);

      if (avgPctToMedian === null) {
        return null;
      }

      const totalValidSubmissions = userGuesses.length;
      const aggregateFinalSubmittedAt = new Date(
        Math.max(
          ...userGuesses.map((guess) => guess.finalSubmittedAt.getTime()),
        ),
      );
      const averageRangeWidth =
        average(
          userGuesses.map((guess) =>
            calculateSubmittedRangeWidth(guess.lowGuess, guess.highGuess),
          ),
        ) ?? null;

      return {
        userId,
        avgPctToMedian,
        totalValidSubmissions,
        qualified: isSeasonCrowdQualified(totalValidSubmissions),
        averageRangeWidth,
        aggregateFinalSubmittedAt,
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        userId: string;
        avgPctToMedian: number;
        totalValidSubmissions: number;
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
          qualifiedSubmissionCount: left.totalValidSubmissions,
          averageRangeWidth: left.averageRangeWidth,
          aggregateFinalSubmittedAt: left.aggregateFinalSubmittedAt,
        },
        {
          id: right.userId,
          qualifiedSubmissionCount: right.totalValidSubmissions,
          averageRangeWidth: right.averageRangeWidth,
          aggregateFinalSubmittedAt: right.aggregateFinalSubmittedAt,
        },
      );

      return tieBreakResult !== 0
        ? tieBreakResult
        : left.userId.localeCompare(right.userId);
    })
    .map((entry, index) => ({
      userId: entry.userId,
      avgPctToMedian: entry.avgPctToMedian,
      totalValidSubmissions: entry.totalValidSubmissions,
      qualified: entry.qualified,
      rank: index + 1,
      computedAt: now,
    }));

  const nextUserIds = new Set(nextEntries.map((entry) => entry.userId));
  const setOperations = nextEntries.map((entry) => ({
    reference: resultsSeasonCrowdEntriesCollection(db).doc(entry.userId),
    data: entry,
  }));
  const deleteOperations = existingResultsSnapshot.docs
    .filter((document) => !nextUserIds.has(document.id))
    .map((document) => ({
      reference: document.ref,
    }));

  await commitBatchOperations({
    setOperations,
    deleteOperations,
  });

  return {
    status: "computed",
    propertyCount: crowdProperties.length,
    rankedUserCount: nextEntries.length,
    computedAt: now,
  };
}

export async function seasonSettlement({
  now = new Date(),
}: {
  now?: Date;
} = {}): Promise<SeasonSettlementResult> {
  const db = getFunctionsFirestore();
  const weeksSnapshot = await weeksCollection(db).get();
  const finalWeek = selectFinalWeek(
    weeksSnapshot.docs
      .map((document) =>
        parseRevealWeekDocument(
          document.id,
          document.data() as Record<string, unknown> | undefined,
        ),
      )
      .filter((week): week is RevealWeekRecord => week !== null),
  );

  if (!finalWeek) {
    return {
      status: "skipped",
      reason: "no-final-week",
      cutoffAt: null,
      computedAt: now,
    };
  }

  const cutoffAt = getSeasonMarketMasterCutoff(finalWeek.revealAt);

  if (isSeasonMarketMasterOpen(finalWeek.revealAt, now)) {
    return {
      status: "skipped",
      reason: "cutoff-not-reached",
      cutoffAt,
      computedAt: now,
    };
  }

  const [crowd, market] = await Promise.all([
    recomputeSeasonCrowd({ now }),
    recomputeActual({ now }),
  ]);

  return {
    status: "settled",
    cutoffAt,
    crowd,
    market,
    computedAt: now,
  };
}

export const scheduledSeasonSettlement = onSchedule(
  {
    schedule: "0 9 * * *",
    timeZone: PERTH_TIME_ZONE,
  },
  async () => {
    const result = await seasonSettlement();
    logger.info("Season settlement check completed.", {
      status: result.status,
      cutoffAt: result.cutoffAt?.toISOString() ?? null,
      computedAt: result.computedAt.toISOString(),
      reason: result.status === "skipped" ? result.reason : null,
      crowdStatus: result.status === "settled" ? result.crowd.status : null,
      marketStatus: result.status === "settled" ? result.market.status : null,
      timeZone: PERTH_TIME_ZONE,
    });
  },
);
