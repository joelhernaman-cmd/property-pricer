import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/features/auth/auth-service";
import { recomputeActualSeasonResults } from "@/features/results/results-service";

export const runtime = "nodejs";

export async function POST() {
  const currentUser = await getCurrentUser();

  if (!currentUser) {
    return NextResponse.json(
      {
        error:
          "You need to sign in before running actual leaderboard recomputation.",
      },
      {
        status: 401,
      },
    );
  }

  if (currentUser.role !== "admin") {
    return NextResponse.json(
      {
        error: "Only admin users can trigger actual leaderboard recomputation.",
      },
      {
        status: 403,
      },
    );
  }

  const summary = await recomputeActualSeasonResults();

  revalidatePath("/");
  revalidatePath("/leaderboard");

  return NextResponse.json({
    ok: true,
    summary,
  });
}
