import "server-only";
import { cache } from "react";
import type { DocumentSnapshot } from "firebase-admin/firestore";
import {
  propertiesCollection,
  weeksCollection,
  withDocumentId,
} from "@/lib/db/converters";
import { getFirebaseAdminDb } from "@/lib/firebase/admin";
import { getPublishedHomeProperties } from "@/features/properties/property-selectors";
import {
  detectSourceSite,
  type AdminPropertyDraft,
} from "@/features/properties/property-parser";
import {
  normalizePropertyTags,
  parsePropertyTagsInput,
} from "@/features/properties/property-tags";
import type {
  PropertyDocument,
  PropertyRecord,
  PropertyStatus,
  SourceSite,
} from "@/types/property";
import type { WeekDocument, WeekRecord } from "@/types/week";

type AdminPropertyFieldErrors = Partial<
  Record<keyof AdminPropertyDraft | "form", string>
>;

type PublishAdminPropertyInput = {
  draft: AdminPropertyDraft;
  createdBy: string;
};

type UpdateAdminPropertyInput = {
  propertyId: string;
  draft: AdminPropertyDraft;
};

type UpdateAdminPropertyStatusInput = {
  propertyId: string;
  status: Extract<PropertyStatus, "sold" | "withdrawn" | "unresolved">;
  soldPrice?: number | null;
};

export type PublishAdminPropertyResult =
  | {
      ok: true;
      propertyId: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
      fieldErrors?: AdminPropertyFieldErrors;
    };

export type UpdateAdminPropertyResult =
  | {
      ok: true;
      propertyId: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
      fieldErrors?: AdminPropertyFieldErrors;
    };

export type UpdateAdminPropertyStatusResult =
  | {
      ok: true;
      propertyId: string;
    }
  | {
      ok: false;
      error: string;
      status: number;
      fieldErrors?: Partial<
        Record<"propertyId" | "status" | "soldPrice", string>
      >;
    };

export type AdminPropertyListItem = {
  id: string;
  weekId: string;
  weekNumber: number | null;
  weekLabel: string;
  addressLine: string;
  suburb: string;
  sourceSite: SourceSite;
  status: PropertyStatus;
  publishedAt: Date | null;
  soldPrice: number | null;
  updatedAt: Date;
};

function parseOptionalNumber(value: number | string | null | undefined) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const cleaned = value.trim().replace(/[^\d.-]/g, "");

    if (cleaned.length === 0) {
      return null;
    }

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function cleanText(value: string | null | undefined) {
  return value?.trim() ?? "";
}

function cleanOptionalText(value: string | null | undefined) {
  const cleaned = cleanText(value);
  return cleaned.length > 0 ? cleaned : null;
}

function parseAbsoluteUrl(value: string | null | undefined) {
  const cleaned = cleanText(value);

  if (cleaned.length === 0) {
    return null;
  }

  try {
    return new URL(cleaned).toString();
  } catch {
    return null;
  }
}

function sanitizeSourceSite(value: string, sourceUrl: string): SourceSite {
  if (value === "realestate" || value === "domain" || value === "other") {
    return value;
  }

  return detectSourceSite(sourceUrl);
}

function sanitizeStatus(value: string): PropertyStatus {
  return value === "open" ||
    value === "locked" ||
    value === "sold" ||
    value === "withdrawn" ||
    value === "unresolved"
    ? value
    : "open";
}

function sanitizeStringArray(values: string[]) {
  return Array.from(
    new Set(
      values.map((value) => value.trim()).filter((value) => value.length > 0),
    ),
  );
}

function sanitizeGalleryImageUrls(values: string[]) {
  return sanitizeStringArray(
    values
      .map((value) => parseAbsoluteUrl(value))
      .filter((value): value is string => value !== null),
  ).slice(0, 12);
}

function normalizeDraftFields(draft: AdminPropertyDraft) {
  const sourceUrl = parseAbsoluteUrl(draft.sourceUrl);
  const title = cleanText(draft.title);
  const addressLine = cleanText(draft.addressLine);
  const suburb = cleanText(draft.suburb);
  const state = cleanText(draft.state).toUpperCase();
  const postcode = cleanText(draft.postcode);
  const listingText = cleanOptionalText(draft.listingText);
  const heroImageUrl = parseAbsoluteUrl(draft.heroImageUrl);
  const galleryImageUrls = sanitizeGalleryImageUrls(draft.galleryImageUrls);
  const tags = Array.isArray(draft.tags)
    ? normalizePropertyTags(draft.tags)
    : parsePropertyTagsInput("");

  return {
    weekId: cleanText(draft.weekId),
    sourceSite: sanitizeSourceSite(
      draft.sourceSite,
      sourceUrl ?? draft.sourceUrl,
    ),
    sourceUrl,
    title,
    addressLine,
    suburb,
    state: state || "WA",
    postcode,
    beds: parseOptionalNumber(draft.beds),
    baths: parseOptionalNumber(draft.baths),
    cars: parseOptionalNumber(draft.cars),
    landSize: parseOptionalNumber(draft.landSize),
    propertyType: cleanOptionalText(draft.propertyType),
    lat: parseOptionalNumber(draft.lat),
    lng: parseOptionalNumber(draft.lng),
    heroImageUrl,
    galleryImageUrls,
    tags,
    listingText,
    status: sanitizeStatus(draft.status),
  };
}

function validateNormalizedDraft(
  normalized: ReturnType<typeof normalizeDraftFields>,
) {
  const fieldErrors: AdminPropertyFieldErrors = {};

  if (!normalized.weekId) {
    fieldErrors.weekId = "Assign the property to a week before saving.";
  }

  if (!normalized.sourceUrl) {
    fieldErrors.sourceUrl = "A valid listing URL is required.";
  }

  if (!normalized.title && !normalized.addressLine) {
    fieldErrors.title = "Add a title or address before saving.";
  }

  if (!normalized.addressLine) {
    fieldErrors.addressLine = "Address is required before saving.";
  }

  return fieldErrors;
}

function mapPropertySnapshot(snapshot: DocumentSnapshot<PropertyDocument>) {
  if (!snapshot.exists) {
    return null;
  }

  const data = snapshot.data();

  if (!data) {
    return null;
  }

  return withDocumentId(snapshot.id, data) as PropertyDocument & { id: string };
}

function mapWeekSnapshot(snapshot: DocumentSnapshot<WeekDocument>) {
  if (!snapshot.exists) {
    return null;
  }

  const data = snapshot.data();

  if (!data) {
    return null;
  }

  return withDocumentId(snapshot.id, data) as WeekDocument & { id: string };
}

function toAdminDraft(property: PropertyRecord): AdminPropertyDraft {
  return {
    weekId: property.weekId,
    sourceSite: property.sourceSite,
    sourceUrl: property.sourceUrl,
    title: property.title,
    addressLine: property.addressLine,
    suburb: property.suburb,
    state: property.state,
    postcode: property.postcode,
    beds: property.beds,
    baths: property.baths,
    cars: property.cars,
    landSize: property.landSize,
    propertyType: property.propertyType,
    lat: property.lat,
    lng: property.lng,
    heroImageUrl: property.heroImageUrl,
    galleryImageUrls: property.galleryImageUrls,
    tags: property.tags,
    listingText: property.listingText,
    status: property.status,
    parseStatus: "success",
    warnings: [],
  };
}

async function getWeekRecordOrError(weekId: string) {
  const weekSnapshot = await weeksCollection(getFirebaseAdminDb())
    .doc(weekId)
    .get();

  if (!weekSnapshot.exists) {
    return {
      ok: false as const,
      error: "The selected week does not exist.",
      status: 404,
      fieldErrors: {
        weekId: "Choose a valid week from the current schedule.",
      } satisfies AdminPropertyFieldErrors,
    };
  }

  const week = mapWeekSnapshot(weekSnapshot);

  if (!week) {
    return {
      ok: false as const,
      error: "The selected week could not be loaded.",
      status: 500,
    };
  }

  return {
    ok: true as const,
    week,
  };
}

async function buildPropertyDocumentForSave({
  draft,
  createdBy,
  existingProperty,
}: {
  draft: AdminPropertyDraft;
  createdBy: string;
  existingProperty?: PropertyRecord | null;
}) {
  const normalized = normalizeDraftFields(draft);
  const fieldErrors = validateNormalizedDraft(normalized);

  if (Object.keys(fieldErrors).length > 0) {
    return {
      ok: false as const,
      error: "Review the highlighted fields before saving.",
      status: 400,
      fieldErrors,
    };
  }

  const weekResult = await getWeekRecordOrError(normalized.weekId);

  if (!weekResult.ok) {
    return weekResult;
  }

  const now = new Date();
  const baseProperty: PropertyDocument = {
    weekId: normalized.weekId,
    sourceSite: normalized.sourceSite,
    sourceUrl: normalized.sourceUrl as string,
    title: normalized.title || normalized.addressLine,
    addressLine: normalized.addressLine,
    suburb: normalized.suburb,
    state: normalized.state,
    postcode: normalized.postcode,
    beds: normalized.beds,
    baths: normalized.baths,
    cars: normalized.cars,
    landSize: normalized.landSize,
    propertyType: normalized.propertyType,
    lat: normalized.lat,
    lng: normalized.lng,
    heroImageUrl:
      normalized.heroImageUrl ?? normalized.galleryImageUrls[0] ?? null,
    galleryImageUrls: sanitizeStringArray(normalized.galleryImageUrls),
    tags: normalized.tags,
    listingText: normalized.listingText,
    status: normalized.status,
    publishedAt: existingProperty?.publishedAt ?? now,
    lockedAt:
      normalized.status === "open"
        ? null
        : (existingProperty?.lockedAt ?? weekResult.week.locksAt),
    soldPrice:
      normalized.status === "sold"
        ? (existingProperty?.soldPrice ?? null)
        : null,
    soldDate:
      normalized.status === "sold"
        ? (existingProperty?.soldDate ?? null)
        : null,
    removedReason:
      normalized.status === "withdrawn" || normalized.status === "unresolved"
        ? (existingProperty?.removedReason ?? normalized.status)
        : null,
    createdBy: existingProperty?.createdBy ?? createdBy,
    createdAt: existingProperty?.createdAt ?? now,
    updatedAt: now,
    crowdMedian: existingProperty?.crowdMedian ?? null,
    revealComputedAt: existingProperty?.revealComputedAt ?? null,
    soldScoringComputedAt:
      normalized.status === "sold" ||
      normalized.status === "withdrawn" ||
      normalized.status === "unresolved"
        ? null
        : (existingProperty?.soldScoringComputedAt ?? null),
  };

  return {
    ok: true as const,
    propertyDocument: baseProperty,
  };
}

export const getPropertyById = cache(
  async (propertyId: string): Promise<PropertyRecord | null> => {
    const snapshot = await propertiesCollection(getFirebaseAdminDb())
      .doc(propertyId)
      .get();

    return mapPropertySnapshot(snapshot);
  },
);

export const getWeekProperties = cache(
  async (weekId: string): Promise<PropertyRecord[]> => {
    const snapshot = await propertiesCollection(getFirebaseAdminDb())
      .where("weekId", "==", weekId)
      .get();

    return snapshot.docs.map((document) =>
      withDocumentId(document.id, document.data()),
    );
  },
);

export const getPublishedWeekHomeProperties = cache(
  async (weekId: string): Promise<PropertyRecord[]> =>
    getPublishedHomeProperties(await getWeekProperties(weekId)),
);

export const getAdminProperties = cache(
  async (): Promise<AdminPropertyListItem[]> => {
    const db = getFirebaseAdminDb();
    const [propertiesSnapshot, weeksSnapshot] = await Promise.all([
      propertiesCollection(db).get(),
      weeksCollection(db).orderBy("weekNumber", "asc").get(),
    ]);
    const weeksById = new Map(
      weeksSnapshot.docs.map((document) => [
        document.id,
        withDocumentId(document.id, document.data()) as WeekRecord,
      ]),
    );

    return propertiesSnapshot.docs
      .map(
        (document) =>
          withDocumentId(document.id, document.data()) as PropertyRecord,
      )
      .map((property) => {
        const week = weeksById.get(property.weekId);

        return {
          id: property.id,
          weekId: property.weekId,
          weekNumber: week?.weekNumber ?? null,
          weekLabel: week ? `Week ${week.weekNumber}` : "Unassigned",
          addressLine: property.addressLine || property.title,
          suburb: property.suburb,
          sourceSite: property.sourceSite,
          status: property.status,
          publishedAt: property.publishedAt,
          soldPrice: property.soldPrice,
          updatedAt: property.updatedAt,
        } satisfies AdminPropertyListItem;
      })
      .sort((left, right) => {
        const leftWeek = left.weekNumber ?? -1;
        const rightWeek = right.weekNumber ?? -1;

        if (leftWeek !== rightWeek) {
          return rightWeek - leftWeek;
        }

        return right.updatedAt.getTime() - left.updatedAt.getTime();
      });
  },
);

export async function publishAdminProperty({
  draft,
  createdBy,
}: PublishAdminPropertyInput): Promise<PublishAdminPropertyResult> {
  const saveResult = await buildPropertyDocumentForSave({
    draft,
    createdBy,
  });

  if (!saveResult.ok) {
    return saveResult;
  }

  const reference = await propertiesCollection(getFirebaseAdminDb()).add(
    saveResult.propertyDocument,
  );

  return {
    ok: true,
    propertyId: reference.id,
  };
}

export async function updateAdminProperty({
  propertyId,
  draft,
}: UpdateAdminPropertyInput): Promise<UpdateAdminPropertyResult> {
  if (propertyId.trim().length === 0) {
    return {
      ok: false,
      error: "A property id is required to save changes.",
      status: 400,
      fieldErrors: {
        form: "A property id is required to save changes.",
      },
    };
  }

  const existingProperty = await getPropertyById(propertyId);

  if (!existingProperty) {
    return {
      ok: false,
      error: "This property could not be found.",
      status: 404,
      fieldErrors: {
        form: "This property could not be found.",
      },
    };
  }

  const saveResult = await buildPropertyDocumentForSave({
    draft,
    createdBy: existingProperty.createdBy,
    existingProperty,
  });

  if (!saveResult.ok) {
    return saveResult;
  }

  await propertiesCollection(getFirebaseAdminDb())
    .doc(propertyId)
    .set(saveResult.propertyDocument);

  return {
    ok: true,
    propertyId,
  };
}

export async function updateAdminPropertyStatus({
  propertyId,
  status,
  soldPrice,
}: UpdateAdminPropertyStatusInput): Promise<UpdateAdminPropertyStatusResult> {
  if (propertyId.trim().length === 0) {
    return {
      ok: false,
      error: "A property id is required.",
      status: 400,
      fieldErrors: {
        propertyId: "A property id is required.",
      },
    };
  }

  const property = await getPropertyById(propertyId);

  if (!property) {
    return {
      ok: false,
      error: "This property could not be found.",
      status: 404,
      fieldErrors: {
        propertyId: "This property could not be found.",
      },
    };
  }

  if (status === "sold" && (!soldPrice || soldPrice <= 0)) {
    return {
      ok: false,
      error: "Enter a sold price before marking the property sold.",
      status: 400,
      fieldErrors: {
        soldPrice: "Enter a sold price before marking the property sold.",
      },
    };
  }

  const now = new Date();
  const nextProperty: PropertyDocument = {
    ...property,
    status,
    soldPrice: status === "sold" ? (soldPrice ?? null) : null,
    soldDate: status === "sold" ? now : null,
    removedReason:
      status === "withdrawn" || status === "unresolved" ? status : null,
    updatedAt: now,
    soldScoringComputedAt: null,
  };

  await propertiesCollection(getFirebaseAdminDb())
    .doc(propertyId)
    .set(nextProperty);

  return {
    ok: true,
    propertyId,
  };
}

export function createAdminDraftFromProperty(property: PropertyRecord) {
  return toAdminDraft(property);
}
