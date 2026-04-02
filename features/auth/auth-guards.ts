import "server-only";
import { redirect } from "next/navigation";
import {
  getCurrentUser,
  getDefaultRedirectForRole,
  sanitizeRedirectPath,
} from "@/features/auth/auth-service";
import type { AuthenticatedUser } from "@/types/user";

type GuardOptions = {
  fallbackPath?: string;
  redirectTo?: string;
};

function getLoginPath(redirectTo: string) {
  return `/login?redirectTo=${encodeURIComponent(redirectTo)}`;
}

export async function requireAuthenticatedUser(
  options: GuardOptions = {},
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    const redirectTo = sanitizeRedirectPath(options.redirectTo, "/");
    redirect(getLoginPath(redirectTo));
  }

  return user;
}

export async function requireAdminUser(
  options: GuardOptions = {},
): Promise<AuthenticatedUser> {
  const user = await getCurrentUser();

  if (!user) {
    const redirectTo = sanitizeRedirectPath(options.redirectTo, "/admin");
    redirect(getLoginPath(redirectTo));
  }

  if (user.role !== "admin") {
    redirect(options.fallbackPath ?? getDefaultRedirectForRole(user.role));
  }

  return user;
}

export async function redirectAuthenticatedUser(
  redirectTo: string | null | undefined,
) {
  const user = await getCurrentUser();

  if (!user) {
    return;
  }

  redirect(
    sanitizeRedirectPath(redirectTo, getDefaultRedirectForRole(user.role)),
  );
}
