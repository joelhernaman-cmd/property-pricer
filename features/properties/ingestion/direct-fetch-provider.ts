import { isBlockedListingHtml } from "@/features/properties/property-parser";
import type {
  ListingFetchResult,
  ListingIngestionProvider,
} from "@/features/properties/ingestion/types";

const DIRECT_FETCH_TIMEOUT_MS = 15_000;

const DIRECT_FETCH_HEADERS = {
  accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
  "accept-language": "en-AU,en;q=0.9",
  "user-agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36",
};

function getDurationMs(startTime: number) {
  return Date.now() - startTime;
}

function buildFetchResult(
  result: Omit<ListingFetchResult, "durationMs"> & {
    startTime: number;
  },
): ListingFetchResult {
  return {
    ...result,
    durationMs: getDurationMs(result.startTime),
  };
}

export function createDirectFetchProvider(): ListingIngestionProvider {
  return {
    provider: "direct-fetch",
    async fetch(url: string) {
      const startTime = Date.now();

      try {
        const response = await fetch(url, {
          headers: DIRECT_FETCH_HEADERS,
          cache: "no-store",
          signal: AbortSignal.timeout(DIRECT_FETCH_TIMEOUT_MS),
        });

        if (!response.ok) {
          return buildFetchResult({
            provider: "direct-fetch",
            ok: false,
            skipped: false,
            statusCode: response.status,
            blocked:
              response.status === 401 ||
              response.status === 403 ||
              response.status === 429,
            warning: `The listing page responded with ${response.status}.`,
            html: null,
            screenshotUrl: null,
            startTime,
          });
        }

        const html = await response.text();

        if (html.trim().length === 0) {
          return buildFetchResult({
            provider: "direct-fetch",
            ok: false,
            skipped: false,
            statusCode: response.status,
            blocked: false,
            warning: "The listing page returned empty HTML.",
            html: null,
            screenshotUrl: null,
            startTime,
          });
        }

        if (isBlockedListingHtml(html)) {
          return buildFetchResult({
            provider: "direct-fetch",
            ok: false,
            skipped: false,
            statusCode: response.status,
            blocked: true,
            warning: "The listing site blocked automated access for this request.",
            html: null,
            screenshotUrl: null,
            startTime,
          });
        }

        return buildFetchResult({
          provider: "direct-fetch",
          ok: true,
          skipped: false,
          statusCode: response.status,
          blocked: false,
          warning: null,
          html,
          screenshotUrl: null,
          startTime,
        });
      } catch (error) {
        const warning =
          error instanceof Error && error.message.length > 0
            ? error.message
            : "The listing could not be fetched directly.";

        return buildFetchResult({
          provider: "direct-fetch",
          ok: false,
          skipped: false,
          statusCode: null,
          blocked: false,
          warning,
          html: null,
          screenshotUrl: null,
          startTime,
        });
      }
    },
  };
}
