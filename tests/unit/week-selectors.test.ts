import assert from "node:assert/strict";
import test from "node:test";
import {
  selectCurrentWeek,
  selectRelevantWeeklyLeaderboardWeek,
} from "@/features/weeks/week-selectors";
import type { WeekRecord } from "@/types/week";

function createWeek({
  id,
  weekNumber,
  opensAt,
  locksAt,
  revealAt,
  isActive,
}: {
  id: string;
  weekNumber: number;
  opensAt: string;
  locksAt: string;
  revealAt: string;
  isActive: boolean;
}) {
  return {
    id,
    weekNumber,
    opensAt: new Date(opensAt),
    locksAt: new Date(locksAt),
    revealAt: new Date(revealAt),
    isActive,
    createdAt: new Date("2026-03-01T00:00:00.000Z"),
  } satisfies WeekRecord;
}

void test("selectCurrentWeek prefers the live time window over a stale active flag", () => {
  const weeks = [
    createWeek({
      id: "week-1",
      weekNumber: 1,
      opensAt: "2026-03-30T00:00:00.000Z",
      locksAt: "2026-04-02T08:00:00.000Z",
      revealAt: "2026-04-03T01:00:00.000Z",
      isActive: true,
    }),
    createWeek({
      id: "week-2",
      weekNumber: 2,
      opensAt: "2026-04-06T00:00:00.000Z",
      locksAt: "2026-04-09T08:00:00.000Z",
      revealAt: "2026-04-10T01:00:00.000Z",
      isActive: false,
    }),
  ];

  const currentWeek = selectCurrentWeek(
    weeks,
    new Date("2026-04-07T03:00:00.000Z"),
  );

  assert.equal(currentWeek?.id, "week-2");
});

void test("selectRelevantWeeklyLeaderboardWeek uses the latest revealed week when available", () => {
  const weeks = [
    createWeek({
      id: "week-1",
      weekNumber: 1,
      opensAt: "2026-03-30T00:00:00.000Z",
      locksAt: "2026-04-02T08:00:00.000Z",
      revealAt: "2026-04-03T01:00:00.000Z",
      isActive: false,
    }),
    createWeek({
      id: "week-2",
      weekNumber: 2,
      opensAt: "2026-04-06T00:00:00.000Z",
      locksAt: "2026-04-09T08:00:00.000Z",
      revealAt: "2026-04-10T01:00:00.000Z",
      isActive: true,
    }),
  ];

  const relevantWeek = selectRelevantWeeklyLeaderboardWeek(
    weeks,
    new Date("2026-04-11T03:00:00.000Z"),
  );

  assert.equal(relevantWeek?.id, "week-2");
});
