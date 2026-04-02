import { NextResponse } from "next/server";
import {
  createSessionFromIdToken,
  getAuthSessionCookieName,
  getAuthSessionMaxAgeSeconds,
  getDefaultRedirectForRole,
  sanitizeRedirectPath,
} from "@/features/auth/auth-service";

export const runtime = "nodejs";

type SessionRequestBody = {
  idToken?: string;
  redirectTo?: string;
};

export async function POST(request: Request) {
  const body = (await request
    .json()
    .catch(() => null)) as SessionRequestBody | null;
  const idToken = typeof body?.idToken === "string" ? body.idToken : "";
  const requestedRedirect =
    typeof body?.redirectTo === "string" ? body.redirectTo : null;
  const session = await createSessionFromIdToken(idToken);

  if (!session.ok) {
    return NextResponse.json(
      {
        error: session.error,
      },
      {
        status: session.status,
      },
    );
  }

  const response = NextResponse.json({
    redirectTo: sanitizeRedirectPath(
      requestedRedirect,
      getDefaultRedirectForRole(session.user.role),
    ),
    user: {
      displayName: session.user.displayName,
      email: session.user.email,
      role: session.user.role,
    },
  });

  response.cookies.set({
    name: getAuthSessionCookieName(),
    value: session.sessionCookie,
    httpOnly: true,
    maxAge: getAuthSessionMaxAgeSeconds(),
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}

export function DELETE() {
  const response = NextResponse.json({
    success: true,
  });

  response.cookies.set({
    name: getAuthSessionCookieName(),
    value: "",
    httpOnly: true,
    maxAge: 0,
    path: "/",
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
  });

  return response;
}
