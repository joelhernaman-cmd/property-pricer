import type { PropertyRecord, PropertyStatus } from "@/types/property";

type PropertyAction = {
  href: string;
  label: string;
};

type PropertyStat = {
  label: string;
  value: string;
};

const PROPERTY_ACTIONS: Record<PropertyStatus, string> = {
  open: "Submit guess",
  locked: "View reveal",
  sold: "View result",
  withdrawn: "View details",
  unresolved: "View details",
};

export function sortPropertiesForHome(properties: PropertyRecord[]) {
  return [...properties].sort((left, right) => {
    const leftPublishedAt =
      left.publishedAt?.getTime() ?? left.createdAt.getTime();
    const rightPublishedAt =
      right.publishedAt?.getTime() ?? right.createdAt.getTime();

    return leftPublishedAt - rightPublishedAt;
  });
}

export function getPublishedHomeProperties(properties: PropertyRecord[]) {
  return sortPropertiesForHome(
    properties.filter((property) => property.publishedAt !== null),
  ).slice(0, 5);
}

export function getPropertyPrimaryAction(
  property: PropertyRecord,
  hasSubmitted = false,
): PropertyAction {
  const label =
    property.status === "open" && hasSubmitted
      ? "Edit guess"
      : PROPERTY_ACTIONS[property.status];
  const href =
    property.status === "locked"
      ? `/week/${property.weekId}`
      : `/property/${property.id}`;

  return {
    href,
    label,
  };
}

export function getPropertyHeadline(property: PropertyRecord) {
  return property.suburb.trim().length > 0 ? property.suburb : property.title;
}

export function getPropertyAddressLine(property: PropertyRecord) {
  return property.addressLine.trim().length > 0
    ? property.addressLine
    : property.title;
}

export function getPropertyLocationLine(property: PropertyRecord) {
  return [property.suburb, property.state, property.postcode]
    .map((value) => value.trim())
    .filter((value) => value.length > 0)
    .join(", ");
}

export function getPropertyStats(property: PropertyRecord): PropertyStat[] {
  const stats: PropertyStat[] = [];

  if (property.beds !== null) {
    stats.push({
      label: "Beds",
      value: String(property.beds),
    });
  }

  if (property.baths !== null) {
    stats.push({
      label: "Baths",
      value: String(property.baths),
    });
  }

  if (property.cars !== null) {
    stats.push({
      label: "Cars",
      value: String(property.cars),
    });
  }

  if (property.landSize !== null) {
    stats.push({
      label: "Land",
      value: `${new Intl.NumberFormat("en-AU").format(property.landSize)} sqm`,
    });
  }

  return stats;
}

export function getPropertyTags(property: PropertyRecord) {
  return property.tags.slice(0, 4);
}

export function getPropertyQuickTags(property: PropertyRecord) {
  const tags = property.tags
    .map((tag) => tag.trim())
    .filter((tag) => tag.length > 0);

  if (property.propertyType?.trim()) {
    tags.unshift(property.propertyType.trim());
  }

  return Array.from(new Set(tags)).slice(0, 5);
}

export function getPropertyGalleryImages(property: PropertyRecord) {
  return Array.from(
    new Set(
      [property.heroImageUrl, ...property.galleryImageUrls].filter(
        (value): value is string =>
          typeof value === "string" && value.trim().length > 0,
      ),
    ),
  );
}

export function getPropertyHeroLabel(property: PropertyRecord) {
  const initials = `${property.suburb.slice(0, 1)}${property.state.slice(0, 1)}`
    .replace(/\s+/g, "")
    .toUpperCase();

  return initials || "PP";
}
