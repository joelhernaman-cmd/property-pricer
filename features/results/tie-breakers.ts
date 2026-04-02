export type RangeThenTimeTieBreakEntry = {
  id: string;
  lowGuess: number;
  highGuess: number;
  finalSubmittedAt: Date;
};

export type LeaderboardTieBreakEntry = {
  id: string;
  qualifiedSubmissionCount: number;
  averageRangeWidth?: number | null;
  aggregateFinalSubmittedAt: Date;
};

function assertFiniteNumber(value: number, label: string) {
  if (!Number.isFinite(value)) {
    throw new Error(`${label} must be a finite number.`);
  }
}

function assertNonNegativeNumber(value: number, label: string) {
  assertFiniteNumber(value, label);

  if (value < 0) {
    throw new Error(`${label} must be zero or greater.`);
  }
}

function assertValidDate(value: Date, label: string) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new Error(`${label} must be a valid Date.`);
  }
}

export function calculateSubmittedRangeWidth(
  lowGuess: number,
  highGuess: number,
) {
  assertFiniteNumber(lowGuess, "Low guess");
  assertFiniteNumber(highGuess, "High guess");

  if (lowGuess > highGuess) {
    throw new Error("Low guess must be less than or equal to high guess.");
  }

  return highGuess - lowGuess;
}

export function isValueWithinSubmittedRange(
  value: number,
  lowGuess: number,
  highGuess: number,
) {
  assertFiniteNumber(value, "Target value");
  return (
    value >= lowGuess &&
    value <= highGuess &&
    calculateSubmittedRangeWidth(lowGuess, highGuess) >= 0
  );
}

export function compareRangeThenTimeTieBreak(
  left: RangeThenTimeTieBreakEntry,
  right: RangeThenTimeTieBreakEntry,
  targetValue: number,
) {
  assertFiniteNumber(targetValue, "Target value");
  assertValidDate(left.finalSubmittedAt, "Left final submission time");
  assertValidDate(right.finalSubmittedAt, "Right final submission time");

  const leftContainsTarget = isValueWithinSubmittedRange(
    targetValue,
    left.lowGuess,
    left.highGuess,
  );
  const rightContainsTarget = isValueWithinSubmittedRange(
    targetValue,
    right.lowGuess,
    right.highGuess,
  );

  if (leftContainsTarget !== rightContainsTarget) {
    return leftContainsTarget ? -1 : 1;
  }

  if (leftContainsTarget && rightContainsTarget) {
    const leftWidth = calculateSubmittedRangeWidth(
      left.lowGuess,
      left.highGuess,
    );
    const rightWidth = calculateSubmittedRangeWidth(
      right.lowGuess,
      right.highGuess,
    );

    if (leftWidth !== rightWidth) {
      return leftWidth - rightWidth;
    }
  }

  const submissionTimeDifference =
    left.finalSubmittedAt.getTime() - right.finalSubmittedAt.getTime();

  if (submissionTimeDifference !== 0) {
    return submissionTimeDifference;
  }

  return 0;
}

export function breakTieByRangeThenTime<T extends RangeThenTimeTieBreakEntry>(
  entries: readonly T[],
  targetValue: number,
) {
  return [...entries]
    .map((entry, index) => ({
      entry,
      index,
    }))
    .sort((left, right) => {
      const comparison = compareRangeThenTimeTieBreak(
        left.entry,
        right.entry,
        targetValue,
      );

      return comparison !== 0 ? comparison : left.index - right.index;
    })
    .map(({ entry }) => entry);
}

function normalizeAverageRangeWidth(value: number | null | undefined) {
  if (value === null || value === undefined) {
    return null;
  }

  assertNonNegativeNumber(value, "Average range width");
  return value;
}

export function compareLeaderboardTieBreak(
  left: LeaderboardTieBreakEntry,
  right: LeaderboardTieBreakEntry,
) {
  assertNonNegativeNumber(
    left.qualifiedSubmissionCount,
    "Left qualified submission count",
  );
  assertNonNegativeNumber(
    right.qualifiedSubmissionCount,
    "Right qualified submission count",
  );
  assertValidDate(
    left.aggregateFinalSubmittedAt,
    "Left aggregate final submission time",
  );
  assertValidDate(
    right.aggregateFinalSubmittedAt,
    "Right aggregate final submission time",
  );

  if (left.qualifiedSubmissionCount !== right.qualifiedSubmissionCount) {
    return right.qualifiedSubmissionCount - left.qualifiedSubmissionCount;
  }

  const leftAverageRangeWidth = normalizeAverageRangeWidth(
    left.averageRangeWidth,
  );
  const rightAverageRangeWidth = normalizeAverageRangeWidth(
    right.averageRangeWidth,
  );

  if (
    leftAverageRangeWidth !== null &&
    rightAverageRangeWidth !== null &&
    leftAverageRangeWidth !== rightAverageRangeWidth
  ) {
    return leftAverageRangeWidth - rightAverageRangeWidth;
  }

  const submissionTimeDifference =
    left.aggregateFinalSubmittedAt.getTime() -
    right.aggregateFinalSubmittedAt.getTime();

  if (submissionTimeDifference !== 0) {
    return submissionTimeDifference;
  }

  return 0;
}

export function breakLeaderboardTie<T extends LeaderboardTieBreakEntry>(
  entries: readonly T[],
) {
  return [...entries]
    .map((entry, index) => ({
      entry,
      index,
    }))
    .sort((left, right) => {
      const comparison = compareLeaderboardTieBreak(left.entry, right.entry);
      return comparison !== 0 ? comparison : left.index - right.index;
    })
    .map(({ entry }) => entry);
}
