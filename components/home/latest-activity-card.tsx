import { Flame, Gavel, Sparkles, Trophy } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import type { ActivityRecord } from "@/types/activity";

type LatestActivityCardProps = {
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

export function LatestActivityCard({ activities }: LatestActivityCardProps) {
  if (activities.length === 0) {
    return (
      <EmptyState
        className="h-full"
        description="Weekly reveals and sold outcomes will show up here as soon as the game starts moving."
        eyebrow="Latest activity"
        title="Nothing live yet"
      />
    );
  }

  const headline = activities[0];
  const rest = activities.slice(1);

  if (!headline) {
    return null;
  }

  const HeadlineIcon = getActivityIcon(headline.type);

  return (
    <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
      <div className="space-y-5">
        <div>
          <p className="text-xs font-semibold tracking-[0.3em] text-slate-400 uppercase">
            Latest activity
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
            Keep an eye on the momentum
          </h2>
        </div>

        <article className="rounded-[1.5rem] border border-white/8 bg-white/5 p-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-sky-300/12 text-sky-100">
              <HeadlineIcon className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-white">
                {headline.title}
              </p>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {headline.body}
              </p>
            </div>
          </div>
        </article>

        {rest.length > 0 ? (
          <div className="space-y-3">
            {rest.map((activity) => (
              <div
                className="flex items-start justify-between gap-3 border-t border-white/6 pt-3"
                key={activity.id}
              >
                <div>
                  <p className="text-sm font-medium text-slate-100">
                    {activity.title}
                  </p>
                  <p className="mt-1 text-sm text-slate-400">{activity.body}</p>
                </div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </section>
  );
}
