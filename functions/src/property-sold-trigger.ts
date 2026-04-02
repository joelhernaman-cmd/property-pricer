import * as logger from "firebase-functions/logger";
import { onDocumentWritten } from "firebase-functions/v2/firestore";
import {
  activityCollection,
  getFunctionsFirestore,
} from "./shared/firestore.js";
import { recomputeActual } from "./recompute-actual.js";

function normalizeRelevantState(data: Record<string, unknown> | undefined) {
  return {
    addressLine:
      typeof data?.addressLine === "string" ? data.addressLine : null,
    status: typeof data?.status === "string" ? data.status : null,
    soldPrice: typeof data?.soldPrice === "number" ? data.soldPrice : null,
    title: typeof data?.title === "string" ? data.title : null,
    weekId: typeof data?.weekId === "string" ? data.weekId : null,
  };
}

function shouldRecomputeActual({
  before,
  after,
}: {
  before: ReturnType<typeof normalizeRelevantState>;
  after: ReturnType<typeof normalizeRelevantState>;
}) {
  const trackedStatuses = new Set(["sold", "withdrawn", "unresolved"]);
  const beforeTracked = before.status
    ? trackedStatuses.has(before.status)
    : false;
  const afterTracked = after.status ? trackedStatuses.has(after.status) : false;

  if (!beforeTracked && !afterTracked) {
    return false;
  }

  return before.status !== after.status || before.soldPrice !== after.soldPrice;
}

export const propertySoldTrigger = onDocumentWritten(
  "properties/{propertyId}",
  async (event) => {
    const before = normalizeRelevantState(event.data?.before.data());
    const after = normalizeRelevantState(event.data?.after.data());

    if (!shouldRecomputeActual({ before, after })) {
      return;
    }

    const result = await recomputeActual();
    const propertyTitle = after.addressLine ?? after.title ?? "Property";

    if (after.status === "sold" && after.soldPrice && after.soldPrice > 0) {
      await activityCollection(getFunctionsFirestore())
        .doc(`property-sold-${event.params.propertyId}`)
        .set({
          type: "property_sold",
          propertyId: event.params.propertyId,
          weekId: after.weekId,
          title: "Sold result is in",
          body: `${propertyTitle} sold for $${Math.round(after.soldPrice)}. The $5 result and actual standings are updated.`,
          createdAt: new Date(),
        });
    }

    if (after.status === "withdrawn") {
      await activityCollection(getFunctionsFirestore())
        .doc(`property-withdrawn-${event.params.propertyId}`)
        .set({
          type: "property_withdrawn",
          propertyId: event.params.propertyId,
          weekId: after.weekId,
          title: "Property withdrawn",
          body: `${propertyTitle} has been withdrawn and removed from actual-price scoring.`,
          createdAt: new Date(),
        });
    }

    logger.info("Property sold trigger recomputed actual results.", {
      propertyId: event.params.propertyId,
      status: result.status,
      processedPropertyCount: result.processedPropertyCount,
      rankedUserCount: result.rankedUserCount,
      computedAt: result.computedAt.toISOString(),
      reason: result.status === "skipped" ? result.reason : null,
    });
  },
);
