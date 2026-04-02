import "server-only";
import { cache } from "react";
import { activityCollection, withDocumentId } from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import type { ActivityRecord } from "@/types/activity";

export type ActivityInput = {
  id?: string;
  type: ActivityRecord["type"];
  propertyId?: string | null;
  weekId?: string | null;
  title: string;
  body: string;
  createdAt?: Date;
};

export const getLatestActivity = cache(
  async (limitCount = 2): Promise<ActivityRecord[]> => {
    const snapshot = await activityCollection(getFirebaseAdminDb())
      .orderBy("createdAt", "desc")
      .limit(limitCount)
      .get();

    return snapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
  },
);

export async function upsertActivity({
  id,
  type,
  propertyId = null,
  weekId = null,
  title,
  body,
  createdAt = new Date(),
}: ActivityInput) {
  const collection = activityCollection(getFirebaseAdminDb());
  const reference = id ? collection.doc(id) : collection.doc();

  await reference.set({
    type,
    propertyId,
    weekId,
    title,
    body,
    createdAt,
  });

  return reference.id;
}
