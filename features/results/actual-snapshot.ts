import {
  isSeasonActualPropertyEligible,
  isSeasonActualQualified,
} from "./qualification";
import { calculatePctErrorToSold } from "./scoring";
import {
  breakTieByRangeThenTime,
  calculateSubmittedRangeWidth,
  compareLeaderboardTieBreak,
} from "./tie-breakers";
import type { ActualSeasonResultEntryDocument } from "../../types/results";

export type ActualSeasonScoringGuess = {
  id: string;
  userId: string;
  propertyId: string;
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  finalSubmittedAt: Date;
};

export type ActualSeasonScoringProperty = {
  id: string;
  soldPrice: number;
  soldDate: Date | null;
};

export type ScoredActualGuess<Guess extends ActualSeasonScoringGuess> = {
  guess: Guess;
  pctErrorToSold: number;
  finalSubmittedAt: Date;
};

export type ActualSeasonSnapshot = {
  eligibleSoldPropertyIds: string[];
  rankedEntries: ActualSeasonResultEntryDocument[];
};

function average(values: number[]) {
  if (values.length === 0) {
    return null;
  }

  return values.reduce((total, value) => total + value, 0) / values.length;
}

function isExactTie(left: number, right: number) {
  return Math.abs(left - right) < 1e-12;
}

function selectWinningScoredGuess<Guess extends ActualSeasonScoringGuess>(
  scoredGuesses: readonly ScoredActualGuess<Guess>[],
  soldPrice: number,
) {
  const sortedScoredGuesses = [...scoredGuesses].sort((left, right) => {
    if (left.pctErrorToSold !== right.pctErrorToSold) {
      return left.pctErrorToSold - right.pctErrorToSold;
    }

    return left.guess.userId.localeCompare(right.guess.userId);
  });
  const winningScore = sortedScoredGuesses[0];

  if (!winningScore) {
    return null;
  }

  const tiedGuesses = sortedScoredGuesses.filter((entry) =>
    isExactTie(entry.pctErrorToSold, winningScore.pctErrorToSold),
  );

  if (tiedGuesses.length === 1) {
    return tiedGuesses[0] ?? null;
  }

  const tieBrokenGuesses = breakTieByRangeThenTime(
    tiedGuesses.map((entry) => ({
      ...entry,
      id: entry.guess.id,
      lowGuess: entry.guess.lowGuess,
      highGuess: entry.guess.highGuess,
      finalSubmittedAt: entry.finalSubmittedAt,
    })),
    soldPrice,
  );

  return tieBrokenGuesses[0] ?? null;
}

export function scoreActualGuessesForProperty<
  Guess extends ActualSeasonScoringGuess,
>(guesses: readonly Guess[], soldPrice: number) {
  return guesses.map(
    (guess): ScoredActualGuess<Guess> => ({
      guess,
      pctErrorToSold: calculatePctErrorToSold(guess.bestGuess, soldPrice),
      finalSubmittedAt: guess.finalSubmittedAt,
    }),
  );
}

export function selectWinningActualGuess<
  Guess extends ActualSeasonScoringGuess,
>(guesses: readonly Guess[], soldPrice: number) {
  return selectWinningScoredGuess(
    scoreActualGuessesForProperty(guesses, soldPrice),
    soldPrice,
  );
}

export function computeActualSeasonSnapshot({
  soldProperties,
  guesses,
  finalWeekRevealAt,
  now,
}: {
  soldProperties: ActualSeasonScoringProperty[];
  guesses: ActualSeasonScoringGuess[];
  finalWeekRevealAt: Date | null;
  now: Date;
}): ActualSeasonSnapshot {
  const eligibleSoldProperties = soldProperties.filter((property) =>
    finalWeekRevealAt
      ? isSeasonActualPropertyEligible(
          property.soldDate,
          finalWeekRevealAt,
          now,
        )
      : true,
  );
  const totalSubmissionsByUserId = new Map<string, number>();
  const guessesByPropertyId = new Map<string, ActualSeasonScoringGuess[]>();

  for (const guess of guesses) {
    totalSubmissionsByUserId.set(
      guess.userId,
      (totalSubmissionsByUserId.get(guess.userId) ?? 0) + 1,
    );

    const propertyGuesses = guessesByPropertyId.get(guess.propertyId) ?? [];
    propertyGuesses.push(guess);
    guessesByPropertyId.set(guess.propertyId, propertyGuesses);
  }

  const soldGuessesByUserId = new Map<string, ActualSeasonScoringGuess[]>();
  const pctErrorsByUserId = new Map<string, number[]>();
  const propertyWinsByUserId = new Map<string, number>();

  for (const property of eligibleSoldProperties) {
    const propertyGuesses = guessesByPropertyId.get(property.id) ?? [];
    const scoredGuesses = scoreActualGuessesForProperty(
      propertyGuesses,
      property.soldPrice,
    );
    const winningGuess = selectWinningScoredGuess(
      scoredGuesses,
      property.soldPrice,
    );

    if (winningGuess) {
      propertyWinsByUserId.set(
        winningGuess.guess.userId,
        (propertyWinsByUserId.get(winningGuess.guess.userId) ?? 0) + 1,
      );
    }

    for (const scoredGuess of scoredGuesses) {
      const userGuesses =
        soldGuessesByUserId.get(scoredGuess.guess.userId) ?? [];
      userGuesses.push(scoredGuess.guess);
      soldGuessesByUserId.set(scoredGuess.guess.userId, userGuesses);

      const pctErrors = pctErrorsByUserId.get(scoredGuess.guess.userId) ?? [];
      pctErrors.push(scoredGuess.pctErrorToSold);
      pctErrorsByUserId.set(scoredGuess.guess.userId, pctErrors);
    }
  }

  const rankedEntries = Array.from(pctErrorsByUserId.entries())
    .map(([userId, pctErrors]) => {
      const userGuesses = soldGuessesByUserId.get(userId) ?? [];
      const avgPctToActual = average(pctErrors);

      if (avgPctToActual === null) {
        return null;
      }

      const resolvedCount = userGuesses.length;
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
        avgPctToActual,
        resolvedCount,
        propertyWins: propertyWinsByUserId.get(userId) ?? 0,
        qualified: isSeasonActualQualified(
          totalSubmissionsByUserId.get(userId) ?? 0,
          resolvedCount,
        ),
        averageRangeWidth,
        aggregateFinalSubmittedAt,
      };
    })
    .filter(
      (
        entry,
      ): entry is {
        userId: string;
        avgPctToActual: number;
        resolvedCount: number;
        propertyWins: number;
        qualified: boolean;
        averageRangeWidth: number | null;
        aggregateFinalSubmittedAt: Date;
      } => entry !== null,
    )
    .sort((left, right) => {
      if (left.qualified !== right.qualified) {
        return left.qualified ? -1 : 1;
      }

      if (left.avgPctToActual !== right.avgPctToActual) {
        return left.avgPctToActual - right.avgPctToActual;
      }

      const tieBreakResult = compareLeaderboardTieBreak(
        {
          id: left.userId,
          qualifiedSubmissionCount: left.resolvedCount,
          averageRangeWidth: left.averageRangeWidth,
          aggregateFinalSubmittedAt: left.aggregateFinalSubmittedAt,
        },
        {
          id: right.userId,
          qualifiedSubmissionCount: right.resolvedCount,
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
          avgPctToActual: entry.avgPctToActual,
          resolvedCount: entry.resolvedCount,
          propertyWins: entry.propertyWins,
          qualified: entry.qualified,
          rank: index + 1,
          computedAt: now,
        }) satisfies ActualSeasonResultEntryDocument,
    );

  return {
    eligibleSoldPropertyIds: eligibleSoldProperties.map(
      (property) => property.id,
    ),
    rankedEntries,
  };
}
