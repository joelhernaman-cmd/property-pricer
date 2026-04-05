"use client";

import { AlertTriangle, CheckCircle2, Link2, LoaderCircle } from "lucide-react";
import { type FormEvent, useState } from "react";
import { PropertyDraftForm } from "@/components/admin/property-draft-form";
import type { ListingIngestionMetadata } from "@/features/properties/ingestion/types";
import type {
  AdminPropertyDraft,
  IngestionParseStatus,
} from "@/features/properties/property-parser";
import { cn } from "@/lib/utils";

type AdminWeekOption = {
  id: string;
  label: string;
  isActive: boolean;
};

type IngestUrlFormProps = {
  defaultWeekId: string;
  weeks: AdminWeekOption[];
};

type IngestResponse = {
  draft?: AdminPropertyDraft;
  metadata?: ListingIngestionMetadata;
  error?: string;
};

const INGESTION_PROVIDER_LABELS: Record<
  ListingIngestionMetadata["providerUsed"],
  string
> = {
  "direct-fetch": "Direct fetch",
  firecrawl: "Firecrawl backup",
  "url-fallback": "URL fallback",
};

const PARSE_STATUS_STYLES: Record<
  IngestionParseStatus,
  {
    label: string;
    className: string;
  }
> = {
  success: {
    label: "Strong parse",
    className: "border-emerald-400/20 bg-emerald-400/10 text-emerald-100",
  },
  partial: {
    label: "Partial parse",
    className: "border-amber-300/20 bg-amber-300/10 text-amber-100",
  },
  failed: {
    label: "Manual review needed",
    className: "border-white/10 bg-white/5 text-slate-200",
  },
};

export function IngestUrlForm({ defaultWeekId, weeks }: IngestUrlFormProps) {
  const [url, setUrl] = useState("");
  const [draft, setDraft] = useState<AdminPropertyDraft | null>(null);
  const [metadata, setMetadata] = useState<ListingIngestionMetadata | null>(
    null,
  );
  const [draftVersion, setDraftVersion] = useState(0);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isFetching, setIsFetching] = useState(false);

  async function handleIngest(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setSuccessMessage(null);
    setIsFetching(true);

    try {
      const response = await fetch("/api/admin/ingest-listing", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          url,
        }),
      });
      const data = (await response.json()) as IngestResponse;

      if (!response.ok || !data.draft) {
        setErrorMessage(
          data.error ?? "Unable to fetch that listing right now.",
        );
        return;
      }

      setDraft(data.draft);
      setMetadata(data.metadata ?? null);
      setDraftVersion((currentValue) => currentValue + 1);
    } catch {
      setErrorMessage("Unable to fetch that listing right now.");
    } finally {
      setIsFetching(false);
    }
  }

  return (
    <section className="space-y-5">
      <form
        className="surface-card-strong space-y-4 rounded-[1.9rem] p-5 sm:p-6"
        onSubmit={(event) => {
          void handleIngest(event);
        }}
      >
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.28em] text-sky-300/80 uppercase">
            Ingest listing
          </p>
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              Paste the listing URL and pull a draft
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              The parser tries Open Graph, JSON-LD, meta tags, and defensive
              fallbacks. If extraction is partial, you can still finish the
              draft manually and publish.
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="focus-ring flex flex-1 items-center gap-3 rounded-[1.35rem] border border-white/10 bg-white/5 px-4 py-3">
            <Link2 className="h-4 w-4 text-slate-500" />
            <input
              className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
              onChange={(event) => {
                setUrl(event.target.value);
              }}
              placeholder="https://www.realestate.com.au/property-..."
              type="url"
              value={url}
            />
          </div>

          <button
            className="focus-ring inline-flex items-center justify-center gap-2 rounded-[1.3rem] bg-sky-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-70"
            disabled={isFetching || url.trim().length === 0}
            type="submit"
          >
            {isFetching ? (
              <LoaderCircle className="h-4 w-4 animate-spin" />
            ) : null}
            {isFetching ? "Fetching" : "Fetch draft"}
          </button>
        </div>

        {errorMessage ? (
          <div className="rounded-[1.2rem] border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
            {errorMessage}
          </div>
        ) : null}

        {successMessage ? (
          <div className="rounded-[1.2rem] border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
            {successMessage}
          </div>
        ) : null}
      </form>

      {draft ? (
        <div className="space-y-5">
          <section className="surface-card rounded-[1.75rem] p-5 sm:p-6">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center gap-3">
                  <span
                    className={cn(
                      "rounded-full border px-3 py-1.5 text-[11px] font-semibold tracking-[0.2em] uppercase",
                      PARSE_STATUS_STYLES[draft.parseStatus].className,
                    )}
                  >
                    {PARSE_STATUS_STYLES[draft.parseStatus].label}
                  </span>
                  <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-slate-300 uppercase">
                    {draft.sourceSite}
                  </span>
                  {metadata ? (
                    <span className="rounded-full border border-sky-300/20 bg-sky-300/10 px-3 py-1.5 text-[11px] font-semibold tracking-[0.18em] text-sky-100 uppercase">
                      {INGESTION_PROVIDER_LABELS[metadata.providerUsed]}
                    </span>
                  ) : null}
                </div>
                <div>
                  <h3 className="font-display text-xl font-semibold tracking-tight text-white sm:text-2xl">
                    {draft.addressLine || draft.title || "Manual draft ready"}
                  </h3>
                  <p className="mt-2 text-sm leading-6 text-slate-300">
                    Review the warnings, adjust anything the parser missed, then
                    publish the listing into the correct week.
                  </p>
                  {metadata && metadata.attemptedProviders.length > 0 ? (
                    <p className="mt-2 text-xs leading-5 text-slate-400">
                      Tried{" "}
                      {metadata.attemptedProviders
                        .map(
                          (attempt) =>
                            INGESTION_PROVIDER_LABELS[attempt.provider],
                        )
                        .join(", ")}
                      .
                    </p>
                  ) : null}
                </div>
              </div>

              {draft.warnings.length === 0 ? (
                <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/20 bg-emerald-400/10 px-3 py-2 text-sm text-emerald-100">
                  <CheckCircle2 className="h-4 w-4" />
                  Ready for review
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/20 bg-amber-300/10 px-3 py-2 text-sm text-amber-100">
                  <AlertTriangle className="h-4 w-4" />
                  {draft.warnings.length} review note
                  {draft.warnings.length === 1 ? "" : "s"}
                </div>
              )}
            </div>

            {draft.warnings.length > 0 ? (
              <div className="mt-4 space-y-2">
                {draft.warnings.map((warning) => (
                  <p
                    className="rounded-[1.1rem] border border-white/10 bg-black/12 px-4 py-3 text-sm text-slate-300"
                    key={warning}
                  >
                    {warning}
                  </p>
                ))}
              </div>
            ) : null}
          </section>

          <PropertyDraftForm
            defaultWeekId={defaultWeekId}
            initialDraft={draft}
            key={draftVersion}
            mode="publish"
            onSubmitted={(result) => {
              setSuccessMessage(result.message);
              setDraft(null);
              setMetadata(null);
              setUrl("");
            }}
            submitEndpoint="/api/admin/properties/publish"
            submitLabel="Publish property"
            weeks={weeks}
          />
        </div>
      ) : null}
    </section>
  );
}
