import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight, LibraryBig, Plus, Sparkles } from "lucide-react";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { getAdminProperties } from "@/features/properties/property-service";
import { getCurrentWeekSnapshot } from "@/features/weeks/week-service";

function AdminActionCard({
  href,
  title,
  description,
  icon,
}: {
  href: string;
  title: string;
  description: string;
  icon: ReactNode;
}) {
  return (
    <Link
      className="surface-card surface-card-interactive flex items-start justify-between gap-4 rounded-[1.75rem] p-5 sm:p-6"
      href={href}
    >
      <div className="space-y-3">
        <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-300/12 text-sky-100">
          {icon}
        </div>
        <div>
          <h2 className="font-display text-xl font-semibold tracking-tight text-white">
            {title}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-6 text-slate-300">
            {description}
          </p>
        </div>
      </div>
      <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-xs font-semibold tracking-[0.18em] text-slate-200 uppercase">
        Open
        <ChevronRight className="h-4 w-4" />
      </span>
    </Link>
  );
}

export default async function AdminPage() {
  const [weekSnapshot, properties] = await Promise.all([
    getCurrentWeekSnapshot(),
    getAdminProperties(),
  ]);
  const activeWeekLabel = weekSnapshot.currentWeek
    ? `Week ${weekSnapshot.currentWeek.weekNumber}`
    : "No active week";
  const publishedCount = properties.filter(
    (property) => property.publishedAt !== null,
  ).length;

  return (
    <main className="space-y-6">
      <SectionHeader
        eyebrow="Admin"
        title="Run the weekly drop"
        description="Create the current week’s properties, publish them quickly, and keep the player feed moving without needing console work."
        badge={
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
            {activeWeekLabel}
          </span>
        }
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <AdminActionCard
          description="Paste a listing URL, review the best-effort draft, and publish it straight into the active week."
          href="/admin/properties/new"
          icon={<Plus className="h-5 w-5" />}
          title="Create and publish property"
        />
        <AdminActionCard
          description="Review every property already in the season, update statuses, and keep sold outcomes tidy."
          href="/admin/properties"
          icon={<LibraryBig className="h-5 w-5" />}
          title="Manage published properties"
        />
      </div>

      {properties.length === 0 ? (
        <EmptyState
          action={
            <Link
              className="focus-ring inline-flex items-center gap-2 rounded-[1.2rem] bg-sky-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200"
              href="/admin/properties/new"
            >
              <Sparkles className="h-4 w-4" />
              Publish first property
            </Link>
          }
          description="The admin flow is ready. Publish the first property and it will appear on the player home screen for the active week."
          eyebrow="Launch path"
          title="No properties published yet"
        />
      ) : (
        <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-emerald-100 uppercase">
              {publishedCount} published
            </span>
            <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
              {properties.length} total properties
            </span>
          </div>
          <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-300">
            The end-to-end path is ready from admin login through player
            visibility. Use the create screen for new listings and the property
            management screen for manual updates.
          </p>
        </section>
      )}
    </main>
  );
}
