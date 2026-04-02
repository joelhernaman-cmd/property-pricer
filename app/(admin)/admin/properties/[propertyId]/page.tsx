import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PropertyDraftForm } from "@/components/admin/property-draft-form";
import { StatusActionMenu } from "@/components/admin/status-action-menu";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import {
  createAdminDraftFromProperty,
  getPropertyById,
} from "@/features/properties/property-service";
import { getAllWeeks } from "@/features/weeks/week-service";
import { notFound } from "next/navigation";

type AdminPropertyPageProps = {
  params: Promise<{ propertyId: string }>;
};

export default async function AdminPropertyPage({
  params,
}: AdminPropertyPageProps) {
  const { propertyId } = await params;
  const [property, weeks] = await Promise.all([
    getPropertyById(propertyId),
    getAllWeeks(),
  ]);

  if (!property) {
    notFound();
  }

  return (
    <main className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <Link
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-slate-200 transition hover:border-sky-300/25 hover:bg-sky-300/10"
          href="/admin/properties"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to properties
        </Link>
      </div>

      <SectionHeader
        eyebrow="Admin"
        title={property.addressLine || property.title}
        description="Tidy the listing details here, then use the quick status controls when the property sells, gets withdrawn, or becomes unresolved."
      />

      {weeks.length === 0 ? (
        <EmptyState
          description="Seed the season weeks before editing week assignments on properties."
          title="Weeks are not available yet"
        />
      ) : (
        <div className="grid gap-4 xl:grid-cols-[1.08fr_0.92fr]">
          <PropertyDraftForm
            defaultWeekId={property.weekId}
            extraPayload={{ propertyId: property.id }}
            initialDraft={createAdminDraftFromProperty(property)}
            mode="edit"
            onSubmitted={() => undefined}
            submitEndpoint={`/api/admin/properties/update`}
            submitLabel="Save changes"
            weeks={weeks.map((week) => ({
              id: week.id,
              label: `Week ${week.weekNumber}`,
              isActive: week.id === property.weekId || week.isActive,
            }))}
          />

          <section className="space-y-4">
            <div className="surface-card rounded-[1.75rem] p-5 sm:p-6">
              <div className="space-y-3">
                <p className="text-xs font-semibold tracking-[0.24em] text-slate-400 uppercase">
                  Quick status actions
                </p>
                <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
                  Update the lifecycle fast
                </h2>
                <p className="text-sm leading-6 text-slate-300">
                  Use these actions when the listing sells, gets withdrawn, or
                  needs to be marked unresolved. These writes stay server-owned
                  so downstream recomputation can hook in later.
                </p>
              </div>

              <div className="mt-5">
                <StatusActionMenu
                  currentStatus={property.status}
                  propertyId={property.id}
                  soldPrice={property.soldPrice}
                />
              </div>
            </div>

            <div className="surface-card rounded-[1.75rem] p-5 sm:p-6">
              <div className="space-y-2">
                <p className="text-xs font-semibold tracking-[0.24em] text-slate-400 uppercase">
                  Current details
                </p>
                <h3 className="font-display text-xl font-semibold tracking-tight text-white">
                  {property.suburb || "Suburb pending"}
                </h3>
                <p className="text-sm leading-6 text-slate-300">
                  Source: {property.sourceSite} | Published:{" "}
                  {property.publishedAt ? "Yes" : "No"} | Sold price:{" "}
                  {property.soldPrice ?? "Pending"}
                </p>
              </div>
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
