import "server-only";
import { cache } from "react";
import {
  guessesCollection,
  propertiesCollection,
  weeksCollection,
  withDocumentId,
} from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import {
  getGuessWindowState,
  validateGuessSubmissionInput,
  type GuessSubmissionInput,
  type GuessValidationErrors,
} from "@/features/guesses/guess-validation";
import { buildGuessUpsertPayload } from "@/features/guesses/guess-workflow";
import type { GuessRecord } from "@/types/guess";
import type { PropertyDocument } from "@/types/property";
import type { WeekDocument } from "@/types/week";

type UpsertGuessRequest = GuessSubmissionInput & {
  userId: string;
  propertyId: string;
};

export type UpsertGuessResult =
  | {
      ok: true;
      guess: GuessRecord;
      isNew: boolean;
    }
  | {
      ok: false;
      error: string;
      status: number;
      errors?: GuessValidationErrors;
    };

export const getUserWeekGuesses = cache(
  async (userId: string, weekId: string): Promise<GuessRecord[]> => {
    const snapshot = await guessesCollection(getFirebaseAdminDb())
      .where("weekId", "==", weekId)
      .where("userId", "==", userId)
      .get();

    return snapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
  },
);

export const getWeekGuesses = cache(
  async (weekId: string): Promise<GuessRecord[]> => {
    const snapshot = await guessesCollection(getFirebaseAdminDb())
      .where("weekId", "==", weekId)
      .get();

    return snapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
  },
);

export const getUserPropertyGuess = cache(
  async (userId: string, propertyId: string): Promise<GuessRecord | null> => {
    const snapshot = await guessesCollection(getFirebaseAdminDb())
      .where("propertyId", "==", propertyId)
      .where("userId", "==", userId)
      .limit(1)
      .get();
    const [document] = snapshot.docs;

    if (!document) {
      return null;
    }

    return withDocumentId(document.id, document.data());
  },
);

export async function upsertUserGuess({
  userId,
  propertyId,
  bestGuess,
  lowGuess,
  highGuess,
  note,
}: UpsertGuessRequest): Promise<UpsertGuessResult> {
  if (propertyId.trim().length === 0) {
    return {
      ok: false,
      error: "A property id is required to save a guess.",
      status: 400,
    };
  }

  const db = getFirebaseAdminDb();
  const propertySnapshot = await propertiesCollection(db).doc(propertyId).get();

  if (!propertySnapshot.exists) {
    return {
      ok: false,
      error: "This property could not be found.",
      status: 404,
    };
  }

  const propertyData = propertySnapshot.data();

  if (!propertyData) {
    return {
      ok: false,
      error: "This property could not be read.",
      status: 500,
    };
  }

  const property = withDocumentId(
    propertySnapshot.id,
    propertyData,
  ) as PropertyDocument & { id: string };

  if (!property.publishedAt) {
    return {
      ok: false,
      error: "This property is not available for player guesses.",
      status: 404,
    };
  }

  const weekSnapshot = await weeksCollection(db).doc(property.weekId).get();

  if (!weekSnapshot.exists) {
    return {
      ok: false,
      error: "The linked week for this property could not be found.",
      status: 404,
    };
  }

  const weekData = weekSnapshot.data();

  if (!weekData) {
    return {
      ok: false,
      error: "The linked week could not be read.",
      status: 500,
    };
  }

  const week = withDocumentId(weekSnapshot.id, weekData) as WeekDocument & {
    id: string;
  };
  const guessWindowState = getGuessWindowState({
    propertyStatus: property.status,
    opensAt: week.opensAt,
    locksAt: week.locksAt,
  });

  if (!guessWindowState.isEditable) {
    return {
      ok: false,
      error: guessWindowState.description,
      status: 403,
    };
  }

  const validation = validateGuessSubmissionInput({
    bestGuess,
    lowGuess,
    highGuess,
    note,
  });

  if (!validation.success) {
    return {
      ok: false,
      error: "Check your guess range and try again.",
      status: 400,
      errors: validation.errors,
    };
  }

  const collection = guessesCollection(db);
  const existingGuessSnapshot = await collection
    .where("propertyId", "==", property.id)
    .where("userId", "==", userId)
    .limit(1)
    .get();
  const [existingGuessDocument] = existingGuessSnapshot.docs;
  const now = new Date();
  const existingGuess = existingGuessDocument
    ? withDocumentId(existingGuessDocument.id, existingGuessDocument.data())
    : null;
  const payload = buildGuessUpsertPayload({
    userId,
    propertyId: property.id,
    weekId: property.weekId,
    validatedGuess: validation.data,
    now,
    existingGuess,
  });
  const guessReference = existingGuessDocument
    ? existingGuessDocument.ref
    : collection.doc(payload.documentId);

  await guessReference.set(payload.guessDocument);

  return {
    ok: true,
    guess: withDocumentId(guessReference.id, payload.guessDocument),
    isNew: payload.isNew,
  };
}
