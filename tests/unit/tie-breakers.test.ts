import assert from "node:assert/strict";
import test from "node:test";
import {
  breakLeaderboardTie,
  breakTieByRangeThenTime,
  calculateSubmittedRangeWidth,
  compareLeaderboardTieBreak,
  compareRangeThenTimeTieBreak,
  isValueWithinSubmittedRange,
} from "@/features/results/tie-breakers";

void test("calculateSubmittedRangeWidth returns the width of a valid range", () => {
  assert.equal(calculateSubmittedRangeWidth(1_050_000, 1_150_000), 100_000);
});

void test("calculateSubmittedRangeWidth rejects an inverted range", () => {
  assert.throws(() => {
    calculateSubmittedRangeWidth(1_150_000, 1_050_000);
  }, /less than or equal/i);
});

void test("isValueWithinSubmittedRange checks the inclusive range boundaries", () => {
  assert.equal(
    isValueWithinSubmittedRange(1_100_000, 1_050_000, 1_150_000),
    true,
  );
  assert.equal(
    isValueWithinSubmittedRange(1_050_000, 1_050_000, 1_150_000),
    true,
  );
  assert.equal(
    isValueWithinSubmittedRange(1_200_000, 1_050_000, 1_150_000),
    false,
  );
});

void test("compareRangeThenTimeTieBreak prefers a range that contains the sold price", () => {
  const result = compareRangeThenTimeTieBreak(
    {
      id: "inside-range",
      lowGuess: 1_050_000,
      highGuess: 1_150_000,
      finalSubmittedAt: new Date("2026-03-03T01:00:00.000Z"),
    },
    {
      id: "outside-range",
      lowGuess: 1_160_000,
      highGuess: 1_220_000,
      finalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
    1_100_000,
  );

  assert.equal(result < 0, true);
});

void test("compareRangeThenTimeTieBreak prefers the narrower qualifying range before time", () => {
  const result = compareRangeThenTimeTieBreak(
    {
      id: "narrower",
      lowGuess: 1_080_000,
      highGuess: 1_120_000,
      finalSubmittedAt: new Date("2026-03-03T03:00:00.000Z"),
    },
    {
      id: "wider",
      lowGuess: 1_020_000,
      highGuess: 1_180_000,
      finalSubmittedAt: new Date("2026-03-03T01:00:00.000Z"),
    },
    1_100_000,
  );

  assert.equal(result < 0, true);
});

void test("compareRangeThenTimeTieBreak falls back to earlier final submission time", () => {
  const result = compareRangeThenTimeTieBreak(
    {
      id: "earlier",
      lowGuess: 1_050_000,
      highGuess: 1_150_000,
      finalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
    {
      id: "later",
      lowGuess: 1_050_000,
      highGuess: 1_150_000,
      finalSubmittedAt: new Date("2026-03-03T01:30:00.000Z"),
    },
    1_100_000,
  );

  assert.equal(result < 0, true);
});

void test("breakTieByRangeThenTime returns entries in the documented order", () => {
  const ordered = breakTieByRangeThenTime(
    [
      {
        id: "later",
        lowGuess: 1_050_000,
        highGuess: 1_150_000,
        finalSubmittedAt: new Date("2026-03-03T01:30:00.000Z"),
      },
      {
        id: "outside-range",
        lowGuess: 1_160_000,
        highGuess: 1_220_000,
        finalSubmittedAt: new Date("2026-03-03T00:10:00.000Z"),
      },
      {
        id: "narrower",
        lowGuess: 1_090_000,
        highGuess: 1_110_000,
        finalSubmittedAt: new Date("2026-03-03T02:30:00.000Z"),
      },
    ],
    1_100_000,
  );

  assert.deepEqual(
    ordered.map((entry) => entry.id),
    ["narrower", "later", "outside-range"],
  );
});

void test("compareLeaderboardTieBreak prefers more qualified submissions first", () => {
  const result = compareLeaderboardTieBreak(
    {
      id: "more-qualified",
      qualifiedSubmissionCount: 32,
      averageRangeWidth: 90_000,
      aggregateFinalSubmittedAt: new Date("2026-03-03T03:00:00.000Z"),
    },
    {
      id: "fewer-qualified",
      qualifiedSubmissionCount: 31,
      averageRangeWidth: 80_000,
      aggregateFinalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
  );

  assert.equal(result < 0, true);
});

void test("compareLeaderboardTieBreak uses narrower average range width when both are present", () => {
  const result = compareLeaderboardTieBreak(
    {
      id: "narrower",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: 85_000,
      aggregateFinalSubmittedAt: new Date("2026-03-03T03:00:00.000Z"),
    },
    {
      id: "wider",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: 105_000,
      aggregateFinalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
  );

  assert.equal(result < 0, true);
});

void test("compareLeaderboardTieBreak falls back to earlier aggregate submission time", () => {
  const result = compareLeaderboardTieBreak(
    {
      id: "earlier",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: null,
      aggregateFinalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
    {
      id: "later",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: null,
      aggregateFinalSubmittedAt: new Date("2026-03-03T01:30:00.000Z"),
    },
  );

  assert.equal(result < 0, true);
});

void test("breakLeaderboardTie preserves input order when the tie remains exact", () => {
  const ordered = breakLeaderboardTie([
    {
      id: "alpha",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: null,
      aggregateFinalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
    {
      id: "beta",
      qualifiedSubmissionCount: 30,
      averageRangeWidth: null,
      aggregateFinalSubmittedAt: new Date("2026-03-03T00:30:00.000Z"),
    },
  ]);

  assert.deepEqual(
    ordered.map((entry) => entry.id),
    ["alpha", "beta"],
  );
});
