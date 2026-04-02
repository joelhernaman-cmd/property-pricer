import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { requireAdminUser } from "@/features/auth/auth-guards";

type AdminLayoutProps = {
  children: ReactNode;
};

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: AdminLayoutProps) {
  await requireAdminUser({
    redirectTo: "/admin",
  });

  return <AppShell>{children}</AppShell>;
}
