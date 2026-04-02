"use client";

import {
  ImageIcon,
  LoaderCircle,
  Save,
  Sparkles,
  UploadCloud,
} from "lucide-react";
import {
  type FormEvent,
  type InputHTMLAttributes,
  type ReactNode,
  useMemo,
  useState,
} from "react";
import type { AdminPropertyDraft } from "@/features/properties/property-parser";
import { detectSourceSite } from "@/features/properties/property-parser";
import { parsePropertyTagsInput } from "@/features/properties/property-tags";
import { cn } from "@/lib/utils";

type AdminWeekOption = {
  id: string;
  label: string;
  isActive: boolean;
};

type PropertyDraftFormProps = {
  defaultWeekId: string;
  initialDraft: AdminPropertyDraft;
  weeks: AdminWeekOption[];
  submitEndpoint: string;
  extraPayload?: Record<string, unknown>;
  submitLabel: string;
  mode: "publish" | "edit";
  onSubmitted: (result: {
    propertyId: string;
    title: string;
    message: string;
  }) => void;
};

type PropertyDraftFormState = {
  weekId: string;
  sourceSite: AdminPropertyDraft["sourceSite"];
  sourceUrl: string;
  title: string;
  addressLine: string;
  suburb: string;
  state: string;
  postcode: string;
  beds: string;
  baths: string;
  cars: string;
  landSize: string;
  propertyType: string;
  lat: string;
  lng: string;
  heroImageUrl: string;
  galleryImageUrls: string;
  tags: string;
  listingText: string;
  status: AdminPropertyDraft["status"];
};

type FieldErrors = Partial<
  Record<keyof PropertyDraftFormState | "form", string>
>;

type DraftFormErrorResponse = {
  error?: string;
  fieldErrors?: FieldErrors;
};

type DraftFormSuccessResponse = {
  ok: true;
  propertyId: string;
  title: string;
  message: string;
};

type DraftFormResponse = DraftFormSuccessResponse | DraftFormErrorResponse;

function isDraftFormSuccessResponse(
  data: DraftFormResponse,
): data is DraftFormSuccessResponse {
  return "ok" in data && data.ok === true;
}

function toFormState(
  draft: AdminPropertyDraft,
  defaultWeekId: string,
): PropertyDraftFormState {
  return {
    weekId: draft.weekId || defaultWeekId,
    sourceSite: draft.sourceSite,
    sourceUrl: draft.sourceUrl,
    title: draft.title,
    addressLine: draft.addressLine,
    suburb: draft.suburb,
    state: draft.state,
    postcode: draft.postcode,
    beds: draft.beds === null ? "" : String(draft.beds),
    baths: draft.baths === null ? "" : String(draft.baths),
    cars: draft.cars === null ? "" : String(draft.cars),
    landSize: draft.landSize === null ? "" : String(draft.landSize),
    propertyType: draft.propertyType ?? "",
    lat: draft.lat === null ? "" : String(draft.lat),
    lng: draft.lng === null ? "" : String(draft.lng),
    heroImageUrl: draft.heroImageUrl ?? "",
    galleryImageUrls: draft.galleryImageUrls.join("\n"),
    tags: draft.tags.join(", "),
    listingText: draft.listingText ?? "",
    status: draft.status,
  };
}

function cleanListValue(value: string) {
  return value
    .split(/\n+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

type FieldProps = {
  label: string;
  error?: string | undefined;
  children: ReactNode;
};

function Field({ label, error, children }: FieldProps) {
  return (
    <label className="space-y-2">
      <span className="text-xs font-semibold tracking-[0.22em] text-slate-400 uppercase">
        {label}
      </span>
      {children}
      {error ? <p className="text-xs text-rose-200">{error}</p> : null}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  placeholder,
  error,
  inputMode,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  error?: string | undefined;
  inputMode?: InputHTMLAttributes<HTMLInputElement>["inputMode"];
}) {
  return (
    <input
      className={cn(
        "focus-ring w-full rounded-[1.25rem] border bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500",
        error ? "border-rose-400/35" : "border-white/10",
      )}
      inputMode={inputMode}
      onChange={(event) => {
        onChange(event.target.value);
      }}
      placeholder={placeholder}
      type="text"
      value={value}
    />
  );
}

export function PropertyDraftForm({
  defaultWeekId,
  initialDraft,
  weeks,
  submitEndpoint,
  extraPayload,
  submitLabel,
  mode,
  onSubmitted,
}: PropertyDraftFormProps) {
  const [values, setValues] = useState<PropertyDraftFormState>(() =>
    toFormState(initialDraft, defaultWeekId),
  );
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const parsedTagsPreview = useMemo(
    () => parsePropertyTagsInput(values.tags),
    [values.tags],
  );

  function updateValue<FieldName extends keyof PropertyDraftFormState>(
    field: FieldName,
    value: PropertyDraftFormState[FieldName],
  ) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: value,
    }));
    setFieldErrors((currentErrors) => {
      const nextErrors = { ...currentErrors };

      delete nextErrors[field];
      delete nextErrors.form;

      return nextErrors;
    });
    setErrorMessage(null);
    setSuccessMessage(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setErrorMessage(null);
    setSuccessMessage(null);
    setFieldErrors({});

    try {
      const response = await fetch(submitEndpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          ...extraPayload,
          ...values,
          galleryImageUrls: cleanListValue(values.galleryImageUrls),
          tags: parsePropertyTagsInput(values.tags),
          sourceSite:
            values.sourceSite === "realestate" ||
            values.sourceSite === "domain" ||
            values.sourceSite === "other"
              ? values.sourceSite
              : detectSourceSite(values.sourceUrl),
        }),
      });
      const data = (await response.json()) as DraftFormResponse;

      if (!response.ok) {
        if (isDraftFormSuccessResponse(data)) {
          setErrorMessage("Unable to save this property yet.");
          setFieldErrors({});
          return;
        }

        setErrorMessage(data.error ?? "Unable to save this property yet.");
        setFieldErrors(data.fieldErrors ?? {});
        return;
      }

      if (!isDraftFormSuccessResponse(data)) {
        setErrorMessage("Unable to save this property yet.");
        setFieldErrors({});
        return;
      }

      onSubmitted(data);
      setSuccessMessage(data.message);
    } catch {
      setErrorMessage("Unable to save this property yet.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form
      className="surface-card-strong space-y-6 rounded-[1.9rem] p-5 sm:p-6"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-semibold tracking-[0.28em] text-sky-300/80 uppercase">
            {mode === "publish" ? "Review and publish" : "Edit property"}
          </p>
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
              {mode === "publish"
                ? "Clean the draft, then publish fast"
                : "Keep the property details tidy"}
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-300">
              {mode === "publish"
                ? "Parsing is best effort only. Review the key details, assign the week, and publish once the draft looks right."
                : "Update the listing details, media, and week assignment without changing the rest of the admin flow."}
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-slate-200">
          {mode === "publish" ? (
            <UploadCloud className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {mode === "publish" ? "Publish-ready draft" : "Manual edit"}
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field error={fieldErrors.weekId} label="Week">
          <select
            className={cn(
              "focus-ring w-full rounded-[1.25rem] border bg-white/5 px-4 py-3 text-sm text-white outline-none",
              fieldErrors.weekId ? "border-rose-400/35" : "border-white/10",
            )}
            onChange={(event) => {
              updateValue("weekId", event.target.value);
            }}
            value={values.weekId}
          >
            <option value="">Select week</option>
            {weeks.map((week) => (
              <option key={week.id} value={week.id}>
                {week.label}
                {week.isActive ? " (Active)" : ""}
              </option>
            ))}
          </select>
        </Field>

        <Field label="Status">
          <select
            className="focus-ring w-full rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
            onChange={(event) => {
              updateValue(
                "status",
                event.target.value as PropertyDraftFormState["status"],
              );
            }}
            value={values.status}
          >
            <option value="open">Open</option>
            <option value="locked">Locked</option>
            <option value="sold">Sold</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="unresolved">Unresolved</option>
          </select>
        </Field>

        <Field label="Source site">
          <select
            className="focus-ring w-full rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none"
            onChange={(event) => {
              updateValue(
                "sourceSite",
                event.target.value as PropertyDraftFormState["sourceSite"],
              );
            }}
            value={values.sourceSite}
          >
            <option value="realestate">Realestate</option>
            <option value="domain">Domain</option>
            <option value="other">Other</option>
          </select>
        </Field>
      </div>

      <div className="grid gap-4">
        <Field error={fieldErrors.sourceUrl} label="Listing URL">
          <TextInput
            error={fieldErrors.sourceUrl}
            onChange={(value) => {
              updateValue("sourceUrl", value);
            }}
            placeholder="https://www.realestate.com.au/property-..."
            value={values.sourceUrl}
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <Field error={fieldErrors.title} label="Title">
          <TextInput
            error={fieldErrors.title}
            onChange={(value) => {
              updateValue("title", value);
            }}
            placeholder="Modern coastal apartment"
            value={values.title}
          />
        </Field>

        <Field error={fieldErrors.addressLine} label="Address line">
          <TextInput
            error={fieldErrors.addressLine}
            onChange={(value) => {
              updateValue("addressLine", value);
            }}
            placeholder="12 Smith Street"
            value={values.addressLine}
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Suburb">
          <TextInput
            onChange={(value) => {
              updateValue("suburb", value);
            }}
            placeholder="Perth"
            value={values.suburb}
          />
        </Field>
        <Field label="State">
          <TextInput
            onChange={(value) => {
              updateValue("state", value.toUpperCase());
            }}
            placeholder="WA"
            value={values.state}
          />
        </Field>
        <Field label="Postcode">
          <TextInput
            inputMode="numeric"
            onChange={(value) => {
              updateValue("postcode", value.replace(/[^\d]/g, ""));
            }}
            placeholder="6000"
            value={values.postcode}
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-4">
        <Field label="Beds">
          <TextInput
            inputMode="numeric"
            onChange={(value) => {
              updateValue("beds", value.replace(/[^\d.]/g, ""));
            }}
            placeholder="3"
            value={values.beds}
          />
        </Field>
        <Field label="Baths">
          <TextInput
            inputMode="numeric"
            onChange={(value) => {
              updateValue("baths", value.replace(/[^\d.]/g, ""));
            }}
            placeholder="2"
            value={values.baths}
          />
        </Field>
        <Field label="Cars">
          <TextInput
            inputMode="numeric"
            onChange={(value) => {
              updateValue("cars", value.replace(/[^\d.]/g, ""));
            }}
            placeholder="2"
            value={values.cars}
          />
        </Field>
        <Field label="Land size (sqm)">
          <TextInput
            inputMode="decimal"
            onChange={(value) => {
              updateValue("landSize", value.replace(/[^\d.]/g, ""));
            }}
            placeholder="430"
            value={values.landSize}
          />
        </Field>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <Field label="Property type">
          <TextInput
            onChange={(value) => {
              updateValue("propertyType", value);
            }}
            placeholder="House"
            value={values.propertyType}
          />
        </Field>
        <Field label="Latitude">
          <TextInput
            inputMode="decimal"
            onChange={(value) => {
              updateValue("lat", value.replace(/[^\d.-]/g, ""));
            }}
            placeholder="-31.9523"
            value={values.lat}
          />
        </Field>
        <Field label="Longitude">
          <TextInput
            inputMode="decimal"
            onChange={(value) => {
              updateValue("lng", value.replace(/[^\d.-]/g, ""));
            }}
            placeholder="115.8613"
            value={values.lng}
          />
        </Field>
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
        <div className="space-y-4">
          <Field label="Hero image URL">
            <TextInput
              onChange={(value) => {
                updateValue("heroImageUrl", value);
              }}
              placeholder="https://..."
              value={values.heroImageUrl}
            />
          </Field>

          <Field label="Gallery image URLs">
            <textarea
              className="focus-ring min-h-36 w-full rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
              onChange={(event) => {
                updateValue("galleryImageUrls", event.target.value);
              }}
              placeholder="One image URL per line"
              value={values.galleryImageUrls}
            />
          </Field>
        </div>

        <div className="surface-card rounded-[1.6rem] p-4">
          <p className="text-xs font-semibold tracking-[0.22em] text-slate-400 uppercase">
            Hero preview
          </p>
          <div className="mt-3 overflow-hidden rounded-[1.4rem] border border-white/10">
            {values.heroImageUrl.trim().length > 0 ? (
              <div
                className="h-56 bg-cover bg-center"
                style={{
                  backgroundImage: `linear-gradient(180deg, rgba(7, 16, 25, 0.1), rgba(7, 16, 25, 0.5)), url("${values.heroImageUrl}")`,
                }}
              />
            ) : (
              <div className="flex h-56 items-center justify-center bg-[radial-gradient(circle_at_top,rgba(98,214,255,0.18),transparent_42%),linear-gradient(135deg,#122031_0%,#08111b_100%)] text-slate-300">
                <div className="text-center">
                  <ImageIcon className="mx-auto h-7 w-7 text-sky-100" />
                  <p className="mt-3 text-sm">No hero image set yet</p>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <Field label="Quick tags">
          <textarea
            className="focus-ring min-h-28 w-full rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            onChange={(event) => {
              updateValue("tags", event.target.value);
            }}
            placeholder="Renovated, Corner block, Coastal"
            value={values.tags}
          />
          {parsedTagsPreview.length > 0 ? (
            <div className="flex flex-wrap gap-2 pt-1">
              {parsedTagsPreview.map((tag) => (
                <span
                  className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[11px] font-medium tracking-[0.16em] text-slate-300 uppercase"
                  key={tag}
                >
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </Field>

        <Field label="Listing text">
          <textarea
            className="focus-ring min-h-40 w-full rounded-[1.25rem] border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500"
            onChange={(event) => {
              updateValue("listingText", event.target.value);
            }}
            placeholder="Paste or review the key listing copy here"
            value={values.listingText}
          />
        </Field>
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

      <div className="flex flex-col gap-3 border-t border-white/10 pt-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm leading-6 text-slate-400">
          {mode === "publish"
            ? "One clean review pass, then publish straight into the selected week."
            : "Save changes quickly, then head back to the management list for the next update."}
        </p>

        <button
          className="focus-ring inline-flex items-center justify-center gap-2 rounded-[1.3rem] bg-sky-300 px-5 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-70"
          disabled={isSubmitting}
          type="submit"
        >
          {isSubmitting ? (
            <LoaderCircle className="h-4 w-4 animate-spin" />
          ) : mode === "publish" ? (
            <Sparkles className="h-4 w-4" />
          ) : (
            <Save className="h-4 w-4" />
          )}
          {isSubmitting ? "Saving" : submitLabel}
        </button>
      </div>
    </form>
  );
}
