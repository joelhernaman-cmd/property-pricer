import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { recordAnalyticsEvent } from "@/features/analytics/analytics-service";
import { getCurrentUser } from "@/features/auth/auth-service";
import { upsertUserGuess } from "@/features/guesses/guess-service";
import { formatPerthDateTime } from "@/lib/time/formatters";

export const runtime = "nodejs";

type GuessRequestBody = {
  propertyId?: unknown;
  bestGuess?: unknown;
  lowGuess?: unknown;
  highGuess?: unknown;
  note?: unknown;
};

export async function POST(request: Request) {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error: "You need to sign in before saving a guess.",
      },
      {
        status: 401,
      },
    );
  }

  const body = (await request
    .json()
    .catch(() => null)) as GuessRequestBody | null;
  const propertyId =
    typeof body?.propertyId === "string" ? body.propertyId.trim() : "";
  const result = await upsertUserGuess({
    userId: currentUser.uid,
    propertyId,
    bestGuess: body?.bestGuess,
    lowGuess: body?.lowGuess,
    highGuess: body?.highGuess,
    note: body?.note,
  });

  if (!result.ok) {
    return NextResponse.json(
      {
        error: result.error,
        errors: result.errors,
      },
      {
        status: result.status,
      },
    );
  }

  revalidatePath("/");
  revalidatePath(`/property/${propertyId}`);

  try {
    await recordAnalyticsEvent({
      type: "guess_submission",
      userId: currentUser.uid,
      propertyId: result.guess.propertyId,
      weekId: result.guess.weekId,
      source: "app",
      metadata: {
        isNew: result.isNew,
      },
    });
  } catch {
    // Analytics should never block a successful guess save.
  }

  return NextResponse.json({
    message: result.isNew ? "Guess saved." : "Guess updated.",
    guess: {
      bestGuess: result.guess.bestGuess,
      lowGuess: result.guess.lowGuess,
      highGuess: result.guess.highGuess,
      note: result.guess.note ?? "",
      updatedAtLabel: formatPerthDateTime(result.guess.updatedAt),
    },
  });
}
