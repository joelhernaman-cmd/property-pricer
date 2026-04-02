import type { ReactNode } from "react";
import { TopNav } from "@/components/layout/top-nav";
import { cn } from "@/lib/utils";

type AppShellProps = {
  children: ReactNode;
  className?: string;
};

export function AppShell({ children, className }: AppShellProps) {
  return (
    <div className="ambient-shell min-h-screen bg-transparent text-white">
      <div className="pointer-events-none absolute inset-x-0 top-0 h-72 bg-[radial-gradient(circle_at_top,rgba(98,214,255,0.12),transparent_56%)]" />
      <TopNav />
      <div
        className={cn(
          "relative mx-auto flex min-h-[calc(100vh-88px)] w-full max-w-6xl flex-col px-4 pt-6 pb-12 sm:px-6 sm:pt-8",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
}
