import assert from "node:assert/strict";
import test from "node:test";
import { computeWeeklyRevealSnapshot } from "../../functions/src/weekly-reveal";

void test("weekly reveal ranks qualified users ahead of non-qualified users and computes crowd medians", () => {
  const now = new Date("2026-04-10T01:00:00.000Z");
  const snapshot = computeWeeklyRevealSnapshot({
    propertyIds: ["p1", "p2", "p3", "p4", "p5"],
    guesses: [
      {
        userId: "qualified-user",
        propertyId: "p1",
        bestGuess: 100,
        lowGuess: 95,
        highGuess: 105,
        updatedAt: new Date("2026-04-09T01:00:00.000Z"),
      },
      {
        userId: "qualified-user",
        propertyId: "p2",
        bestGuess: 200,
        lowGuess: 190,
        highGuess: 210,
        updatedAt: new Date("2026-04-09T01:05:00.000Z"),
      },
      {
        userId: "qualified-user",
        propertyId: "p3",
        bestGuess: 300,
        lowGuess: 290,
        highGuess: 310,
        updatedAt: new Date("2026-04-09T01:10:00.000Z"),
      },
      {
        userId: "qualified-user",
        propertyId: "p4",
        bestGuess: 400,
        lowGuess: 390,
        highGuess: 410,
        updatedAt: new Date("2026-04-09T01:15:00.000Z"),
      },
      {
        userId: "non-qualified-user",
        propertyId: "p1",
        bestGuess: 100,
        lowGuess: 99,
        highGuess: 101,
        updatedAt: new Date("2026-04-09T02:00:00.000Z"),
      },
      {
        userId: "non-qualified-user",
        propertyId: "p2",
        bestGuess: 200,
        lowGuess: 199,
        highGuess: 201,
        updatedAt: new Date("2026-04-09T02:05:00.000Z"),
      },
      {
        userId: "non-qualified-user",
        propertyId: "p3",
        bestGuess: 300,
        lowGuess: 299,
        highGuess: 301,
        updatedAt: new Date("2026-04-09T02:10:00.000Z"),
      },
    ],
    now,
  });

  assert.equal(snapshot.crowdMedianByPropertyId.get("p1"), 100);
  assert.equal(snapshot.crowdMedianByPropertyId.get("p2"), 200);
  assert.equal(snapshot.crowdMedianByPropertyId.get("p3"), 300);
  assert.equal(snapshot.crowdMedianByPropertyId.get("p4"), 400);
  assert.equal(snapshot.crowdMedianByPropertyId.get("p5"), null);
  assert.equal(snapshot.rankedEntries.length, 2);
  assert.equal(snapshot.rankedEntries[0]?.userId, "qualified-user");
  assert.equal(snapshot.rankedEntries[0]?.qualified, true);
  assert.equal(snapshot.rankedEntries[0]?.submittedCount, 4);
  assert.equal(snapshot.rankedEntries[1]?.userId, "non-qualified-user");
  assert.equal(snapshot.rankedEntries[1]?.qualified, false);
  assert.equal(snapshot.rankedEntries[1]?.submittedCount, 3);
});
