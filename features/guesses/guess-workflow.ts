import type { GuessDocument, GuessRecord } from "@/types/guess";
import type { ValidatedGuessSubmission } from "@/features/guesses/guess-validation";

type GuessUpsertPayloadInput = {
  userId: string;
  propertyId: string;
  weekId: string;
  validatedGuess: ValidatedGuessSubmission;
  now: Date;
  existingGuess: GuessRecord | null;
};

export type GuessUpsertPayload = {
  documentId: string;
  guessDocument: GuessDocument;
  isNew: boolean;
};

export function buildGuessDocumentId({
  userId,
  propertyId,
  weekId,
}: {
  userId: string;
  propertyId: string;
  weekId: string;
}) {
  return `${weekId}__${propertyId}__${userId}`;
}

export function buildGuessUpsertPayload({
  userId,
  propertyId,
  weekId,
  validatedGuess,
  now,
  existingGuess,
}: GuessUpsertPayloadInput): GuessUpsertPayload {
  return {
    documentId:
      existingGuess?.id ??
      buildGuessDocumentId({
        userId,
        propertyId,
        weekId,
      }),
    guessDocument: {
      userId,
      propertyId,
      weekId,
      bestGuess: validatedGuess.bestGuess,
      lowGuess: validatedGuess.lowGuess,
      highGuess: validatedGuess.highGuess,
      note: validatedGuess.note,
      submittedAt: existingGuess?.submittedAt ?? now,
      updatedAt: now,
      finalLockedAt: existingGuess?.finalLockedAt ?? null,
    },
    isNew: existingGuess === null,
  };
}
