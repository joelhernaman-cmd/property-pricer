import Link from "next/link";
import { Flame, Gavel, Sparkles, Trophy } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { formatPerthDateTime } from "@/lib/time/formatters";
import { cn } from "@/lib/utils";
import type { ActivityRecord } from "@/types/activity";

type ActivityFeedProps = {
  activities: ActivityRecord[];
};

function getActivityIcon(type: ActivityRecord["type"]) {
  switch (type) {
    case "property_sold":
      return Gavel;
    case "property_added":
      return Sparkles;
    case "property_withdrawn":
      return Flame;
    case "weekly_reveal":
    default:
      return Trophy;
  }
}

function getActivityHref(activity: ActivityRecord) {
  if (activity.type === "weekly_reveal" && activity.weekId) {
    return `/week/${activity.weekId}`;
  }

  if (activity.propertyId) {
    return `/property/${activity.propertyId}`;
  }

  return null;
}

export function ActivityFeed({ activities }: ActivityFeedProps) {
  if (activities.length === 0) {
    return (
      <EmptyState
        description="Weekly reveals, sold outcomes, and admin updates will appear here once the season starts moving."
        eyebrow="Activity"
        title="No recent activity yet"
      />
    );
  }

  return (
    <section className="surface-card rounded-[1.8rem] p-4 sm:p-5">
      <div className="border-b border-white/8 pb-4">
        <p className="text-xs font-semibold tracking-[0.26em] text-slate-400 uppercase">
          Activity feed
        </p>
        <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
          Recent momentum
        </h2>
      </div>

      <div className="mt-4 space-y-3">
        {activities.map((activity) => {
          const ActivityIcon = getActivityIcon(activity.type);
          const href = getActivityHref(activity);
          const content = (
            <article
              className={cn(
                "rounded-[1.35rem] border border-white/10 bg-white/5 p-4 transition",
                href ? "hover:border-sky-300/20 hover:bg-sky-300/8" : "",
              )}
            >
              <div className="flex items-start gap-3">
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-300/12 text-sky-100">
                  <ActivityIcon className="h-5 w-5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <p className="text-sm font-semibold text-white">
                      {activity.title}
                    </p>
                    <span className="text-[11px] font-medium tracking-[0.14em] text-slate-500 uppercase">
                      {formatPerthDateTime(activity.createdAt)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    {activity.body}
                  </p>
                </div>
              </div>
            </article>
          );

          if (!href) {
            return <div key={activity.id}>{content}</div>;
          }

          return (
            <Link className="block" href={href} key={activity.id}>
              {content}
            </Link>
          );
        })}
      </div>
    </section>
  );
}
