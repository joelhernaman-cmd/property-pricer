import assert from "node:assert/strict";
import test from "node:test";
import {
  getSeasonMarketMasterCutoff,
  isSeasonActualPropertyEligible,
  isSeasonActualQualified,
  isSeasonCrowdQualified,
  isSeasonMarketMasterOpen,
  isWeeklyQualified,
  SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES,
  SEASON_ACTUAL_MINIMUM_SUBMISSIONS,
  SEASON_CROWD_MINIMUM_SUBMISSIONS,
  SEASON_MARKET_MASTER_SETTLEMENT_DAYS,
  WEEKLY_MINIMUM_SUBMISSIONS,
} from "@/features/results/qualification";

void test("isWeeklyQualified enforces the 4-of-5 threshold", () => {
  assert.equal(isWeeklyQualified(WEEKLY_MINIMUM_SUBMISSIONS - 1), false);
  assert.equal(isWeeklyQualified(WEEKLY_MINIMUM_SUBMISSIONS), true);
});

void test("isSeasonCrowdQualified enforces the season submission threshold", () => {
  assert.equal(
    isSeasonCrowdQualified(SEASON_CROWD_MINIMUM_SUBMISSIONS - 1),
    false,
  );
  assert.equal(isSeasonCrowdQualified(SEASON_CROWD_MINIMUM_SUBMISSIONS), true);
});

void test("isSeasonActualQualified requires both total submissions and resolved properties", () => {
  assert.equal(
    isSeasonActualQualified(
      SEASON_ACTUAL_MINIMUM_SUBMISSIONS - 1,
      SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES,
    ),
    false,
  );
  assert.equal(
    isSeasonActualQualified(
      SEASON_ACTUAL_MINIMUM_SUBMISSIONS,
      SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES - 1,
    ),
    false,
  );
  assert.equal(
    isSeasonActualQualified(
      SEASON_ACTUAL_MINIMUM_SUBMISSIONS,
      SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES,
    ),
    true,
  );
});

void test("qualification functions reject negative or non-integer counts", () => {
  assert.throws(() => {
    isWeeklyQualified(-1);
  }, /non-negative integer/i);

  assert.throws(() => {
    isSeasonCrowdQualified(3.5);
  }, /non-negative integer/i);

  assert.throws(() => {
    isSeasonActualQualified(30, -2);
  }, /non-negative integer/i);
});

void test("getSeasonMarketMasterCutoff adds the documented 4-week settlement window", () => {
  const finalWeekEndsAt = new Date("2026-05-22T01:00:00.000Z");
  const cutoffAt = getSeasonMarketMasterCutoff(finalWeekEndsAt);

  assert.equal(
    cutoffAt.toISOString(),
    new Date(
      finalWeekEndsAt.getTime() +
        SEASON_MARKET_MASTER_SETTLEMENT_DAYS * 24 * 60 * 60 * 1000,
    ).toISOString(),
  );
});

void test("isSeasonMarketMasterOpen stays open through the cutoff moment", () => {
  const finalWeekEndsAt = new Date("2026-05-22T01:00:00.000Z");
  const cutoffAt = getSeasonMarketMasterCutoff(finalWeekEndsAt);

  assert.equal(
    isSeasonMarketMasterOpen(finalWeekEndsAt, new Date(cutoffAt)),
    true,
  );
  assert.equal(
    isSeasonMarketMasterOpen(finalWeekEndsAt, new Date(cutoffAt.getTime() + 1)),
    false,
  );
});

void test("isSeasonActualPropertyEligible freezes out properties sold after the cutoff", () => {
  const finalWeekEndsAt = new Date("2026-05-22T01:00:00.000Z");
  const cutoffAt = getSeasonMarketMasterCutoff(finalWeekEndsAt);

  assert.equal(
    isSeasonActualPropertyEligible(
      new Date(cutoffAt.getTime() + 60_000),
      finalWeekEndsAt,
      new Date(cutoffAt.getTime() + 60_000),
    ),
    false,
  );
  assert.equal(
    isSeasonActualPropertyEligible(
      new Date(cutoffAt.getTime() - 60_000),
      finalWeekEndsAt,
      new Date(cutoffAt.getTime() + 60_000),
    ),
    true,
  );
  assert.equal(
    isSeasonActualPropertyEligible(
      new Date(cutoffAt.getTime() + 60_000),
      finalWeekEndsAt,
      new Date(cutoffAt.getTime() - 60_000),
    ),
    true,
  );
});
