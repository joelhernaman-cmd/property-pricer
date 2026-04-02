import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getPropertyById } from "@/features/properties/property-service";
import { upsertActivity } from "@/features/activity/activity-service";
import { getCurrentUser } from "@/features/auth/auth-service";
import { updateAdminPropertyStatus } from "@/features/properties/property-service";
import { recomputeActualSeasonResults } from "@/features/results/results-service";

export const runtime = "nodejs";

type StatusRequestBody = {
  propertyId?: unknown;
  status?: unknown;
  soldPrice?: unknown;
};

function parseSoldPrice(value: unknown) {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string") {
    const cleaned = value.trim().replace(/[^\d]/g, "");

    if (cleaned.length === 0) {
      return null;
    }

    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before updating property status.",
      },
      {
        status: 401,
      },
    );
  }

  if (currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error: "Only admin users can update property status.",
      },
      {
        status: 403,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as StatusRequestBody | null;
  const propertyId =
    typeof body?.propertyId === "string" ? body.propertyId.trim() : "";
  const status =
    body?.status === "sold" ||
    body?.status === "withdrawn" ||
    body?.status === "unresolved"
      ? body.status
      : null;

  if (!status) {
    return NextResponse.json(
      {
        error: "Choose a valid admin status action.",
      },
      {
        status: 400,
      },
    );
  }

  const result = await updateAdminPropertyStatus({
    propertyId,
    status,
    soldPrice: parseSoldPrice(body?.soldPrice),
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

  const property = await getPropertyById(propertyId);
  const recomputeSummary = await recomputeActualSeasonResults();

  if (property && status === "withdrawn") {
    await upsertActivity({
      id: `property-withdrawn-${propertyId}`,
      type: "property_withdrawn",
      propertyId,
      weekId: property.weekId,
      title: "Property withdrawn",
      body: `${property.addressLine || property.title} has been removed from actual-price scoring.`,
    });
  }

  revalidatePath("/");
  revalidatePath("/leaderboard");
  revalidatePath("/profile");
  revalidatePath("/admin/properties");
  revalidatePath(`/admin/properties/${propertyId}`);
  revalidatePath(`/property/${propertyId}`);

  return NextResponse.json({
    ok: true,
    message:
      status === "sold"
        ? "Property marked sold."
        : status === "withdrawn"
          ? "Property marked withdrawn."
          : "Property marked unresolved.",
    recomputeSummary,
  });
}
