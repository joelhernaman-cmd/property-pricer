import { addDays } from "../../lib/time/perth-time";

export const WEEKLY_MINIMUM_SUBMISSIONS = 4;
export const SEASON_CROWD_MINIMUM_SUBMISSIONS = 30;
export const SEASON_ACTUAL_MINIMUM_SUBMISSIONS = 30;
export const SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES = 15;
export const SEASON_MARKET_MASTER_SETTLEMENT_DAYS = 28;

function assertNonNegativeInteger(value: number, label: string) {
  if (!Number.isInteger(value) || value < 0) {
    throw new Error(`${label} must be a non-negative integer.`);
  }
}

function assertValidDate(value: Date, label: string) {
  if (!(value instanceof Date) || Number.isNaN(value.getTime())) {
    throw new Error(`${label} must be a valid Date.`);
  }
}

export function isWeeklyQualified(submittedCount: number) {
  assertNonNegativeInteger(submittedCount, "Submitted count");
  return submittedCount >= WEEKLY_MINIMUM_SUBMISSIONS;
}

export function isSeasonCrowdQualified(totalSubmissions: number) {
  assertNonNegativeInteger(totalSubmissions, "Total submissions");
  return totalSubmissions >= SEASON_CROWD_MINIMUM_SUBMISSIONS;
}

export function isSeasonActualQualified(
  totalSubmissions: number,
  resolvedCount: number,
) {
  assertNonNegativeInteger(totalSubmissions, "Total submissions");
  assertNonNegativeInteger(resolvedCount, "Resolved count");

  return (
    totalSubmissions >= SEASON_ACTUAL_MINIMUM_SUBMISSIONS &&
    resolvedCount >= SEASON_ACTUAL_MINIMUM_RESOLVED_PROPERTIES
  );
}

export function getSeasonMarketMasterCutoff(finalWeekEndsAt: Date) {
  assertValidDate(finalWeekEndsAt, "Final week end");
  return addDays(finalWeekEndsAt, SEASON_MARKET_MASTER_SETTLEMENT_DAYS);
}

export function isSeasonMarketMasterOpen(
  finalWeekEndsAt: Date,
  now = new Date(),
) {
  assertValidDate(now, "Current time");
  return (
    now.getTime() <= getSeasonMarketMasterCutoff(finalWeekEndsAt).getTime()
  );
}

export function isSeasonActualPropertyEligible(
  soldDate: Date | null,
  finalWeekEndsAt: Date,
  now = new Date(),
) {
  if (soldDate === null) {
    return false;
  }

  assertValidDate(soldDate, "Sold date");
  assertValidDate(now, "Current time");

  if (isSeasonMarketMasterOpen(finalWeekEndsAt, now)) {
    return true;
  }

  return (
    soldDate.getTime() <= getSeasonMarketMasterCutoff(finalWeekEndsAt).getTime()
  );
}
