import {
  type CollectionReference,
  type DocumentData,
  type Firestore,
  type FirestoreDataConverter,
  type QueryDocumentSnapshot,
  Timestamp,
} from "firebase-admin/firestore";
import type { ActivityDocument } from "@/types/activity";
import type { GuessDocument } from "@/types/guess";
import type { PropertyDocument } from "@/types/property";
import type {
  ActualSeasonResultEntryDocument,
  SeasonCrowdResultEntryDocument,
  WeeklyResultEntryDocument,
} from "@/types/results";
import type { UserAllowlistDocument, UserDocument } from "@/types/user";
import type { WeekDocument } from "@/types/week";

export const COLLECTION_IDS = {
  activity: "activity",
  analyticsEvents: "analyticsEvents",
  guesses: "guesses",
  properties: "properties",
  resultsActual: "resultsActual",
  resultsSeason: "resultsSeason",
  resultsWeekly: "resultsWeekly",
  userAllowlist: "userAllowlist",
  users: "users",
  weeks: "weeks",
} as const;

export const RESULTS_COLLECTION_IDS = {
  actualSeasonDocument: "season",
  crowdSeasonDocument: "crowd",
  entries: "entries",
} as const;

type TimestampInput = Date | Timestamp | null | undefined;

function toDate(value: TimestampInput) {
  if (value instanceof Timestamp) {
    return value.toDate();
  }

  if (value instanceof Date) {
    return value;
  }

  return null;
}

function toTimestamp(value: Date | null | undefined) {
  return value ? Timestamp.fromDate(value) : null;
}

function createConverter<T>(
  toFirestoreData: (value: T) => DocumentData,
  fromFirestoreData: (value: DocumentData) => T,
): FirestoreDataConverter<T> {
  return {
    toFirestore(value) {
      return toFirestoreData(value as T);
    },
    fromFirestore(snapshot: QueryDocumentSnapshot) {
      return fromFirestoreData(snapshot.data());
    },
  };
}

function parseSourceSite(value: unknown): PropertyDocument["sourceSite"] {
  return value === "realestate" || value === "domain" || value === "other"
    ? value
    : "other";
}

function parsePropertyStatus(value: unknown): PropertyDocument["status"] {
  return value === "open" ||
    value === "locked" ||
    value === "sold" ||
    value === "withdrawn" ||
    value === "unresolved"
    ? value
    : "open";
}

function parseActivityType(value: unknown): ActivityDocument["type"] {
  return value === "weekly_reveal" ||
    value === "property_sold" ||
    value === "property_added" ||
    value === "property_withdrawn"
    ? value
    : "weekly_reveal";
}

export const userConverter = createConverter<UserDocument>(
  (user) => ({
    displayName: user.displayName,
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    createdAt: Timestamp.fromDate(user.createdAt),
  }),
  (snapshot) => ({
    displayName:
      typeof snapshot.displayName === "string" ? snapshot.displayName : null,
    email: typeof snapshot.email === "string" ? snapshot.email : "",
    role: snapshot.role === "admin" ? "admin" : "player",
    isActive: snapshot.isActive !== false,
    createdAt: toDate(snapshot.createdAt as TimestampInput) ?? new Date(0),
  }),
);

export const userAllowlistConverter = createConverter<UserAllowlistDocument>(
  (entry) => ({
    email: entry.email,
    displayName: entry.displayName,
    role: entry.role,
    isActive: entry.isActive,
    createdAt: Timestamp.fromDate(entry.createdAt),
  }),
  (snapshot) => ({
    email: typeof snapshot.email === "string" ? snapshot.email : "",
    displayName:
      typeof snapshot.displayName === "string" ? snapshot.displayName : null,
    role: snapshot.role === "admin" ? "admin" : "player",
    isActive: snapshot.isActive !== false,
    createdAt: toDate(snapshot.createdAt as TimestampInput) ?? new Date(0),
  }),
);

export const weekConverter = createConverter<WeekDocument>(
  (week) => ({
    weekNumber: week.weekNumber,
    opensAt: Timestamp.fromDate(week.opensAt),
    locksAt: Timestamp.fromDate(week.locksAt),
    revealAt: Timestamp.fromDate(week.revealAt),
    isActive: week.isActive,
    createdAt: Timestamp.fromDate(week.createdAt),
  }),
  (snapshot) => ({
    weekNumber:
      typeof snapshot.weekNumber === "number" ? snapshot.weekNumber : 0,
    opensAt: toDate(snapshot.opensAt as TimestampInput) ?? new Date(0),
    locksAt: toDate(snapshot.locksAt as TimestampInput) ?? new Date(0),
    revealAt: toDate(snapshot.revealAt as TimestampInput) ?? new Date(0),
    isActive: snapshot.isActive === true,
    createdAt: toDate(snapshot.createdAt as TimestampInput) ?? new Date(0),
  }),
);

export const propertyConverter = createConverter<PropertyDocument>(
  (property) => ({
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
    publishedAt: toTimestamp(property.publishedAt),
    lockedAt: toTimestamp(property.lockedAt),
    soldPrice: property.soldPrice,
    soldDate: toTimestamp(property.soldDate),
    removedReason: property.removedReason,
    createdBy: property.createdBy,
    createdAt: Timestamp.fromDate(property.createdAt),
    updatedAt: Timestamp.fromDate(property.updatedAt),
    crowdMedian: property.crowdMedian ?? null,
    revealComputedAt: toTimestamp(property.revealComputedAt ?? null),
    soldScoringComputedAt: toTimestamp(property.soldScoringComputedAt ?? null),
  }),
  (snapshot) => ({
    weekId: typeof snapshot.weekId === "string" ? snapshot.weekId : "",
    sourceSite: parseSourceSite(snapshot.sourceSite),
    sourceUrl: typeof snapshot.sourceUrl === "string" ? snapshot.sourceUrl : "",
    title: typeof snapshot.title === "string" ? snapshot.title : "",
    addressLine:
      typeof snapshot.addressLine === "string" ? snapshot.addressLine : "",
    suburb: typeof snapshot.suburb === "string" ? snapshot.suburb : "",
    state: typeof snapshot.state === "string" ? snapshot.state : "",
    postcode: typeof snapshot.postcode === "string" ? snapshot.postcode : "",
    beds: typeof snapshot.beds === "number" ? snapshot.beds : null,
    baths: typeof snapshot.baths === "number" ? snapshot.baths : null,
    cars: typeof snapshot.cars === "number" ? snapshot.cars : null,
    landSize: typeof snapshot.landSize === "number" ? snapshot.landSize : null,
    propertyType:
      typeof snapshot.propertyType === "string" ? snapshot.propertyType : null,
    lat: typeof snapshot.lat === "number" ? snapshot.lat : null,
    lng: typeof snapshot.lng === "number" ? snapshot.lng : null,
    heroImageUrl:
      typeof snapshot.heroImageUrl === "string" ? snapshot.heroImageUrl : null,
    galleryImageUrls: Array.isArray(snapshot.galleryImageUrls)
      ? snapshot.galleryImageUrls.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
    tags: Array.isArray(snapshot.tags)
      ? snapshot.tags.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
    listingText:
      typeof snapshot.listingText === "string" ? snapshot.listingText : null,
    status: parsePropertyStatus(snapshot.status),
    publishedAt: toDate(snapshot.publishedAt as TimestampInput),
    lockedAt: toDate(snapshot.lockedAt as TimestampInput),
    soldPrice:
      typeof snapshot.soldPrice === "number" ? snapshot.soldPrice : null,
    soldDate: toDate(snapshot.soldDate as TimestampInput),
    removedReason:
      typeof snapshot.removedReason === "string"
        ? snapshot.removedReason
        : null,
    createdBy: typeof snapshot.createdBy === "string" ? snapshot.createdBy : "",
    createdAt: toDate(snapshot.createdAt as TimestampInput) ?? new Date(0),
    updatedAt: toDate(snapshot.updatedAt as TimestampInput) ?? new Date(0),
    crowdMedian:
      typeof snapshot.crowdMedian === "number" ? snapshot.crowdMedian : null,
    revealComputedAt: toDate(snapshot.revealComputedAt as TimestampInput),
    soldScoringComputedAt: toDate(
      snapshot.soldScoringComputedAt as TimestampInput,
    ),
  }),
);

export const guessConverter = createConverter<GuessDocument>(
  (guess) => ({
    userId: guess.userId,
    propertyId: guess.propertyId,
    weekId: guess.weekId,
    bestGuess: guess.bestGuess,
    lowGuess: guess.lowGuess,
    highGuess: guess.highGuess,
    note: guess.note,
    submittedAt: Timestamp.fromDate(guess.submittedAt),
    updatedAt: Timestamp.fromDate(guess.updatedAt),
    finalLockedAt: toTimestamp(guess.finalLockedAt),
  }),
  (snapshot) => ({
    userId: typeof snapshot.userId === "string" ? snapshot.userId : "",
    propertyId:
      typeof snapshot.propertyId === "string" ? snapshot.propertyId : "",
    weekId: typeof snapshot.weekId === "string" ? snapshot.weekId : "",
    bestGuess: typeof snapshot.bestGuess === "number" ? snapshot.bestGuess : 0,
    lowGuess: typeof snapshot.lowGuess === "number" ? snapshot.lowGuess : 0,
    highGuess: typeof snapshot.highGuess === "number" ? snapshot.highGuess : 0,
    note: typeof snapshot.note === "string" ? snapshot.note : null,
    submittedAt: toDate(snapshot.submittedAt as TimestampInput) ?? new Date(0),
    updatedAt: toDate(snapshot.updatedAt as TimestampInput) ?? new Date(0),
    finalLockedAt: toDate(snapshot.finalLockedAt as TimestampInput),
  }),
);

export const weeklyResultEntryConverter =
  createConverter<WeeklyResultEntryDocument>(
    (entry) => ({
      userId: entry.userId,
      avgPctToMedian: entry.avgPctToMedian,
      submittedCount: entry.submittedCount,
      qualified: entry.qualified,
      rank: entry.rank,
      computedAt: Timestamp.fromDate(entry.computedAt),
    }),
    (snapshot) => ({
      userId: typeof snapshot.userId === "string" ? snapshot.userId : "",
      avgPctToMedian:
        typeof snapshot.avgPctToMedian === "number"
          ? snapshot.avgPctToMedian
          : 0,
      submittedCount:
        typeof snapshot.submittedCount === "number"
          ? snapshot.submittedCount
          : 0,
      qualified: snapshot.qualified === true,
      rank: typeof snapshot.rank === "number" ? snapshot.rank : 0,
      computedAt: toDate(snapshot.computedAt as TimestampInput) ?? new Date(0),
    }),
  );

export const actualSeasonResultEntryConverter =
  createConverter<ActualSeasonResultEntryDocument>(
    (entry) => ({
      userId: entry.userId,
      avgPctToActual: entry.avgPctToActual,
      resolvedCount: entry.resolvedCount,
      propertyWins: entry.propertyWins,
      qualified: entry.qualified,
      rank: entry.rank,
      computedAt: Timestamp.fromDate(entry.computedAt),
    }),
    (snapshot) => ({
      userId: typeof snapshot.userId === "string" ? snapshot.userId : "",
      avgPctToActual:
        typeof snapshot.avgPctToActual === "number"
          ? snapshot.avgPctToActual
          : 0,
      resolvedCount:
        typeof snapshot.resolvedCount === "number" ? snapshot.resolvedCount : 0,
      propertyWins:
        typeof snapshot.propertyWins === "number" ? snapshot.propertyWins : 0,
      qualified: snapshot.qualified === true,
      rank: typeof snapshot.rank === "number" ? snapshot.rank : 0,
      computedAt: toDate(snapshot.computedAt as TimestampInput) ?? new Date(0),
    }),
  );

export const seasonCrowdResultEntryConverter =
  createConverter<SeasonCrowdResultEntryDocument>(
    (entry) => ({
      userId: entry.userId,
      avgPctToMedian: entry.avgPctToMedian,
      totalValidSubmissions: entry.totalValidSubmissions,
      qualified: entry.qualified,
      rank: entry.rank,
      computedAt: Timestamp.fromDate(entry.computedAt),
    }),
    (snapshot) => ({
      userId: typeof snapshot.userId === "string" ? snapshot.userId : "",
      avgPctToMedian:
        typeof snapshot.avgPctToMedian === "number"
          ? snapshot.avgPctToMedian
          : 0,
      totalValidSubmissions:
        typeof snapshot.totalValidSubmissions === "number"
          ? snapshot.totalValidSubmissions
          : 0,
      qualified: snapshot.qualified === true,
      rank: typeof snapshot.rank === "number" ? snapshot.rank : 0,
      computedAt: toDate(snapshot.computedAt as TimestampInput) ?? new Date(0),
    }),
  );

export const activityConverter = createConverter<ActivityDocument>(
  (activity) => ({
    type: activity.type,
    propertyId: activity.propertyId,
    weekId: activity.weekId,
    title: activity.title,
    body: activity.body,
    createdAt: Timestamp.fromDate(activity.createdAt),
  }),
  (snapshot) => ({
    type: parseActivityType(snapshot.type),
    propertyId:
      typeof snapshot.propertyId === "string" ? snapshot.propertyId : null,
    weekId: typeof snapshot.weekId === "string" ? snapshot.weekId : null,
    title: typeof snapshot.title === "string" ? snapshot.title : "",
    body: typeof snapshot.body === "string" ? snapshot.body : "",
    createdAt: toDate(snapshot.createdAt as TimestampInput) ?? new Date(0),
  }),
);

export function usersCollection(db: Firestore) {
  return db.collection(COLLECTION_IDS.users).withConverter(userConverter);
}

export function userAllowlistCollection(db: Firestore) {
  return db
    .collection(COLLECTION_IDS.userAllowlist)
    .withConverter(userAllowlistConverter);
}

export function weeksCollection(db: Firestore) {
  return db.collection(COLLECTION_IDS.weeks).withConverter(weekConverter);
}

export function propertiesCollection(db: Firestore) {
  return db
    .collection(COLLECTION_IDS.properties)
    .withConverter(propertyConverter);
}

export function guessesCollection(db: Firestore) {
  return db.collection(COLLECTION_IDS.guesses).withConverter(guessConverter);
}

export function resultsWeeklyEntriesCollection(db: Firestore, weekId: string) {
  return db
    .collection(COLLECTION_IDS.resultsWeekly)
    .doc(weekId)
    .collection(RESULTS_COLLECTION_IDS.entries)
    .withConverter(weeklyResultEntryConverter);
}

export function resultsActualSeasonEntriesCollection(db: Firestore) {
  return db
    .collection(COLLECTION_IDS.resultsActual)
    .doc(RESULTS_COLLECTION_IDS.actualSeasonDocument)
    .collection(RESULTS_COLLECTION_IDS.entries)
    .withConverter(actualSeasonResultEntryConverter);
}

export function resultsSeasonCrowdEntriesCollection(db: Firestore) {
  return db
    .collection(COLLECTION_IDS.resultsSeason)
    .doc(RESULTS_COLLECTION_IDS.crowdSeasonDocument)
    .collection(RESULTS_COLLECTION_IDS.entries)
    .withConverter(seasonCrowdResultEntryConverter);
}

export function activityCollection(db: Firestore) {
  return db
    .collection(COLLECTION_IDS.activity)
    .withConverter(activityConverter);
}

export function analyticsEventsCollection(db: Firestore) {
  return db.collection(COLLECTION_IDS.analyticsEvents);
}

export function withDocumentId<T extends object>(id: string, data: T) {
  return {
    id,
    ...data,
  };
}

export type TypedCollectionReference<T> = CollectionReference<T>;
