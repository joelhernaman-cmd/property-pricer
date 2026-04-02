import * as logger from "firebase-functions/logger";
import {
  commitBatchOperations,
  type FirestoreDateValue,
  getFunctionsFirestore,
  guessesCollection,
  propertiesCollection,
  resultsActualSeasonEntriesCollection,
  toDate,
  weeksCollection,
  type BatchSetOperation,
} from "./shared/firestore.js";
import {
  type ActualSeasonScoringGuess,
  type ActualSeasonScoringProperty,
  computeActualSeasonSnapshot,
} from "./shared/scoring.js";
export { computeActualSeasonSnapshot } from "./shared/scoring.js";

type RevealWeekRecord = {
  id: string;
  weekNumber: number;
  revealAt: Date;
};

export type RecomputeActualResult =
  | {
      status: "computed";
      processedPropertyCount: number;
      rankedUserCount: number;
      computedAt: Date;
    }
  | {
      status: "skipped";
      reason: "no-sold-properties";
      processedPropertyCount: 0;
      rankedUserCount: 0;
      computedAt: Date;
    };

function readString(value: unknown): string | null {
  return typeof value === "string" ? value : null;
}

function readNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function readFirestoreDate(value: unknown) {
  return toDate(value as FirestoreDateValue);
}

function parseSoldPropertyDocument(
  id: string,
  data: Record<string, unknown> | undefined,
): ActualSeasonScoringProperty | null {
  if (!data) {
    return null;
  }

  const soldPrice = readNumber(data.soldPrice);

  if (soldPrice === null || soldPrice <= 0) {
    return null;
  }

  return {
    id,
    soldPrice,
    soldDate: readFirestoreDate(data.soldDate),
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

function parseGuessDocument(
  id: string,
  data: Record<string, unknown> | undefined,
  now: Date,
): ActualSeasonScoringGuess | null {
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

export async function recomputeActual({
  now = new Date(),
}: {
  now?: Date;
} = {}): Promise<RecomputeActualResult> {
  const db = getFunctionsFirestore();
  const [
    weeksSnapshot,
    propertiesSnapshot,
    guessesSnapshot,
    existingResultsSnapshot,
  ] = await Promise.all([
    weeksCollection(db).get(),
    propertiesCollection(db).where("status", "==", "sold").get(),
    guessesCollection(db).get(),
    resultsActualSeasonEntriesCollection(db).get(),
  ]);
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
  const soldProperties = propertiesSnapshot.docs
    .map((document) =>
      parseSoldPropertyDocument(
        document.id,
        document.data() as Record<string, unknown> | undefined,
      ),
    )
    .filter(
      (property): property is ActualSeasonScoringProperty => property !== null,
    );

  if (soldProperties.length === 0) {
    const deleteOperations = existingResultsSnapshot.docs.map((document) => ({
      reference: document.ref,
    }));

    await commitBatchOperations({
      setOperations: [],
      deleteOperations,
    });

    return {
      status: "skipped",
      reason: "no-sold-properties",
      processedPropertyCount: 0,
      rankedUserCount: 0,
      computedAt: now,
    };
  }

  const guesses = guessesSnapshot.docs
    .map((document) =>
      parseGuessDocument(
        document.id,
        document.data() as Record<string, unknown> | undefined,
        now,
      ),
    )
    .filter((guess): guess is ActualSeasonScoringGuess => guess !== null);
  const actualSnapshot = computeActualSeasonSnapshot({
    soldProperties,
    guesses,
    finalWeekRevealAt: finalWeek?.revealAt ?? null,
    now,
  });
  const nextEntries = actualSnapshot.rankedEntries;

  if (actualSnapshot.eligibleSoldPropertyIds.length === 0) {
    const deleteOperations = existingResultsSnapshot.docs.map((document) => ({
      reference: document.ref,
    }));

    await commitBatchOperations({
      setOperations: [],
      deleteOperations,
    });

    return {
      status: "skipped",
      reason: "no-sold-properties",
      processedPropertyCount: 0,
      rankedUserCount: 0,
      computedAt: now,
    };
  }

  const setOperations: BatchSetOperation[] = [
    ...actualSnapshot.eligibleSoldPropertyIds.map((propertyId) => ({
      reference: propertiesCollection(db).doc(propertyId),
      data: {
        soldScoringComputedAt: now,
      },
    })),
    ...nextEntries.map((entry) => ({
      reference: resultsActualSeasonEntriesCollection(db).doc(entry.userId),
      data: entry,
    })),
  ];
  const nextUserIds = new Set(nextEntries.map((entry) => entry.userId));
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
    processedPropertyCount: actualSnapshot.eligibleSoldPropertyIds.length,
    rankedUserCount: nextEntries.length,
    computedAt: now,
  };
}

export async function logRecomputeActualRun() {
  const result = await recomputeActual();
  logger.info("Actual results recomputation completed.", {
    status: result.status,
    processedPropertyCount: result.processedPropertyCount,
    rankedUserCount: result.rankedUserCount,
    computedAt: result.computedAt.toISOString(),
    reason: result.status === "skipped" ? result.reason : null,
  });
}
