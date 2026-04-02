import { Clock3 } from "lucide-react";
import { StatusActionMenu } from "@/components/admin/status-action-menu";
import { StatusBadge } from "@/components/property/status-badge";
import { formatPerthDateTime } from "@/lib/time/formatters";
import { formatAudCurrency } from "@/lib/utils/numbers";
import type { AdminPropertyListItem } from "@/features/properties/property-service";

type PropertyManagementTableProps = {
  properties: AdminPropertyListItem[];
};

function getPublishedLabel(property: AdminPropertyListItem) {
  if (!property.publishedAt) {
    return "Draft";
  }

  return `Published ${formatPerthDateTime(property.publishedAt)}`;
}

export function PropertyManagementTable({
  properties,
}: PropertyManagementTableProps) {
  return (
    <section className="space-y-4">
      {properties.map((property) => (
        <article
          className="surface-card rounded-[1.75rem] p-5 sm:p-6"
          key={property.id}
        >
          <div className="flex flex-col gap-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-slate-300 uppercase">
                    {property.weekLabel}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.2em] text-slate-300 uppercase">
                    {property.sourceSite}
                  </span>
                  <StatusBadge status={property.status} />
                </div>

                <div>
                  <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
                    {property.addressLine}
                  </h2>
                  <p className="mt-1 text-sm text-slate-400">
                    {property.suburb || "Suburb pending"}
                  </p>
                </div>
              </div>

              <div className="rounded-[1.3rem] border border-white/10 bg-black/12 px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                  Sold price
                </p>
                <p className="font-display mt-2 text-lg font-semibold text-white">
                  {property.soldPrice !== null
                    ? formatAudCurrency(property.soldPrice)
                    : "Pending"}
                </p>
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-3">
              <div className="rounded-[1.2rem] border border-white/10 bg-black/12 px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                  Published state
                </p>
                <p className="mt-2 text-sm font-medium text-white">
                  {getPublishedLabel(property)}
                </p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-black/12 px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                  Last updated
                </p>
                <p className="mt-2 text-sm font-medium text-white">
                  {formatPerthDateTime(property.updatedAt)}
                </p>
              </div>
              <div className="rounded-[1.2rem] border border-white/10 bg-black/12 px-4 py-3">
                <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                  Lifecycle
                </p>
                <p className="mt-2 inline-flex items-center gap-2 text-sm font-medium text-white">
                  <Clock3 className="h-4 w-4 text-slate-400" />
                  Manual updates stay instant and server-owned
                </p>
              </div>
            </div>

            <StatusActionMenu
              currentStatus={property.status}
              propertyId={property.id}
              soldPrice={property.soldPrice}
            />
          </div>
        </article>
      ))}
    </section>
  );
}
