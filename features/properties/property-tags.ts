const PROPERTY_TAG_PATTERNS = [
  {
    tag: "Renovated",
    patterns: [/\brenovat/i, /\bupdated interiors?\b/i],
  },
  {
    tag: "Corner block",
    patterns: [/\bcorner block\b/i, /\bcorner allotment\b/i],
  },
  {
    tag: "Apartment",
    patterns: [/\bapartment\b/i, /\bunit\b/i, /\bflat\b/i],
  },
  {
    tag: "Coastal",
    patterns: [/\bcoastal\b/i, /\bbeachside\b/i, /\bwalk to beach\b/i],
  },
  {
    tag: "Pool",
    patterns: [/\bpool\b/i, /\bswimming pool\b/i],
  },
  {
    tag: "Family",
    patterns: [/\bfamily home\b/i, /\bfamily living\b/i],
  },
  {
    tag: "Character",
    patterns: [/\bcharacter\b/i, /\bheritage\b/i, /\bperiod home\b/i],
  },
  {
    tag: "Low maintenance",
    patterns: [/\blow maintenance\b/i, /\beasy-care\b/i],
  },
  {
    tag: "Investment",
    patterns: [/\binvestment\b/i, /\binvestor\b/i],
  },
  {
    tag: "Views",
    patterns: [/\bviews\b/i, /\bpanoramic\b/i, /\bwater views\b/i],
  },
] as const;

function toTitleCase(value: string) {
  return value
    .trim()
    .split(/\s+/)
    .map((part) =>
      part.length > 0
        ? `${part.slice(0, 1).toUpperCase()}${part.slice(1).toLowerCase()}`
        : part,
    )
    .join(" ");
}

export function normalizePropertyTags(tags: string[]) {
  return Array.from(
    new Set(
      tags
        .map((tag) => tag.trim())
        .filter((tag) => tag.length > 0)
        .map((tag) => toTitleCase(tag)),
    ),
  ).slice(0, 8);
}

export function extractPropertyTags(
  ...texts: Array<string | null | undefined>
) {
  const haystack = texts
    .filter((value): value is string => typeof value === "string")
    .join(" ");

  const inferredTags = PROPERTY_TAG_PATTERNS.filter(({ patterns }) =>
    patterns.some((pattern) => pattern.test(haystack)),
  ).map(({ tag }) => tag);

  return normalizePropertyTags(inferredTags);
}

export function parsePropertyTagsInput(value: string) {
  return normalizePropertyTags(
    value
      .split(/[\n,]/)
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );
}
