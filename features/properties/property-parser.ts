import type { PropertyStatus, SourceSite } from "@/types/property";
import {
  extractPropertyTags,
  normalizePropertyTags,
} from "@/features/properties/property-tags";

export type IngestionParseStatus = "success" | "partial" | "failed";

export type AdminPropertyDraft = {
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
  parseStatus: IngestionParseStatus;
  warnings: string[];
};

type JsonValue =
  | string
  | number
  | boolean
  | null
  | JsonValue[]
  | { [key: string]: JsonValue };

const STATE_CODE_PATTERN = /\b(WA|NSW|VIC|QLD|SA|TAS|ACT|NT)\b/i;
const ADDRESS_PATTERN =
  /^\s*(.+?),\s*([^,]+?)(?:,\s*|\s+)(WA|NSW|VIC|QLD|SA|TAS|ACT|NT)\s+(\d{4})/i;
const PARSER_USER_AGENT =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36";
const REAL_ESTATE_SLUG_PATTERN =
  /^\/property-([a-z-]+)-([a-z]{2,3})-([a-z0-9+-]+)-(\d+)(?:[/?#]|$)/i;

function decodeHtmlEntities(value: string) {
  return value
    .replace(/&#(\d+);/g, (_, code: string) =>
      String.fromCodePoint(Number(code)),
    )
    .replace(/&#x([0-9a-f]+);/gi, (_, code: string) =>
      String.fromCodePoint(Number.parseInt(code, 16)),
    )
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&nbsp;/g, " ");
}

function cleanText(value: string | null | undefined) {
  if (!value) {
    return "";
  }

  return decodeHtmlEntities(value)
    .replace(/\s+/g, " ")
    .replace(/\u00a0/g, " ")
    .trim();
}

function cleanOptionalText(value: string | null | undefined) {
  const cleaned = cleanText(value);
  return cleaned.length > 0 ? cleaned : null;
}

function toTitleCaseWords(value: string) {
  return value.replace(/\b([a-z])/g, (match) => match.toUpperCase());
}

function humanizeSlugSegment(value: string) {
  return toTitleCaseWords(
    cleanText(value.replace(/[+-]+/g, " ").replace(/-/g, " ").toLowerCase()),
  );
}

export function normalizeListingSourceUrl(value: string | null | undefined) {
  const cleaned = cleanText(value);

  if (cleaned.length === 0) {
    return null;
  }

  try {
    const parsed = new URL(cleaned);
    return parsed.toString();
  } catch {
    return null;
  }
}

function collectByKey(value: JsonValue, keys: string[]): JsonValue[] {
  if (value === null) {
    return [];
  }

  if (Array.isArray(value)) {
    return value.flatMap((item) => collectByKey(item, keys));
  }

  if (typeof value !== "object") {
    return [];
  }

  const entries = Object.entries(value);
  const directMatches = entries
    .filter(([key]) => keys.includes(key))
    .map(([, itemValue]) => itemValue);
  const nestedMatches = entries.flatMap(([, itemValue]) =>
    collectByKey(itemValue, keys),
  );

  return [...directMatches, ...nestedMatches];
}

function getFirstStructuredString(value: JsonValue[], keys: string[]) {
  for (const candidate of value.flatMap((item) => collectByKey(item, keys))) {
    if (typeof candidate === "string") {
      const cleaned = cleanText(candidate);

      if (cleaned.length > 0) {
        return cleaned;
      }
    }
  }

  return null;
}

function getFirstStructuredNumber(value: JsonValue[], keys: string[]) {
  for (const candidate of value.flatMap((item) => collectByKey(item, keys))) {
    if (typeof candidate === "number" && Number.isFinite(candidate)) {
      return candidate;
    }

    if (typeof candidate === "string") {
      const cleaned = candidate.replace(/[^\d.-]/g, "");
      const parsed = Number(cleaned);

      if (Number.isFinite(parsed)) {
        return parsed;
      }
    }
  }

  return null;
}

function extractMetaTags(html: string) {
  const metaTags = new Map<string, string>();
  const metaTagPattern = /<meta\b([^>]*?)>/gi;
  let match = metaTagPattern.exec(html);

  while (match) {
    const attributes = match[1] ?? "";
    const nameMatch =
      /\b(?:property|name)=["']([^"']+)["']/i.exec(attributes) ??
      /\b(?:property|name)=([^"'>\s]+)/i.exec(attributes);
    const contentMatch =
      /\bcontent=["']([\s\S]*?)["']/i.exec(attributes) ??
      /\bcontent=([^"'>\s]+)/i.exec(attributes);

    if (nameMatch && contentMatch) {
      const metaName = nameMatch[1] ?? "";
      const metaContent = contentMatch[1] ?? "";

      metaTags.set(metaName.trim().toLowerCase(), cleanText(metaContent));
    }

    match = metaTagPattern.exec(html);
  }

  return metaTags;
}

function extractTitleTag(html: string) {
  const match = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  return cleanOptionalText(match?.[1] ?? null);
}

function extractJsonLd(html: string) {
  const blocks: JsonValue[] = [];
  const scriptPattern =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match = scriptPattern.exec(html);

  while (match) {
    const raw = cleanText(
      match[1]
        ?.replace(/^<!--/, "")
        .replace(/-->$/, "")
        .replace(/&quot;/g, '"') ?? "",
    );

    if (raw.length > 0) {
      try {
        blocks.push(JSON.parse(raw) as JsonValue);
      } catch {
        // Ignore malformed structured-data blocks and keep the parser resilient.
      }
    }

    match = scriptPattern.exec(html);
  }

  return blocks;
}

function stripHtml(html: string) {
  return cleanText(
    html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " "),
  );
}

export function detectSourceSite(sourceUrl: string): SourceSite {
  try {
    const hostname = new URL(sourceUrl).hostname.toLowerCase();

    if (hostname.includes("realestate.com.au")) {
      return "realestate";
    }

    if (hostname.includes("domain.com.au")) {
      return "domain";
    }
  } catch {
    return "other";
  }

  return "other";
}

function createEmptyDraft(sourceUrl: string): AdminPropertyDraft {
  return {
    weekId: "",
    sourceSite: detectSourceSite(sourceUrl),
    sourceUrl,
    title: "",
    addressLine: "",
    suburb: "",
    state: "WA",
    postcode: "",
    beds: null,
    baths: null,
    cars: null,
    landSize: null,
    propertyType: null,
    lat: null,
    lng: null,
    heroImageUrl: null,
    galleryImageUrls: [],
    tags: [],
    listingText: null,
    status: "open",
    parseStatus: "failed",
    warnings: [],
  };
}

function inferParseStatusFromAvailableFields(draft: AdminPropertyDraft) {
  const signalCount = [
    draft.title.length > 0,
    draft.addressLine.length > 0,
    draft.suburb.length > 0,
    draft.heroImageUrl !== null,
    draft.listingText !== null,
    draft.beds !== null,
    draft.baths !== null,
    draft.galleryImageUrls.length > 0,
    draft.propertyType !== null,
    draft.postcode.length > 0,
  ].filter(Boolean).length;

  if (signalCount >= 5) {
    return "success" as const;
  }

  if (signalCount >= 2) {
    return "partial" as const;
  }

  return "failed" as const;
}

function extractAddressParts(candidate: string | null) {
  const cleaned = cleanText(candidate);

  if (cleaned.length === 0) {
    return {
      addressLine: "",
      suburb: "",
      state: "",
      postcode: "",
    };
  }

  const normalized = cleaned
    .replace(/\s+\|\s+.*/, "")
    .replace(/\s+-\s+.*/, "")
    .trim();
  const match = ADDRESS_PATTERN.exec(normalized);

  if (match) {
    return {
      addressLine: cleanText(match[1]),
      suburb: cleanText(match[2]),
      state: cleanText(match[3]).toUpperCase(),
      postcode: cleanText(match[4]),
    };
  }

  const segments = normalized.split(",").map((segment) => cleanText(segment));
  const lastSegment = segments[segments.length - 1] ?? "";
  const stateMatch = STATE_CODE_PATTERN.exec(lastSegment);
  const postcodeMatch = /\b(\d{4})\b/.exec(lastSegment);

  if (segments.length >= 2) {
    return {
      addressLine: segments[0] ?? normalized,
      suburb: segments[1] ?? "",
      state: stateMatch?.[1]?.toUpperCase() ?? "",
      postcode: postcodeMatch?.[1] ?? "",
    };
  }

  return {
    addressLine: normalized,
    suburb: "",
    state: stateMatch?.[1]?.toUpperCase() ?? "",
    postcode: postcodeMatch?.[1] ?? "",
  };
}

function parseNumericFeature(value: string, pattern: RegExp) {
  const match = pattern.exec(value);

  if (!match) {
    return null;
  }

  const parsed = Number(match[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseLandSize(text: string) {
  const sqmMatch =
    /(\d+(?:\.\d+)?)\s*(?:sqm|m2|square metres?)/i.exec(text) ??
    /land size[^0-9]{0,20}(\d+(?:\.\d+)?)/i.exec(text);

  if (!sqmMatch) {
    return null;
  }

  const parsed = Number(sqmMatch[1]);
  return Number.isFinite(parsed) ? parsed : null;
}

function inferPropertyType(...candidates: string[]) {
  const haystack = candidates.join(" ").toLowerCase();
  const propertyTypeMatches = [
    "house",
    "apartment",
    "unit",
    "villa",
    "townhouse",
    "duplex",
    "penthouse",
    "land",
    "studio",
  ] as const;

  const matchedType = propertyTypeMatches.find((type) =>
    haystack.includes(type),
  );

  if (!matchedType) {
    return null;
  }

  return matchedType.slice(0, 1).toUpperCase() + matchedType.slice(1);
}

function normalizeGalleryImages(images: Array<string | null | undefined>) {
  return Array.from(
    new Set(
      images
        .map(normalizeListingSourceUrl)
        .filter((value): value is string => value !== null),
    ),
  ).slice(0, 12);
}

function getImageCandidatesFromStructuredData(jsonLdBlocks: JsonValue[]) {
  const candidates: string[] = [];

  for (const block of jsonLdBlocks) {
    const values = collectByKey(block, ["image", "images", "photo", "photos"]);

    for (const value of values) {
      if (typeof value === "string") {
        candidates.push(value);
        continue;
      }

      if (Array.isArray(value)) {
        for (const item of value) {
          if (typeof item === "string") {
            candidates.push(item);
          } else if (
            item &&
            typeof item === "object" &&
            "url" in item &&
            typeof item.url === "string"
          ) {
            candidates.push(item.url);
          }
        }
        continue;
      }

      if (
        value &&
        typeof value === "object" &&
        "url" in value &&
        typeof value.url === "string"
      ) {
        candidates.push(value.url);
      }
    }
  }

  return candidates;
}

function getSourceSpecificTitle(
  metaTags: Map<string, string>,
  titleTag: string | null,
) {
  return (
    metaTags.get("og:title") ??
    metaTags.get("twitter:title") ??
    metaTags.get("title") ??
    titleTag
  );
}

function resolveParseStatus(draft: AdminPropertyDraft, fetchWorked: boolean) {
  if (!fetchWorked) {
    return "failed" as const;
  }

  return inferParseStatusFromAvailableFields(draft);
}

export function buildUrlFallbackDraft(sourceUrl: string, reason: string) {
  const draft = createEmptyDraft(sourceUrl);

  try {
    const parsedUrl = new URL(sourceUrl);
    const pathname = parsedUrl.pathname;

    if (draft.sourceSite === "realestate") {
      const match = REAL_ESTATE_SLUG_PATTERN.exec(pathname);

      if (match) {
        const propertyType = humanizeSlugSegment(match[1] ?? "");
        const state = cleanText(match[2] ?? "").toUpperCase();
        const suburb = humanizeSlugSegment(match[3] ?? "");

        draft.propertyType = propertyType.length > 0 ? propertyType : null;
        draft.suburb = suburb;
        draft.state = state || "WA";
        draft.title =
          propertyType.length > 0 && suburb.length > 0
            ? `${propertyType} in ${suburb}, ${draft.state}`
            : suburb.length > 0
              ? `${suburb}, ${draft.state}`
              : draft.title;
        draft.listingText = [
          propertyType.length > 0 ? propertyType : null,
          suburb.length > 0 ? suburb : null,
          draft.state.length > 0 ? draft.state : null,
        ]
          .filter((value): value is string => value !== null)
          .join(" ");
      }
    }
  } catch {
    // Ignore URL parsing failures and keep the fallback resilient.
  }

  draft.parseStatus = inferParseStatusFromAvailableFields(draft);
  draft.warnings.push(reason);

  if (draft.parseStatus !== "failed") {
    draft.warnings.push(
      "The listing site blocked automated scraping, so the draft was partially filled from the URL only. Review all fields before publishing.",
    );
  }

  return draft;
}

export function isBlockedListingHtml(html: string) {
  const normalizedHtml = html.toLowerCase();

  return (
    normalizedHtml.includes("window.kpsdk") ||
    normalizedHtml.includes("access denied") ||
    normalizedHtml.includes("too many requests") ||
    normalizedHtml.includes("errors.edgesuite.net")
  );
}

export function parseListingHtml(sourceUrl: string, html: string) {
  const draft = createEmptyDraft(sourceUrl);
  const metaTags = extractMetaTags(html);
  const titleTag = extractTitleTag(html);
  const jsonLdBlocks = extractJsonLd(html);
  const pageText = stripHtml(html);
  const structuredAddress = collectByKey(jsonLdBlocks, ["address"]).find(
    (value) => value !== null,
  );
  const structuredAddressRecord =
    structuredAddress &&
    typeof structuredAddress === "object" &&
    !Array.isArray(structuredAddress)
      ? (structuredAddress as Record<string, JsonValue>)
      : null;
  const addressFromStructuredData = structuredAddressRecord
    ? {
        addressLine: cleanText(
          typeof structuredAddressRecord.streetAddress === "string"
            ? structuredAddressRecord.streetAddress
            : "",
        ),
        suburb: cleanText(
          typeof structuredAddressRecord.addressLocality === "string"
            ? structuredAddressRecord.addressLocality
            : "",
        ),
        state: cleanText(
          typeof structuredAddressRecord.addressRegion === "string"
            ? structuredAddressRecord.addressRegion
            : "",
        ).toUpperCase(),
        postcode: cleanText(
          typeof structuredAddressRecord.postalCode === "string"
            ? structuredAddressRecord.postalCode
            : "",
        ),
      }
    : null;
  const titleCandidate = getSourceSpecificTitle(metaTags, titleTag);
  const addressCandidate = addressFromStructuredData?.addressLine
    ? {
        addressLine: "",
        suburb: "",
        state: "",
        postcode: "",
      }
    : extractAddressParts(titleCandidate ?? pageText);
  const description =
    cleanOptionalText(metaTags.get("og:description")) ??
    cleanOptionalText(metaTags.get("description")) ??
    getFirstStructuredString(jsonLdBlocks, ["description"]) ??
    null;
  const imageCandidates = normalizeGalleryImages([
    metaTags.get("og:image") ?? null,
    metaTags.get("twitter:image") ?? null,
    ...getImageCandidatesFromStructuredData(jsonLdBlocks),
  ]);
  const latitude =
    getFirstStructuredNumber(jsonLdBlocks, ["latitude", "lat"]) ??
    parseNumericFeature(html, /"latitude"\s*:\s*(-?\d+(?:\.\d+)?)/i) ??
    null;
  const longitude =
    getFirstStructuredNumber(jsonLdBlocks, ["longitude", "lng", "lon"]) ??
    parseNumericFeature(html, /"longitude"\s*:\s*(-?\d+(?:\.\d+)?)/i) ??
    null;
  const beds =
    getFirstStructuredNumber(jsonLdBlocks, [
      "numberOfRooms",
      "numberOfBedrooms",
    ]) ?? parseNumericFeature(pageText, /(\d+)\s*(?:bed|bedroom)s?\b/i);
  const baths =
    getFirstStructuredNumber(jsonLdBlocks, [
      "numberOfBathroomsTotal",
      "bathrooms",
    ]) ?? parseNumericFeature(pageText, /(\d+)\s*(?:bath|bathroom)s?\b/i);
  const cars =
    getFirstStructuredNumber(jsonLdBlocks, [
      "numberOfParkingSpaces",
      "parking",
    ]) ??
    parseNumericFeature(pageText, /(\d+)\s*(?:car|parking|garage|garages)\b/i);
  const landSize =
    getFirstStructuredNumber(jsonLdBlocks, [
      "floorSize",
      "lotSize",
      "landSize",
    ]) ?? parseLandSize(pageText);
  const propertyType =
    cleanOptionalText(
      getFirstStructuredString(jsonLdBlocks, ["@type", "propertyType"]),
    ) ?? inferPropertyType(titleCandidate ?? "", description ?? "", pageText);

  draft.title =
    cleanText(
      getFirstStructuredString(jsonLdBlocks, ["name", "headline"]) ??
        titleCandidate ??
        "",
    ) || cleanText(addressFromStructuredData?.addressLine ?? "");
  draft.addressLine =
    addressFromStructuredData?.addressLine ||
    addressCandidate.addressLine ||
    cleanText(draft.title);
  draft.suburb =
    addressFromStructuredData?.suburb ??
    addressCandidate.suburb ??
    cleanText(metaTags.get("place:location:locality") ?? "");
  draft.state =
    addressFromStructuredData?.state ||
    addressCandidate.state ||
    cleanText(metaTags.get("place:location:region") ?? "") ||
    "WA";
  draft.postcode =
    addressFromStructuredData?.postcode ??
    addressCandidate.postcode ??
    cleanText(metaTags.get("place:location:postal_code") ?? "");
  draft.beds = beds;
  draft.baths = baths;
  draft.cars = cars;
  draft.landSize = landSize;
  draft.propertyType = propertyType;
  draft.lat = latitude;
  draft.lng = longitude;
  draft.heroImageUrl = imageCandidates[0] ?? null;
  draft.galleryImageUrls = imageCandidates;
  draft.listingText = description;
  draft.tags = normalizePropertyTags(
    extractPropertyTags(draft.title, description, pageText),
  );
  draft.parseStatus = resolveParseStatus(draft, true);

  if (draft.addressLine.length === 0) {
    draft.warnings.push("Address could not be parsed automatically.");
  }

  if (draft.heroImageUrl === null) {
    draft.warnings.push("Hero image was not found in the listing metadata.");
  }

  if (draft.galleryImageUrls.length <= 1) {
    draft.warnings.push(
      "Gallery images were limited, so review media before publishing.",
    );
  }

  if (draft.beds === null && draft.baths === null && draft.cars === null) {
    draft.warnings.push("Core bed, bath, and car stats need a manual check.");
  }

  return draft;
}

export async function ingestListingFromUrl(sourceUrl: string) {
  const normalizedUrl = normalizeListingSourceUrl(sourceUrl);

  if (!normalizedUrl) {
    return {
      draft: {
        ...createEmptyDraft(sourceUrl),
        warnings: ["Enter a valid listing URL to start ingestion."],
      },
    };
  }

  try {
    const response = await fetch(normalizedUrl, {
      headers: {
        "accept-language": "en-AU,en;q=0.9",
        "user-agent": PARSER_USER_AGENT,
      },
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });

    if (!response.ok) {
      return {
        draft: buildUrlFallbackDraft(
          normalizedUrl,
          `The listing page responded with ${response.status}.`,
        ),
      };
    }

    const html = await response.text();

    if (isBlockedListingHtml(html)) {
      return {
        draft: buildUrlFallbackDraft(
          normalizedUrl,
          "The listing site blocked automated access for this request.",
        ),
      };
    }

    return {
      draft: parseListingHtml(normalizedUrl, html),
    };
  } catch (error) {
    const message =
      error instanceof Error && error.message.length > 0
        ? error.message
        : "The listing could not be fetched.";

    return {
      draft: buildUrlFallbackDraft(
        normalizedUrl,
        `${message} You can still complete the draft manually and publish it.`,
      ),
    };
  }
}
