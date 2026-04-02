import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { upsertActivity } from "@/features/activity/activity-service";
import { getCurrentUser } from "@/features/auth/auth-service";
import {
  publishAdminProperty,
  type PublishAdminPropertyResult,
} from "@/features/properties/property-service";
import type { AdminPropertyDraft } from "@/features/properties/property-parser";
import { getWeekById } from "@/features/weeks/week-service";

export const runtime = "nodejs";

type PublishRequestBody = {
  [K in keyof AdminPropertyDraft]?: unknown;
};

function parseNumberish(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const cleaned = value.trim();

    if (cleaned.length === 0) {
      return null;
    }

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function getDraftFromBody(body: PublishRequestBody | null): AdminPropertyDraft {
  return {
    weekId: typeof body?.weekId === "string" ? body.weekId : "",
    sourceSite:
      body?.sourceSite === "realestate" ||
      body?.sourceSite === "domain" ||
      body?.sourceSite === "other"
        ? body.sourceSite
        : "other",
    sourceUrl: typeof body?.sourceUrl === "string" ? body.sourceUrl : "",
    title: typeof body?.title === "string" ? body.title : "",
    addressLine: typeof body?.addressLine === "string" ? body.addressLine : "",
    suburb: typeof body?.suburb === "string" ? body.suburb : "",
    state: typeof body?.state === "string" ? body.state : "WA",
    postcode: typeof body?.postcode === "string" ? body.postcode : "",
    beds: parseNumberish(body?.beds),
    baths: parseNumberish(body?.baths),
    cars: parseNumberish(body?.cars),
    landSize: parseNumberish(body?.landSize),
    propertyType:
      typeof body?.propertyType === "string" ? body.propertyType : null,
    lat: parseNumberish(body?.lat),
    lng: parseNumberish(body?.lng),
    heroImageUrl:
      typeof body?.heroImageUrl === "string" ? body.heroImageUrl : null,
    galleryImageUrls: Array.isArray(body?.galleryImageUrls)
      ? body.galleryImageUrls.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
    tags: Array.isArray(body?.tags)
      ? body.tags.filter((value): value is string => typeof value === "string")
      : [],
    listingText:
      typeof body?.listingText === "string" ? body.listingText : null,
    status:
      body?.status === "open" ||
      body?.status === "locked" ||
      body?.status === "sold" ||
      body?.status === "withdrawn" ||
      body?.status === "unresolved"
        ? body.status
        : "open",
    parseStatus:
      body?.parseStatus === "success" ||
      body?.parseStatus === "partial" ||
      body?.parseStatus === "failed"
        ? body.parseStatus
        : "partial",
    warnings: Array.isArray(body?.warnings)
      ? body.warnings.filter(
          (value): value is string => typeof value === "string",
        )
      : [],
  };
}

function toFailureResponse(
  result: Exclude<PublishAdminPropertyResult, { ok: true }>,
) {
  return NextResponse.json(
    {
      error: result.error,
      fieldErrors: result.fieldErrors,
    },
    {
      status: result.status,
    },
  );
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before publishing properties.",
      },
      {
        status: 401,
      },
    );
  }

  if (currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error: "Only admin users can publish properties.",
      },
      {
        status: 403,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as PublishRequestBody | null;
  const result = await publishAdminProperty({
    draft: getDraftFromBody(body),
    createdBy: currentUser.uid,
  });

  if (!result.ok) {
    return toFailureResponse(result);
  }

  const weekId = typeof body?.weekId === "string" ? body.weekId : null;
  const week = weekId ? await getWeekById(weekId) : null;
  const propertyTitle =
    typeof body?.addressLine === "string" && body.addressLine.trim().length > 0
      ? body.addressLine.trim()
      : typeof body?.title === "string" && body.title.trim().length > 0
        ? body.title.trim()
        : "Property";

  await upsertActivity({
    id: `property-added-${result.propertyId}`,
    type: "property_added",
    propertyId: result.propertyId,
    weekId,
    title: "New property added",
    body: week
      ? `${propertyTitle} is now live for Week ${week.weekNumber}.`
      : `${propertyTitle} has been published to the game.`,
  });

  revalidatePath("/");
  revalidatePath("/profile");
  revalidatePath("/admin/properties");

  return NextResponse.json({
    ok: true,
    propertyId: result.propertyId,
    title: propertyTitle,
    message: "Property published successfully.",
  });
}
