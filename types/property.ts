export type PropertyStatus =
  | "open"
  | "locked"
  | "sold"
  | "withdrawn"
  | "unresolved";

export type SourceSite = "realestate" | "domain" | "other";

export interface PropertyDocument {
  weekId: string;
  sourceSite: SourceSite;
  sourceUrl: string;
  title: string;
  addressLine: string;
  suburb: string;
  state: string;
  postcode: string;
  beds: number | null;
  baths: number | null;
  cars: number | null;
  landSize: number | null;
  propertyType: string | null;
  lat: number | null;
  lng: number | null;
  heroImageUrl: string | null;
  galleryImageUrls: string[];
  tags: string[];
  listingText: string | null;
  status: PropertyStatus;
  publishedAt: Date | null;
  lockedAt: Date | null;
  soldPrice: number | null;
  soldDate: Date | null;
  removedReason: string | null;
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
  crowdMedian?: number | null;
  revealComputedAt?: Date | null;
  soldScoringComputedAt?: Date | null;
}

export interface PropertyRecord extends PropertyDocument {
  id: string;
}
