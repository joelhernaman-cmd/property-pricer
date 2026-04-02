import "server-only";
import { cache } from "react";
import { withDocumentId, weeksCollection } from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import {
  getWeekLabel,
  sortWeeksByNumber,
  selectCurrentWeek,
} from "@/features/weeks/week-selectors";
import type { WeekDocument, WeekRecord } from "@/types/week";

export type CurrentWeekSnapshot = {
  currentWeek: WeekRecord | null;
  totalWeeks: number;
  weekLabel: string | null;
};

export const getAllWeeks = cache(async (): Promise<WeekRecord[]> => {
  const snapshot = await weeksCollection(getFirebaseAdminDb())
    .orderBy("weekNumber", "asc")
    .get();

  return sortWeeksByNumber(
    snapshot.docs.map(
      (document) => withDocumentId(document.id, document.data()) as WeekRecord,
    ),
  );
});

export const getCurrentWeekSnapshot = cache(
  async (): Promise<CurrentWeekSnapshot> => {
    const weeks = await getAllWeeks();
    const currentWeek = selectCurrentWeek(weeks);

    return {
      currentWeek,
      totalWeeks: weeks.length,
      weekLabel:
        currentWeek && weeks.length > 0
          ? getWeekLabel(currentWeek, weeks.length)
          : null,
    };
  },
);

export const getWeekById = cache(
  async (weekId: string): Promise<WeekRecord | null> => {
    const snapshot = await weeksCollection(getFirebaseAdminDb())
      .doc(weekId)
      .get();

    if (!snapshot.exists) {
      return null;
    }

    const data = snapshot.data();

    if (!data) {
      return null;
    }

    return withDocumentId(snapshot.id, data) as WeekDocument & { id: string };
  },
);
