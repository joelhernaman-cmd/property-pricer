import type {
  ListingFetchResult,
  ListingIngestionProvider,
} from "@/features/properties/ingestion/types";

type FirecrawlScrapeResponse = {
  success?: boolean;
  error?: string;
  data?: {
    html?: string;
    screenshot?: string | { url?: string | null } | null;
  };
};

const DEFAULT_FIRECRAWL_TIMEOUT_MS = 20_000;
const FIRECRAWL_ENDPOINT = "https://api.firecrawl.dev/v2/scrape";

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

function getFirecrawlApiKey() {
  return normalizeEnvValue(process.env.FIRECRAWL_API_KEY);
}

function getFirecrawlTimeoutMs() {
  const parsed = Number.parseInt(
    normalizeEnvValue(process.env.PROPERTY_INGESTION_FIRECRAWL_TIMEOUT_MS),
    10,
  );

  return Number.isFinite(parsed) && parsed > 0
    ? parsed
    : DEFAULT_FIRECRAWL_TIMEOUT_MS;
}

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

function getScreenshotUrl(
  screenshot: string | { url?: string | null } | null | undefined,
) {
  if (typeof screenshot === "string" && screenshot.trim().length > 0) {
    return screenshot;
  }

  if (
    screenshot &&
    typeof screenshot === "object" &&
    typeof screenshot.url === "string" &&
    screenshot.url.trim().length > 0
  ) {
    return screenshot.url;
  }

  return null;
}

export function createFirecrawlProvider(): ListingIngestionProvider {
  return {
    provider: "firecrawl",
    async fetch(url: string) {
      const startTime = Date.now();
      const apiKey = getFirecrawlApiKey();

      if (apiKey.length === 0) {
        return buildFetchResult({
          provider: "firecrawl",
          ok: false,
          skipped: true,
          statusCode: null,
          blocked: false,
          warning: "Firecrawl backup is not configured.",
          html: null,
          screenshotUrl: null,
          startTime,
        });
      }

      try {
        const response = await fetch(FIRECRAWL_ENDPOINT, {
          method: "POST",
          headers: {
            Authorization: `Bearer ${apiKey}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            url,
            formats: ["html"],
            onlyMainContent: false,
            timeout: getFirecrawlTimeoutMs(),
            blockAds: true,
            location: {
              country: "AU",
              languages: ["en-AU", "en"],
            },
          }),
          cache: "no-store",
          signal: AbortSignal.timeout(getFirecrawlTimeoutMs() + 5_000),
        });

        const payload = (await response
          .json()
          .catch(() => null)) as FirecrawlScrapeResponse | null;

        if (!response.ok || payload?.success === false) {
          return buildFetchResult({
            provider: "firecrawl",
            ok: false,
            skipped: false,
            statusCode: response.status,
            blocked: response.status === 401 || response.status === 403,
            warning:
              payload?.error?.trim() ||
              `Firecrawl responded with ${response.status}.`,
            html: null,
            screenshotUrl: getScreenshotUrl(payload?.data?.screenshot ?? null),
            startTime,
          });
        }

        const html =
          typeof payload?.data?.html === "string" ? payload.data.html : "";

        if (html.trim().length === 0) {
          return buildFetchResult({
            provider: "firecrawl",
            ok: false,
            skipped: false,
            statusCode: response.status,
            blocked: false,
            warning: "Firecrawl did not return HTML for this page.",
            html: null,
            screenshotUrl: getScreenshotUrl(payload?.data?.screenshot ?? null),
            startTime,
          });
        }

        return buildFetchResult({
          provider: "firecrawl",
          ok: true,
          skipped: false,
          statusCode: response.status,
          blocked: false,
          warning: null,
          html,
          screenshotUrl: getScreenshotUrl(payload?.data?.screenshot ?? null),
          startTime,
        });
      } catch (error) {
        const warning =
          error instanceof Error && error.message.length > 0
            ? error.message
            : "Firecrawl backup request failed.";

        return buildFetchResult({
          provider: "firecrawl",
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
