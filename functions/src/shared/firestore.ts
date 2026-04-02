import { getApp, getApps, initializeApp } from "firebase-admin/app";
import {
  type DocumentData,
  type DocumentReference,
  Timestamp,
  getFirestore,
  type Firestore,
} from "firebase-admin/firestore";

export const FUNCTIONS_COLLECTION_IDS = {
  activity: "activity",
  analyticsEvents: "analyticsEvents",
  guesses: "guesses",
  properties: "properties",
  resultsActual: "resultsActual",
  resultsSeason: "resultsSeason",
  resultsWeekly: "resultsWeekly",
  weeks: "weeks",
} as const;

export const FUNCTIONS_RESULTS_COLLECTION_IDS = {
  actualSeasonDocument: "season",
  crowdSeasonDocument: "crowd",
  entries: "entries",
} as const;

export type FirestoreDateValue = Date | Timestamp | null | undefined;
export type BatchSetOperation = {
  reference: DocumentReference;
  data: DocumentData;
};

export type BatchDeleteOperation = {
  reference: DocumentReference;
};

const MAX_BATCH_OPERATIONS = 400;

export function getFunctionsFirestore() {
  const app = getApps().length > 0 ? getApp() : initializeApp();
  return getFirestore(app);
}

export function toDate(value: FirestoreDateValue) {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  return null;
}

export async function commitBatchOperations({
  setOperations,
  deleteOperations,
}: {
  setOperations: BatchSetOperation[];
  deleteOperations: BatchDeleteOperation[];
}) {
  const db = getFunctionsFirestore();
  const allOperations = [
    ...setOperations.map((operation) => ({
      type: "set" as const,
      operation,
    })),
    ...deleteOperations.map((operation) => ({
      type: "delete" as const,
      operation,
    })),
  ];

  for (
    let startIndex = 0;
    startIndex < allOperations.length;
    startIndex += MAX_BATCH_OPERATIONS
  ) {
    const batch = db.batch();
    const operations = allOperations.slice(
      startIndex,
      startIndex + MAX_BATCH_OPERATIONS,
    );

    for (const item of operations) {
      if (item.type === "set") {
        batch.set(item.operation.reference, item.operation.data, {
          merge: true,
        });
      } else {
        batch.delete(item.operation.reference);
      }
    }

    await batch.commit();
  }
}

export function weeksCollection(db: Firestore) {
  return db.collection(FUNCTIONS_COLLECTION_IDS.weeks);
}

export function activityCollection(db: Firestore) {
  return db.collection(FUNCTIONS_COLLECTION_IDS.activity);
}

export function analyticsEventsCollection(db: Firestore) {
  return db.collection(FUNCTIONS_COLLECTION_IDS.analyticsEvents);
}

export function propertiesCollection(db: Firestore) {
  return db.collection(FUNCTIONS_COLLECTION_IDS.properties);
}

export function guessesCollection(db: Firestore) {
  return db.collection(FUNCTIONS_COLLECTION_IDS.guesses);
}

export function resultsWeeklyEntriesCollection(db: Firestore, weekId: string) {
  return db
    .collection(FUNCTIONS_COLLECTION_IDS.resultsWeekly)
    .doc(weekId)
    .collection(FUNCTIONS_RESULTS_COLLECTION_IDS.entries);
}

export function resultsActualSeasonEntriesCollection(db: Firestore) {
  return db
    .collection(FUNCTIONS_COLLECTION_IDS.resultsActual)
    .doc(FUNCTIONS_RESULTS_COLLECTION_IDS.actualSeasonDocument)
    .collection(FUNCTIONS_RESULTS_COLLECTION_IDS.entries);
}

export function resultsSeasonCrowdEntriesCollection(db: Firestore) {
  return db
    .collection(FUNCTIONS_COLLECTION_IDS.resultsSeason)
    .doc(FUNCTIONS_RESULTS_COLLECTION_IDS.crowdSeasonDocument)
    .collection(FUNCTIONS_RESULTS_COLLECTION_IDS.entries);
}
