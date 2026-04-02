import type { DocumentReference } from "firebase-admin/firestore";
import * as logger from "firebase-functions/logger";
import { onSchedule } from "firebase-functions/v2/scheduler";
import { PERTH_TIME_ZONE } from "./shared/perth-time.js";
import {
  getFunctionsFirestore,
  guessesCollection,
  propertiesCollection,
  toDate,
  weeksCollection,
} from "./shared/firestore.js";

type ActiveWeekLockRecord = {
  id: string;
  weekNumber: number;
  locksAt: Date;
};

type BatchUpdateOperation = {
  reference: DocumentReference;
  data: Record<string, Date | null | string>;
};

export type WeeklyLockResult =
  | {
      status: "locked";
      weekId: string;
      weekNumber: number;
      effectiveLockAt: Date;
      lockedPropertyCount: number;
      stampedGuessCount: number;
    }
  | {
      status: "skipped";
      reason: "no-active-week" | "lock-not-due";
      weekId: string | null;
      weekNumber: number | null;
      effectiveLockAt: Date | null;
      lockedPropertyCount: 0;
      stampedGuessCount: 0;
    };

const MAX_BATCH_OPERATIONS = 400;

function getActiveWeekLockRecord(snapshot: {
  id: string;
  data(): Record<string, unknown> | undefined;
}): ActiveWeekLockRecord | null {
  const data = snapshot.data();
  const locksAt = toDate(data?.locksAt as Date | null | undefined);
  const weekNumber =
    typeof data?.weekNumber === "number" ? data.weekNumber : null;
  const isActive = data?.isActive === true;

  if (!isActive || !locksAt || weekNumber === null) {
    return null;
  }

  return {
    id: snapshot.id,
    weekNumber,
    locksAt,
  };
}

function selectWeekToLock(weeks: ActiveWeekLockRecord[], now: Date) {
  const dueWeeks = weeks
    .filter((week) => week.locksAt.getTime() <= now.getTime())
    .sort((left, right) => right.locksAt.getTime() - left.locksAt.getTime());

  if (dueWeeks.length > 0) {
    return dueWeeks[0] as ActiveWeekLockRecord;
  }

  const upcomingWeeks = [...weeks].sort(
    (left, right) => left.locksAt.getTime() - right.locksAt.getTime(),
  );

  return upcomingWeeks[0] ?? null;
}

async function commitBatchUpdates(operations: BatchUpdateOperation[]) {
  if (operations.length === 0) {
    return;
  }

  const db = getFunctionsFirestore();

  for (
    let startIndex = 0;
    startIndex < operations.length;
    startIndex += MAX_BATCH_OPERATIONS
  ) {
    const batch = db.batch();
    const batchOperations = operations.slice(
      startIndex,
      startIndex + MAX_BATCH_OPERATIONS,
    );

    for (const operation of batchOperations) {
      batch.update(operation.reference, operation.data);
    }

    await batch.commit();
  }
}

export async function weeklyLock({
  now = new Date(),
}: {
  now?: Date;
} = {}): Promise<WeeklyLockResult> {
  const db = getFunctionsFirestore();
  const activeWeekSnapshot = await weeksCollection(db)
    .where("isActive", "==", true)
    .get();
  const activeWeeks = activeWeekSnapshot.docs
    .map((document) =>
      getActiveWeekLockRecord({
        id: document.id,
        data: () => document.data(),
      }),
    )
    .filter((week): week is ActiveWeekLockRecord => week !== null);
  const week = selectWeekToLock(activeWeeks, now);

  if (!week) {
    return {
      status: "skipped",
      reason: "no-active-week",
      weekId: null,
      weekNumber: null,
      effectiveLockAt: null,
      lockedPropertyCount: 0,
      stampedGuessCount: 0,
    };
  }

  if (now.getTime() < week.locksAt.getTime()) {
    return {
      status: "skipped",
      reason: "lock-not-due",
      weekId: week.id,
      weekNumber: week.weekNumber,
      effectiveLockAt: week.locksAt,
      lockedPropertyCount: 0,
      stampedGuessCount: 0,
    };
  }

  const [openPropertiesSnapshot, unlockedGuessesSnapshot] = await Promise.all([
    propertiesCollection(db)
      .where("weekId", "==", week.id)
      .where("status", "==", "open")
      .get(),
    guessesCollection(db)
      .where("weekId", "==", week.id)
      .where("finalLockedAt", "==", null)
      .get(),
  ]);

  const propertyUpdates = openPropertiesSnapshot.docs.map((document) => ({
    reference: document.ref,
    data: {
      status: "locked",
      lockedAt: week.locksAt,
      updatedAt: now,
    },
  }));
  const guessUpdates = unlockedGuessesSnapshot.docs.map((document) => ({
    reference: document.ref,
    data: {
      finalLockedAt: week.locksAt,
    },
  }));

  await commitBatchUpdates([...propertyUpdates, ...guessUpdates]);

  return {
    status: "locked",
    weekId: week.id,
    weekNumber: week.weekNumber,
    effectiveLockAt: week.locksAt,
    lockedPropertyCount: propertyUpdates.length,
    stampedGuessCount: guessUpdates.length,
  };
}

export const scheduledWeeklyLock = onSchedule(
  {
    schedule: "0 16 * * 4",
    timeZone: PERTH_TIME_ZONE,
  },
  async () => {
    const result = await weeklyLock();
    logger.info("Weekly lock job completed.", {
      status: result.status,
      weekId: result.weekId,
      weekNumber: result.weekNumber,
      lockedPropertyCount: result.lockedPropertyCount,
      stampedGuessCount: result.stampedGuessCount,
      effectiveLockAt:
        result.effectiveLockAt instanceof Date
          ? result.effectiveLockAt.toISOString()
          : null,
      reason: result.status === "skipped" ? result.reason : null,
      timeZone: PERTH_TIME_ZONE,
    });
  },
);
