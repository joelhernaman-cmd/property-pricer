import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json(
    {
      phase: 0,
      status: "not-implemented",
      message: "Guess upserts are planned for a later phase.",
    },
    { status: 501 },
  );
}
