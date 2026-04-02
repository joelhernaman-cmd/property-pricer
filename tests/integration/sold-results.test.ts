import assert from "node:assert/strict";
import test from "node:test";
import { getSeasonMarketMasterCutoff } from "@/features/results/qualification";
import { computeActualSeasonSnapshot } from "../../functions/src/recompute-actual";

void test("actual sold-result recomputation freezes out properties sold after the season cutoff", () => {
  const finalWeekRevealAt = new Date("2026-05-22T01:00:00.000Z");
  const cutoffAt = getSeasonMarketMasterCutoff(finalWeekRevealAt);
  const now = new Date(cutoffAt.getTime() + 60_000);
  const soldProperties = Array.from({ length: 15 }, (_, index) => ({
    id: `eligible-${index + 1}`,
    soldPrice: 1_000_000 + index * 10_000,
    soldDate: new Date(cutoffAt.getTime() - 24 * 60 * 60 * 1000),
  })).concat([
    {
      id: "late-sale",
      soldPrice: 1_450_000,
      soldDate: new Date(cutoffAt.getTime() + 24 * 60 * 60 * 1000),
    },
  ]);
  const guesses = [
    ...Array.from({ length: 15 }, (_, index) => ({
      id: `eligible-a-${index + 1}`,
      userId: "user-a",
      propertyId: `eligible-${index + 1}`,
      bestGuess: 1_000_000 + index * 10_000,
      lowGuess: 995_000 + index * 10_000,
      highGuess: 1_005_000 + index * 10_000,
      finalSubmittedAt: new Date("2026-05-01T01:00:00.000Z"),
    })),
    ...Array.from({ length: 15 }, (_, index) => ({
      id: `eligible-b-${index + 1}`,
      userId: "user-b",
      propertyId: `eligible-${index + 1}`,
      bestGuess: 1_040_000 + index * 10_000,
      lowGuess: 1_030_000 + index * 10_000,
      highGuess: 1_050_000 + index * 10_000,
      finalSubmittedAt: new Date("2026-05-01T02:00:00.000Z"),
    })),
    ...Array.from({ length: 14 }, (_, index) => ({
      id: `extra-a-${index + 1}`,
      userId: "user-a",
      propertyId: `open-${index + 1}`,
      bestGuess: 900_000 + index,
      lowGuess: 890_000 + index,
      highGuess: 910_000 + index,
      finalSubmittedAt: new Date("2026-05-01T03:00:00.000Z"),
    })),
    ...Array.from({ length: 14 }, (_, index) => ({
      id: `extra-b-${index + 1}`,
      userId: "user-b",
      propertyId: `open-${index + 1}`,
      bestGuess: 920_000 + index,
      lowGuess: 910_000 + index,
      highGuess: 930_000 + index,
      finalSubmittedAt: new Date("2026-05-01T04:00:00.000Z"),
    })),
    {
      id: "late-a",
      userId: "user-a",
      propertyId: "late-sale",
      bestGuess: 1_300_000,
      lowGuess: 1_250_000,
      highGuess: 1_350_000,
      finalSubmittedAt: new Date("2026-05-01T05:00:00.000Z"),
    },
    {
      id: "late-b",
      userId: "user-b",
      propertyId: "late-sale",
      bestGuess: 1_450_000,
      lowGuess: 1_440_000,
      highGuess: 1_460_000,
      finalSubmittedAt: new Date("2026-05-01T06:00:00.000Z"),
    },
  ];

  const snapshot = computeActualSeasonSnapshot({
    soldProperties,
    guesses,
    finalWeekRevealAt,
    now,
  });

  assert.equal(snapshot.eligibleSoldPropertyIds.includes("late-sale"), false);
  assert.equal(snapshot.eligibleSoldPropertyIds.length, 15);
  assert.equal(snapshot.rankedEntries.length, 2);
  assert.equal(snapshot.rankedEntries[0]?.userId, "user-a");
  assert.equal(snapshot.rankedEntries[0]?.qualified, true);
  assert.equal(snapshot.rankedEntries[0]?.resolvedCount, 15);
  assert.equal(snapshot.rankedEntries[0]?.propertyWins, 15);
  assert.equal(snapshot.rankedEntries[1]?.userId, "user-b");
});
