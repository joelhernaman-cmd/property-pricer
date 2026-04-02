import assert from "node:assert/strict";
import test from "node:test";
import { buildGuessUpsertPayload } from "@/features/guesses/guess-workflow";
import {
  getGuessWindowState,
  validateGuessSubmissionInput,
} from "@/features/guesses/guess-validation";

void test("guess flow builds a new guess payload while the window is open", () => {
  const opensAt = new Date("2026-04-06T00:00:00.000Z");
  const locksAt = new Date("2026-04-09T08:00:00.000Z");
  const now = new Date("2026-04-08T04:30:00.000Z");
  const windowState = getGuessWindowState({
    propertyStatus: "open",
    opensAt,
    locksAt,
    now,
  });

  assert.equal(windowState.isEditable, true);

  const validation = validateGuessSubmissionInput({
    bestGuess: "990000",
    lowGuess: "950000",
    highGuess: "1050000",
    note: "Strong owner-occupier appeal",
  });

  assert.equal(validation.success, true);

  if (!validation.success) {
    return;
  }

  const payload = buildGuessUpsertPayload({
    userId: "user-1",
    propertyId: "property-1",
    weekId: "week-1",
    validatedGuess: validation.data,
    now,
    existingGuess: null,
  });

  assert.equal(payload.isNew, true);
  assert.equal(payload.documentId, "week-1__property-1__user-1");
  assert.equal(
    payload.guessDocument.submittedAt.toISOString(),
    now.toISOString(),
  );
  assert.equal(payload.guessDocument.finalLockedAt, null);
  assert.equal(payload.guessDocument.note, "Strong owner-occupier appeal");
});

void test("guess flow preserves first submission timestamps when a user edits before lock", () => {
  const firstSubmittedAt = new Date("2026-04-07T01:00:00.000Z");
  const finalLockedAt = new Date("2026-04-09T08:00:00.000Z");
  const now = new Date("2026-04-08T05:30:00.000Z");
  const validation = validateGuessSubmissionInput({
    bestGuess: "1010000",
    lowGuess: "980000",
    highGuess: "1080000",
    note: "Updated after second look",
  });

  assert.equal(validation.success, true);

  if (!validation.success) {
    return;
  }

  const payload = buildGuessUpsertPayload({
    userId: "user-1",
    propertyId: "property-1",
    weekId: "week-1",
    validatedGuess: validation.data,
    now,
    existingGuess: {
      id: "week-1__property-1__user-1",
      userId: "user-1",
      propertyId: "property-1",
      weekId: "week-1",
      bestGuess: 1000000,
      lowGuess: 960000,
      highGuess: 1070000,
      note: "Original note",
      submittedAt: firstSubmittedAt,
      updatedAt: firstSubmittedAt,
      finalLockedAt,
    },
  });

  assert.equal(payload.isNew, false);
  assert.equal(payload.documentId, "week-1__property-1__user-1");
  assert.equal(
    payload.guessDocument.submittedAt.toISOString(),
    firstSubmittedAt.toISOString(),
  );
  assert.equal(
    payload.guessDocument.finalLockedAt?.toISOString(),
    finalLockedAt.toISOString(),
  );
  assert.equal(
    payload.guessDocument.updatedAt.toISOString(),
    now.toISOString(),
  );
});

void test("guess flow becomes read-only once the lock time is reached", () => {
  const locksAt = new Date("2026-04-09T08:00:00.000Z");
  const windowState = getGuessWindowState({
    propertyStatus: "open",
    opensAt: new Date("2026-04-06T00:00:00.000Z"),
    locksAt,
    now: new Date(locksAt),
  });

  assert.equal(windowState.isEditable, false);
  assert.equal(windowState.state, "locked");
});
