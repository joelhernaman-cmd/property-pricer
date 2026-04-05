import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/auth-service";
import { ingestListingFromUrl } from "@/features/properties/property-ingestion-service";

export const runtime = "nodejs";

type IngestRequestBody = {
  url?: unknown;
};

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before using admin ingestion.",
      },
      {
        status: 401,
      },
    );
  }

  if (currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error: "Only admin users can ingest listings.",
      },
      {
        status: 403,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as IngestRequestBody | null;
  const url = typeof body?.url === "string" ? body.url.trim() : "";

  if (url.length === 0) {
    return NextResponse.json(
      {
        error: "Paste a listing URL to fetch a draft.",
      },
      {
        status: 400,
      },
    );
  }

  const result = await ingestListingFromUrl(url);

  return NextResponse.json(result);
}
