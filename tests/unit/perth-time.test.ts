import assert from "node:assert/strict";
import test from "node:test";
import {
  createUtcDateFromPerthParts,
  formatPerthDateKey,
  getCurrentPerthMondayDateKey,
  PERTH_TIME_ZONE,
} from "@/lib/time/perth-time";

void test("Perth time helpers use the expected timezone identifier", () => {
  assert.equal(PERTH_TIME_ZONE, "Australia/Perth");
});

void test("createUtcDateFromPerthParts converts Monday open time into UTC", () => {
  assert.equal(
    createUtcDateFromPerthParts(2026, 4, 6, 8, 0).toISOString(),
    "2026-04-06T00:00:00.000Z",
  );
});

void test("createUtcDateFromPerthParts converts Thursday lock time into UTC", () => {
  assert.equal(
    createUtcDateFromPerthParts(2026, 4, 9, 16, 0).toISOString(),
    "2026-04-09T08:00:00.000Z",
  );
});

void test("formatPerthDateKey rolls forward correctly across the UTC boundary", () => {
  assert.equal(
    formatPerthDateKey(new Date("2026-04-05T18:15:00.000Z")),
    "2026-04-06",
  );
});

void test("getCurrentPerthMondayDateKey returns the current Perth week start", () => {
  assert.equal(
    getCurrentPerthMondayDateKey(new Date("2026-04-09T07:59:59.000Z")),
    "2026-04-06",
  );
});
