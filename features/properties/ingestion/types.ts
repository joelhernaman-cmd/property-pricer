import type {
  AdminPropertyDraft,
  IngestionParseStatus,
} from "@/features/properties/property-parser";

export type IngestionProviderName =
  | "direct-fetch"
  | "firecrawl"
  | "url-fallback";

export type ListingIngestionAttempt = {
  provider: IngestionProviderName;
  outcome: "success" | "failed" | "skipped";
  statusCode: number | null;
  blocked: boolean;
  warning: string | null;
  durationMs: number;
  parseStatus: IngestionParseStatus | null;
};

export type ListingIngestionMetadata = {
  providerUsed: IngestionProviderName;
  attemptedProviders: ListingIngestionAttempt[];
  screenshotUrl: string | null;
};

export type ListingIngestionResult = {
  draft: AdminPropertyDraft;
  metadata: ListingIngestionMetadata;
};

export type ListingFetchResult = {
  provider: Exclude<IngestionProviderName, "url-fallback">;
  ok: boolean;
  skipped: boolean;
  statusCode: number | null;
  blocked: boolean;
  warning: string | null;
  durationMs: number;
  html: string | null;
  screenshotUrl: string | null;
};

export interface ListingIngestionProvider {
  readonly provider: Exclude<IngestionProviderName, "url-fallback">;
  fetch(url: string): Promise<ListingFetchResult>;
}
