import { NextResponse } from "next/server";

export function POST() {
  return NextResponse.json(
    {
      phase: 0,
      status: "not-implemented",
      message: "Weekly reveal automation is planned for a later phase.",
    },
    { status: 501 },
  );
}
