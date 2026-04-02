import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/auth-service";
import { updateAdminProperty } from "@/features/properties/property-service";
import type { AdminPropertyDraft } from "@/features/properties/property-parser";

export const runtime = "nodejs";

type UpdateRequestBody = {
  propertyId?: unknown;
} & {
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

function getDraftFromBody(body: UpdateRequestBody | null): AdminPropertyDraft {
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
    parseStatus: "success",
    warnings: [],
  };
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before updating properties.",
      },
      {
        status: 401,
      },
    );
  }

  if (currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error: "Only admin users can update properties.",
      },
      {
        status: 403,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as UpdateRequestBody | null;
  const propertyId =
    typeof body?.propertyId === "string" ? body.propertyId.trim() : "";
  const result = await updateAdminProperty({
    propertyId,
    draft: getDraftFromBody(body),
  });

  if (!result.ok) {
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

  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${propertyId}`);

  return NextResponse.json({
    ok: true,
    propertyId,
    title:
      typeof body?.addressLine === "string" &&
      body.addressLine.trim().length > 0
        ? body.addressLine.trim()
        : typeof body?.title === "string" && body.title.trim().length > 0
          ? body.title.trim()
          : "Property",
    message: "Property changes saved.",
  });
}
