import { PropertyManagementTable } from "@/components/admin/property-management-table";
import { EmptyState } from "@/components/shared/empty-state";
import { SectionHeader } from "@/components/shared/section-header";
import { getAdminProperties } from "@/features/properties/property-service";

export default async function AdminPropertiesPage() {
  const properties = await getAdminProperties();

  return (
    <main className="space-y-6">
      <SectionHeader
        eyebrow="Admin"
        title="Manage all properties"
        description="Review every published property, jump into edits, and make quick sold, withdrawn, or unresolved updates without leaving the management flow."
      />

      {properties.length === 0 ? (
        <EmptyState
          description="No properties have been published yet. Once the first listings are ingested, they will appear here for edits and status updates."
          title="No properties to manage yet"
        />
      ) : (
        <PropertyManagementTable properties={properties} />
      )}
    </main>
  );
}
