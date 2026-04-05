import {
  buildUrlFallbackDraft,
  detectSourceSite,
  normalizeListingSourceUrl,
  parseListingHtml,
} from "@/features/properties/property-parser";
import { createDirectFetchProvider } from "@/features/properties/ingestion/direct-fetch-provider";
import { createFirecrawlProvider } from "@/features/properties/ingestion/firecrawl-provider";
import type {
  ListingIngestionAttempt,
  ListingIngestionMetadata,
  ListingIngestionProvider,
  ListingIngestionResult,
} from "@/features/properties/ingestion/types";

const DEFAULT_PROVIDER_ORDER = ["direct-fetch", "firecrawl"] as const;

function normalizeEnvValue(value: string | undefined) {
  let normalizedValue = value ?? "";

  if (
    normalizedValue.length >= 2 &&
    ((normalizedValue.startsWith('"') && normalizedValue.endsWith('"')) ||
      (normalizedValue.startsWith("'") && normalizedValue.endsWith("'")))
  ) {
    normalizedValue = normalizedValue.slice(1, -1);
  }

  if (normalizedValue.startsWith('"') || normalizedValue.startsWith("'")) {
    normalizedValue = normalizedValue.slice(1);
  }

  if (normalizedValue.endsWith('"') || normalizedValue.endsWith("'")) {
    normalizedValue = normalizedValue.slice(0, -1);
  }

  return normalizedValue;
}

function getConfiguredProviderOrder() {
  const configuredProviders = normalizeEnvValue(
    process.env.PROPERTY_INGESTION_PROVIDER,
  )
    .split(",")
    .map((value) => value.trim().toLowerCase())
    .filter((value) => value.length > 0)
    .map((value) => {
      if (value === "direct") {
        return "direct-fetch";
      }

      if (value === "firecrawl") {
        return "firecrawl";
      }

      return value;
    })
    .filter(
      (value): value is (typeof DEFAULT_PROVIDER_ORDER)[number] =>
        value === "direct-fetch" || value === "firecrawl",
    );

  return configuredProviders.length > 0
    ? Array.from(new Set(configuredProviders))
    : [...DEFAULT_PROVIDER_ORDER];
}

function createProviders() {
  const providers: Record<
    (typeof DEFAULT_PROVIDER_ORDER)[number],
    ListingIngestionProvider
  > = {
    "direct-fetch": createDirectFetchProvider(),
    firecrawl: createFirecrawlProvider(),
  };

  return getConfiguredProviderOrder().map((providerName) => providers[providerName]);
}

function createMetadata(
  providerUsed: ListingIngestionMetadata["providerUsed"],
  attemptedProviders: ListingIngestionAttempt[],
  screenshotUrl: string | null,
): ListingIngestionMetadata {
  return {
    providerUsed,
    attemptedProviders,
    screenshotUrl,
  };
}

function getFallbackReason(attemptedProviders: ListingIngestionAttempt[]) {
  const lastAttemptWithWarning = [...attemptedProviders]
    .reverse()
    .find((attempt) => attempt.warning !== null);

  return (
    lastAttemptWithWarning?.warning ??
    "The listing could not be fetched automatically."
  );
}

function shouldEscalateParsedDraft(parseStatus: ListingIngestionAttempt["parseStatus"]) {
  return parseStatus === "failed";
}

export async function ingestListingFromUrl(
  sourceUrl: string,
): Promise<ListingIngestionResult> {
  const normalizedUrl = normalizeListingSourceUrl(sourceUrl);

  if (!normalizedUrl) {
    return {
      draft: buildUrlFallbackDraft(
        sourceUrl,
        "Enter a valid listing URL to start ingestion.",
      ),
      metadata: createMetadata("url-fallback", [], null),
    };
  }

  const attemptedProviders: ListingIngestionAttempt[] = [];
  let screenshotUrl: string | null = null;

  for (const provider of createProviders()) {
    const fetchResult = await provider.fetch(normalizedUrl);
    const attempt: ListingIngestionAttempt = {
      provider: provider.provider,
      outcome: fetchResult.ok
        ? "success"
        : fetchResult.skipped
          ? "skipped"
          : "failed",
      statusCode: fetchResult.statusCode,
      blocked: fetchResult.blocked,
      warning: fetchResult.warning,
      durationMs: fetchResult.durationMs,
      parseStatus: null,
    };

    attemptedProviders.push(attempt);

    if (!fetchResult.ok || fetchResult.html === null) {
      continue;
    }

    screenshotUrl = fetchResult.screenshotUrl;
    const draft = parseListingHtml(normalizedUrl, fetchResult.html);
    attempt.parseStatus = draft.parseStatus;

    if (!shouldEscalateParsedDraft(draft.parseStatus)) {
      if (
        provider.provider === "firecrawl" &&
        detectSourceSite(normalizedUrl) !== "other"
      ) {
        draft.warnings.unshift(
          "This draft came from the Firecrawl backup source after direct fetch fell short. Review all fields before publishing.",
        );
      }

      return {
        draft,
        metadata: createMetadata(
          provider.provider,
          attemptedProviders,
          screenshotUrl,
        ),
      };
    }
  }

  return {
    draft: buildUrlFallbackDraft(normalizedUrl, getFallbackReason(attemptedProviders)),
    metadata: createMetadata("url-fallback", attemptedProviders, screenshotUrl),
  };
}
