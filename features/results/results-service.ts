import "server-only";
import { cache } from "react";
import {
  guessesCollection,
  propertiesCollection,
  resultsActualSeasonEntriesCollection,
  resultsSeasonCrowdEntriesCollection,
  resultsWeeklyEntriesCollection,
  withDocumentId,
} from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import { resolveUserIdentityMap } from "@/features/auth/auth-service";
import { getWeekGuesses } from "@/features/guesses/guess-service";
import {
  getPropertyById,
  getWeekProperties,
} from "@/features/properties/property-service";
import {
  getSeasonMarketMasterCutoff,
  isSeasonActualPropertyEligible,
} from "@/features/results/qualification";
import {
  calculatePctDifferenceToMedian,
  calculatePctErrorToSold,
} from "@/features/results/scoring";
import {
  computeActualSeasonSnapshot,
  selectWinningActualGuess,
} from "@/features/results/actual-snapshot";
import { getAllWeeks } from "@/features/weeks/week-service";
import { selectFinalWeek } from "@/features/weeks/week-selectors";
import type { GuessRecord } from "@/types/guess";
import type { PropertyRecord } from "@/types/property";
import type {
  ActualSeasonResultEntryRecord,
  SeasonCrowdResultEntryRecord,
  WeeklyResultEntryRecord,
} from "@/types/results";

export type WeeklyRevealPropertySnapshot = {
  property: PropertyRecord;
  guessCount: number;
  guesses: GuessRecord[];
  currentUserGuess: GuessRecord | null;
  currentUserPctToMedian: number | null;
};

export type SoldPropertyResultSnapshot = {
  property: PropertyRecord;
  soldPrice: number;
  totalGuesses: number;
  eligibleForActualScoring: boolean;
  marketCutoffAt: Date | null;
  currentUserGuess: GuessRecord | null;
  currentUserPctToSold: number | null;
  winnerUserId: string | null;
  winnerDisplayName: string | null;
  winnerGuess: GuessRecord | null;
  winnerPctToSold: number | null;
  crowdMedianPctToSold: number | null;
  currentUserActualEntry: ActualSeasonResultEntryRecord | null;
};

export type RecomputeActualResultsSummary = {
  processedPropertyCount: number;
  rankedUserCount: number;
  computedAt: Date;
};

function sortWeeklyResults(entries: WeeklyResultEntryRecord[]) {
  return [...entries].sort((left, right) => {
    if (left.rank !== right.rank) {
      return left.rank - right.rank;
    }

    return left.userId.localeCompare(right.userId);
  });
}

function sortActualResults(entries: ActualSeasonResultEntryRecord[]) {
  return [...entries].sort((left, right) => {
    if (left.rank !== right.rank) {
      return left.rank - right.rank;
    }

    return left.userId.localeCompare(right.userId);
  });
}

function sortSeasonCrowdResults(entries: SeasonCrowdResultEntryRecord[]) {
  return [...entries].sort((left, right) => {
    if (left.rank !== right.rank) {
      return left.rank - right.rank;
    }

    return left.userId.localeCompare(right.userId);
  });
}

function sortWeekProperties(properties: PropertyRecord[]) {
  return [...properties].sort((left, right) => {
    const leftPublishedAt =
      left.publishedAt?.getTime() ?? left.createdAt.getTime();
    const rightPublishedAt =
      right.publishedAt?.getTime() ?? right.createdAt.getTime();

    return leftPublishedAt - rightPublishedAt;
  });
}

function getFinalSubmittedAt(guess: GuessRecord) {
  return guess.finalLockedAt ?? guess.updatedAt;
}

function toActualScoringGuess(guess: GuessRecord) {
  return {
    ...guess,
    finalSubmittedAt: getFinalSubmittedAt(guess),
  };
}

export const getWeeklyResultEntries = cache(
  async (weekId: string): Promise<WeeklyResultEntryRecord[]> => {
    const snapshot = await resultsWeeklyEntriesCollection(
      getFirebaseAdminDb(),
      weekId,
    )
      .orderBy("rank", "asc")
      .get();

    return sortWeeklyResults(
      snapshot.docs.map((document) =>
        withDocumentId(document.id, document.data()),
      ),
    );
  },
);

export const getWeeklyResultEntryByUser = cache(
  async (
    weekId: string,
    userId: string,
  ): Promise<WeeklyResultEntryRecord | null> => {
    const snapshot = await resultsWeeklyEntriesCollection(
      getFirebaseAdminDb(),
      weekId,
    )
      .doc(userId)
      .get();

    if (!snapshot.exists) {
      return null;
    }

    const data = snapshot.data();

    if (!data) {
      return null;
    }

    return withDocumentId(snapshot.id, data);
  },
);

export const getActualResultEntries = cache(
  async (): Promise<ActualSeasonResultEntryRecord[]> => {
    const snapshot = await resultsActualSeasonEntriesCollection(
      getFirebaseAdminDb(),
    )
      .orderBy("rank", "asc")
      .get();

    return sortActualResults(
      snapshot.docs.map((document) =>
        withDocumentId(document.id, document.data()),
      ),
    );
  },
);

export const getActualResultEntryByUser = cache(
  async (userId: string): Promise<ActualSeasonResultEntryRecord | null> => {
    const snapshot = await resultsActualSeasonEntriesCollection(
      getFirebaseAdminDb(),
    )
      .doc(userId)
      .get();

    if (!snapshot.exists) {
      return null;
    }

    const data = snapshot.data();

    if (!data) {
      return null;
    }

    return withDocumentId(snapshot.id, data);
  },
);

export const getSeasonCrowdResultEntries = cache(
  async (): Promise<SeasonCrowdResultEntryRecord[]> => {
    const snapshot = await resultsSeasonCrowdEntriesCollection(
      getFirebaseAdminDb(),
    )
      .orderBy("rank", "asc")
      .get();

    return sortSeasonCrowdResults(
      snapshot.docs.map((document) =>
        withDocumentId(document.id, document.data()),
      ),
    );
  },
);

export const getSeasonCrowdResultEntryByUser = cache(
  async (userId: string): Promise<SeasonCrowdResultEntryRecord | null> => {
    const snapshot = await resultsSeasonCrowdEntriesCollection(
      getFirebaseAdminDb(),
    )
      .doc(userId)
      .get();

    if (!snapshot.exists) {
      return null;
    }

    const data = snapshot.data();

    if (!data) {
      return null;
    }

    return withDocumentId(snapshot.id, data);
  },
);

export const getWeeklyRevealProperties = cache(
  async (
    weekId: string,
    currentUserId: string,
  ): Promise<WeeklyRevealPropertySnapshot[]> => {
    const [properties, guesses] = await Promise.all([
      getWeekProperties(weekId),
      getWeekGuesses(weekId),
    ]);
    const publishedProperties = sortWeekProperties(
      properties.filter((property) => property.publishedAt !== null),
    );
    const guessesByPropertyId = new Map<string, GuessRecord[]>();

    for (const guess of guesses) {
      const propertyGuesses = guessesByPropertyId.get(guess.propertyId) ?? [];
      propertyGuesses.push(guess);
      guessesByPropertyId.set(guess.propertyId, propertyGuesses);
    }

    return publishedProperties.map((property) => {
      const propertyGuesses = guessesByPropertyId.get(property.id) ?? [];
      const currentUserGuess =
        propertyGuesses.find((guess) => guess.userId === currentUserId) ?? null;
      const currentUserPctToMedian =
        currentUserGuess && property.crowdMedian && property.crowdMedian > 0
          ? calculatePctDifferenceToMedian(
              currentUserGuess.bestGuess,
              property.crowdMedian,
            )
          : null;

      return {
        property,
        guessCount: propertyGuesses.length,
        guesses: propertyGuesses,
        currentUserGuess,
        currentUserPctToMedian,
      };
    });
  },
);

export async function recomputeActualSeasonResults(): Promise<RecomputeActualResultsSummary> {
  const db = getFirebaseAdminDb();
  const now = new Date();
  const [weeks, propertiesSnapshot, guessesSnapshot, existingResultsSnapshot] =
    await Promise.all([
      getAllWeeks(),
      propertiesCollection(db).where("status", "==", "sold").get(),
      guessesCollection(db).get(),
      resultsActualSeasonEntriesCollection(db).get(),
    ]);
  const finalWeek = selectFinalWeek(weeks);
  const soldProperties = propertiesSnapshot.docs
    .map(
      (document) =>
        withDocumentId(document.id, document.data()) as PropertyRecord,
    )
    .filter((property) => property.soldPrice !== null && property.soldPrice > 0)
    .map((property) => ({
      id: property.id,
      soldPrice: property.soldPrice as number,
      soldDate: property.soldDate,
    }));
  const actualSnapshot = computeActualSeasonSnapshot({
    soldProperties,
    guesses: guessesSnapshot.docs
      .map((document) => withDocumentId(document.id, document.data()))
      .map(toActualScoringGuess),
    finalWeekRevealAt: finalWeek?.revealAt ?? null,
    now,
  });

  const resultsCollection = resultsActualSeasonEntriesCollection(db);
  const batch = db.batch();
  const nextUserIds = new Set(
    actualSnapshot.rankedEntries.map((entry) => entry.userId),
  );

  for (const propertyId of actualSnapshot.eligibleSoldPropertyIds) {
    batch.set(
      propertiesCollection(db).doc(propertyId),
      {
        soldScoringComputedAt: now,
      },
      { merge: true },
    );
  }

  for (const entry of actualSnapshot.rankedEntries) {
    batch.set(resultsCollection.doc(entry.userId), entry);
  }

  for (const document of existingResultsSnapshot.docs) {
    if (!nextUserIds.has(document.id)) {
      batch.delete(document.ref);
    }
  }

  await batch.commit();

  return {
    processedPropertyCount: actualSnapshot.eligibleSoldPropertyIds.length,
    rankedUserCount: actualSnapshot.rankedEntries.length,
    computedAt: now,
  };
}

export const getSoldPropertyResultSnapshot = cache(
  async (
    propertyId: string,
    currentUserId: string,
  ): Promise<SoldPropertyResultSnapshot | null> => {
    const db = getFirebaseAdminDb();
    const [property, weeks] = await Promise.all([
      getPropertyById(propertyId),
      getAllWeeks(),
    ]);

    if (
      !property ||
      property.status !== "sold" ||
      property.soldPrice === null ||
      property.soldPrice <= 0
    ) {
      return null;
    }

    const finalWeek = selectFinalWeek(weeks);
    const marketCutoffAt = finalWeek
      ? getSeasonMarketMasterCutoff(finalWeek.revealAt)
      : null;
    const eligibleForActualScoring = finalWeek
      ? isSeasonActualPropertyEligible(property.soldDate, finalWeek.revealAt)
      : true;

    const guessesSnapshot = await guessesCollection(db)
      .where("propertyId", "==", propertyId)
      .get();
    const guesses = guessesSnapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
    const winningGuess = eligibleForActualScoring
      ? selectWinningActualGuess(
          guesses.map(toActualScoringGuess),
          property.soldPrice,
        )
      : null;
    const winnerUserId = winningGuess?.guess.userId ?? null;
    const identityMap = await resolveUserIdentityMap(
      winnerUserId ? [winnerUserId] : [],
    );
    const currentUserGuess =
      guesses.find((guess) => guess.userId === currentUserId) ?? null;
    const currentUserActualEntry =
      await getActualResultEntryByUser(currentUserId);

    return {
      property,
      soldPrice: property.soldPrice,
      totalGuesses: guesses.length,
      eligibleForActualScoring,
      marketCutoffAt,
      currentUserGuess,
      currentUserPctToSold: currentUserGuess
        ? calculatePctErrorToSold(
            currentUserGuess.bestGuess,
            property.soldPrice,
          )
        : null,
      winnerUserId,
      winnerDisplayName: winnerUserId
        ? (identityMap.get(winnerUserId)?.displayName ?? winnerUserId)
        : null,
      winnerGuess: winningGuess?.guess ?? null,
      winnerPctToSold: winningGuess?.pctErrorToSold ?? null,
      crowdMedianPctToSold:
        property.crowdMedian && property.crowdMedian > 0
          ? calculatePctErrorToSold(property.crowdMedian, property.soldPrice)
          : null,
      currentUserActualEntry,
    };
  },
);
