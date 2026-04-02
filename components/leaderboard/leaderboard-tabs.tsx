import Link from "next/link";
import { cn } from "@/lib/utils";

type LeaderboardTab = "weekly" | "actual" | "season";

type LeaderboardTabsProps = {
  activeTab: LeaderboardTab;
};

const TABS: { id: LeaderboardTab; label: string }[] = [
  { id: "weekly", label: "Weekly" },
  { id: "actual", label: "Actual" },
  { id: "season", label: "Season" },
];

export function LeaderboardTabs({ activeTab }: LeaderboardTabsProps) {
  return (
    <div className="surface-card inline-flex flex-wrap gap-2 rounded-[1.5rem] p-2">
      {TABS.map((tab) => {
        const isActive = tab.id === activeTab;

        return (
          <Link
            className={cn(
              "focus-ring rounded-[1.1rem] px-4 py-2 text-sm font-semibold tracking-[0.18em] uppercase transition",
              isActive
                ? "bg-sky-300 text-slate-950"
                : "text-slate-300 hover:bg-white/6 hover:text-white",
            )}
            href={`/leaderboard?tab=${tab.id}`}
            key={tab.id}
          >
            {tab.label}
          </Link>
        );
      })}
    </div>
  );
}
