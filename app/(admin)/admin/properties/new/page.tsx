import { IngestUrlForm } from "@/components/admin/ingest-url-form";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import {
  getCurrentWeekSnapshot,
  getAllWeeks,
} from "@/features/weeks/week-service";

export default async function AdminNewPropertyPage() {
  const [weeks, currentWeekSnapshot] = await Promise.all([
    getAllWeeks(),
    getCurrentWeekSnapshot(),
  ]);
  const defaultWeekId =
    currentWeekSnapshot.currentWeek?.id ?? weeks[0]?.id ?? "";

  return (
    <main className="space-y-6">
      <SectionHeader
        description="Paste a listing URL, pull a best-effort draft, review the key fields, and publish it into the right week without getting blocked by partial parsing."
        eyebrow="Admin"
        title="Ingest and publish property"
      />

      {weeks.length === 0 ? (
        <EmptyState
          description="Seed the 8-week schedule before publishing properties. Once the weeks exist, the admin ingest flow will let you assign each draft straight into the correct week."
          title="No weeks available yet"
        />
      ) : (
        <IngestUrlForm
          defaultWeekId={defaultWeekId}
          weeks={weeks.map((week) => ({
            id: week.id,
            label: `Week ${week.weekNumber}`,
            isActive:
              currentWeekSnapshot.currentWeek?.id === week.id || week.isActive,
          }))}
        />
      )}
    </main>
  );
}
