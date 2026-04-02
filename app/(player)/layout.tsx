import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { requireAuthenticatedUser } from "@/features/auth/auth-guards";

type PlayerLayoutProps = {
  children: ReactNode;
};

export const dynamic = "force-dynamic";

export default async function PlayerLayout({ children }: PlayerLayoutProps) {
  await requireAuthenticatedUser({
    redirectTo: "/",
  });

  return <AppShell>{children}</AppShell>;
}
