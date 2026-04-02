import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";

export default function RulesPage() {
  return (
    <main className="space-y-6">
      <SectionHeader
        eyebrow="Rules"
        title="Rules scaffold"
        description="Game rules from the implementation plan will be rendered here in a later phase."
      />
      <EmptyState
        title="Rules placeholder"
        description="Phase 0 creates the route only and avoids adding product logic ahead of schedule."
      />
    </main>
  );
}
