import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/auth-service";
import { recordAnalyticsEvent } from "@/features/analytics/analytics-service";
import { getPropertyById } from "@/features/properties/property-service";

export const runtime = "nodejs";

type AnalyticsRequestBody = {
  eventType?: unknown;
  propertyId?: unknown;
};

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before tracking analytics events.",
      },
      {
        status: 401,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as AnalyticsRequestBody | null;

  if (body?.eventType !== "property_view") {
    return NextResponse.json(
      {
        error: "Unsupported analytics event.",
      },
      {
        status: 400,
      },
    );
  }

  const propertyId =
    typeof body?.propertyId === "string" ? body.propertyId.trim() : "";

  if (propertyId.length === 0) {
    return NextResponse.json(
      {
        error: "A property id is required for property view tracking.",
      },
      {
        status: 400,
      },
    );
  }

  const property = await getPropertyById(propertyId);

  if (!property || !property.publishedAt) {
    return NextResponse.json(
      {
        error: "This property could not be found.",
      },
      {
        status: 404,
      },
    );
  }

  await recordAnalyticsEvent({
    type: "property_view",
    userId: currentUser.uid,
    propertyId: property.id,
    weekId: property.weekId,
    source: "app",
    metadata: {
      status: property.status,
    },
  });

  return NextResponse.json({
    ok: true,
  });
}
