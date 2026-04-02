import { ArrowUpRight, MapPinned, Navigation } from "lucide-react";

type MapPreviewProps = {
  addressLine: string;
  locationLine: string;
  lat: number | null;
  lng: number | null;
};

function getMapsHref({ addressLine, locationLine, lat, lng }: MapPreviewProps) {
  if (lat !== null && lng !== null) {
    return `https://www.google.com/maps?q=${lat},${lng}`;
  }

  const query = [addressLine, locationLine]
    .filter((value) => value.trim().length > 0)
    .join(", ");

  return `https://www.google.com/maps?q=${encodeURIComponent(query)}`;
}

function formatCoordinate(value: number) {
  return new Intl.NumberFormat("en-AU", {
    minimumFractionDigits: 4,
    maximumFractionDigits: 4,
  }).format(value);
}

export function MapPreview({
  addressLine,
  locationLine,
  lat,
  lng,
}: MapPreviewProps) {
  const hasCoordinates = lat !== null && lng !== null;
  const coordinatesLabel =
    typeof lat === "number" && typeof lng === "number"
      ? `${formatCoordinate(lat)} / ${formatCoordinate(lng)}`
      : "Not available";
  const mapsHref = getMapsHref({
    addressLine,
    locationLine,
    lat,
    lng,
  });

  return (
    <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-[0.28em] text-slate-400 uppercase">
            Location
          </p>
          <h2 className="font-display mt-2 text-2xl font-semibold tracking-tight text-white">
            Map preview
          </h2>
        </div>
        <a
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm font-medium text-white transition hover:border-sky-300/25 hover:bg-sky-300/10"
          href={mapsHref}
          rel="noreferrer"
          target="_blank"
        >
          Open maps
          <ArrowUpRight className="h-4 w-4" />
        </a>
      </div>

      <div className="relative mt-5 overflow-hidden rounded-[1.6rem] border border-white/10 bg-[linear-gradient(135deg,rgba(98,214,255,0.12),rgba(6,12,20,0.2)),linear-gradient(180deg,#0d1724_0%,#09111a_100%)] p-5">
        <div className="absolute inset-0 bg-[linear-gradient(rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(90deg,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:26px_26px] opacity-60" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(98,214,255,0.15),transparent_42%)]" />

        <div className="relative flex min-h-64 flex-col justify-between">
          <div className="flex items-start justify-between gap-4">
            <div className="max-w-[15rem] space-y-2">
              <p className="text-xs font-semibold tracking-[0.22em] text-sky-200 uppercase">
                Nearby context
              </p>
              <p className="text-sm leading-6 text-slate-200">
                {hasCoordinates
                  ? "Pinpointed from the listing metadata for quick location context."
                  : "Address preview only. Coordinates were not available on the listing."}
              </p>
            </div>
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-white/10 bg-black/15 text-sky-100 backdrop-blur-sm">
              <Navigation className="h-5 w-5" />
            </div>
          </div>

          <div className="relative my-8 flex items-center justify-center">
            <div className="absolute h-28 w-28 rounded-full border border-sky-300/18 bg-sky-300/8 blur-sm" />
            <div className="absolute h-44 w-44 rounded-full border border-white/8" />
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-sky-300/28 bg-sky-300/18 text-sky-50 shadow-[0_16px_34px_rgba(98,214,255,0.18)]">
              <MapPinned className="h-6 w-6" />
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-white/10 bg-black/12 px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                Address
              </p>
              <p className="mt-2 text-sm font-medium text-white">
                {addressLine}
              </p>
              <p className="mt-1 text-xs text-slate-400">{locationLine}</p>
            </div>
            <div className="rounded-2xl border border-white/10 bg-black/12 px-4 py-3">
              <p className="text-[10px] font-semibold tracking-[0.22em] text-slate-400 uppercase">
                Coordinates
              </p>
              <p className="mt-2 text-sm font-medium text-white">
                {coordinatesLabel}
              </p>
              <p className="mt-1 text-xs text-slate-400">
                {hasCoordinates
                  ? "Use the listing link for the full map context."
                  : "The listing did not expose a usable map pin."}
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
