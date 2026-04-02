"use client";

import { CheckCircle2, LoaderCircle, LockKeyhole, Save } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useMemo, useState } from "react";
import {
  MAX_GUESS_NOTE_LENGTH,
  sanitizeGuessNumberInput,
  validateGuessSubmissionInput,
  type GuessValidationErrors,
} from "@/features/guesses/guess-validation";
import { cn } from "@/lib/utils";
import { formatAudCurrency } from "@/lib/utils/numbers";

type GuessFormSavedGuess = {
  bestGuess: number;
  lowGuess: number;
  highGuess: number;
  note: string;
  updatedAtLabel: string;
};

type GuessFormProps = {
  propertyId: string;
  isEditable: boolean;
  lockLabel: string;
  windowTitle: string;
  windowDescription: string;
  initialGuess: GuessFormSavedGuess | null;
};

type GuessFormResponse =
  | {
      guess: GuessFormSavedGuess;
      message: string;
    }
  | {
      error?: string;
      errors?: GuessValidationErrors;
    };

type GuessFormValues = {
  bestGuess: string;
  lowGuess: string;
  highGuess: string;
  note: string;
};

type GuessInputProps = {
  id: keyof Omit<GuessFormValues, "note">;
  label: string;
  placeholder: string;
  value: string;
  disabled: boolean;
  error: string | undefined;
  onChange: (value: string) => void;
};

function isGuessFormSuccessResponse(data: GuessFormResponse): data is {
  guess: GuessFormSavedGuess;
  message: string;
} {
  return "guess" in data;
}

function getInitialValues(
  initialGuess: GuessFormSavedGuess | null,
): GuessFormValues {
  return {
    bestGuess: initialGuess ? String(initialGuess.bestGuess) : "",
    lowGuess: initialGuess ? String(initialGuess.lowGuess) : "",
    highGuess: initialGuess ? String(initialGuess.highGuess) : "",
    note: initialGuess?.note ?? "",
  };
}

function GuessInput({
  id,
  label,
  placeholder,
  value,
  disabled,
  error,
  onChange,
}: GuessInputProps) {
  return (
    <label className="space-y-2" htmlFor={id}>
      <span className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
        {label}
      </span>
      <div
        className={cn(
          "focus-ring flex items-center gap-3 rounded-[1.35rem] border bg-white/5 px-4 py-3 transition",
          error ? "border-rose-400/35" : "border-white/10",
          disabled ? "opacity-70" : "",
        )}
      >
        <span className="font-display text-lg font-semibold text-slate-300">
          $
        </span>
        <input
          autoComplete="off"
          className="w-full bg-transparent text-base text-white outline-none placeholder:text-slate-500"
          disabled={disabled}
          id={id}
          inputMode="numeric"
          name={id}
          onChange={(event) => {
            onChange(sanitizeGuessNumberInput(event.target.value));
          }}
          placeholder={placeholder}
          type="text"
          value={value}
        />
      </div>
      {error ? <p className="text-xs text-rose-200">{error}</p> : null}
    </label>
  );
}

export function GuessForm({
  propertyId,
  isEditable,
  lockLabel,
  windowTitle,
  windowDescription,
  initialGuess,
}: GuessFormProps) {
  const router = useRouter();
  const [values, setValues] = useState<GuessFormValues>(() =>
    getInitialValues(initialGuess),
  );
  const [savedGuess, setSavedGuess] = useState<GuessFormSavedGuess | null>(
    initialGuess,
  );
  const [errors, setErrors] = useState<GuessValidationErrors>({});
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const noteCharactersLeft = useMemo(
    () => MAX_GUESS_NOTE_LENGTH - values.note.length,
    [values.note.length],
  );

  function updateValue(field: keyof GuessFormValues, nextValue: string) {
    setValues((currentValues) => ({
      ...currentValues,
      [field]: nextValue,
    }));
    setErrors((currentErrors) => {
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
    setErrorMessage(null);
    setSuccessMessage(null);

    const validation = validateGuessSubmissionInput(values);

    if (!validation.success) {
      setErrors(validation.errors);
      return;
    }

    setErrors({});
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/guesses", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId,
          bestGuess: values.bestGuess,
          lowGuess: values.lowGuess,
          highGuess: values.highGuess,
          note: values.note,
        }),
      });
      const data = (await response.json()) as GuessFormResponse;

      if (!response.ok) {
        if (isGuessFormSuccessResponse(data)) {
          setErrors({});
          setErrorMessage("Unable to save your guess right now.");
          return;
        }

        setErrors(data.errors ?? {});
        setErrorMessage(data.error ?? "Unable to save your guess right now.");
        return;
      }

      if (!isGuessFormSuccessResponse(data)) {
        setErrors({});
        setErrorMessage("Unable to save your guess right now.");
        return;
      }

      setSavedGuess(data.guess);
      setValues(getInitialValues(data.guess));
      setSuccessMessage(data.message);
      router.refresh();
    } catch {
      setErrorMessage("Unable to save your guess right now.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="surface-card-strong rounded-[1.75rem] p-5 sm:p-6">
      <div className="space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <p className="text-xs font-semibold tracking-[0.28em] text-sky-300/80 uppercase">
              Your range
            </p>
            <div>
              <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
                {windowTitle}
              </h2>
              <p className="mt-2 text-sm leading-6 text-slate-300">
                {windowDescription}
              </p>
            </div>
          </div>
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm font-medium",
              isEditable
                ? "border-sky-300/20 bg-sky-300/10 text-sky-100"
                : "border-white/10 bg-white/5 text-slate-200",
            )}
          >
            {isEditable ? (
              <Save className="h-4 w-4" />
            ) : (
              <LockKeyhole className="h-4 w-4" />
            )}
            {isEditable ? "Editable now" : "Read-only"}
          </div>
        </div>

        {savedGuess ? (
          <div className="grid grid-cols-3 gap-3">
            {[
              { label: "Low", value: savedGuess.lowGuess },
              { label: "Best", value: savedGuess.bestGuess },
              { label: "High", value: savedGuess.highGuess },
            ].map((item) => (
              <div
                className="rounded-[1.2rem] border border-white/10 bg-black/12 px-3 py-3"
                key={item.label}
              >
                <p className="text-[10px] font-semibold tracking-[0.2em] text-slate-400 uppercase">
                  {item.label}
                </p>
                <p className="font-display mt-2 text-lg font-semibold text-white">
                  {formatAudCurrency(item.value)}
                </p>
              </div>
            ))}
          </div>
        ) : null}

        <form
          className="space-y-4"
          onSubmit={(event) => {
            void handleSubmit(event);
          }}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <GuessInput
              disabled={!isEditable || isSubmitting}
              error={errors.lowGuess}
              id="lowGuess"
              label="Low guess"
              onChange={(value) => {
                updateValue("lowGuess", value);
              }}
              placeholder="900000"
              value={values.lowGuess}
            />
            <GuessInput
              disabled={!isEditable || isSubmitting}
              error={errors.bestGuess}
              id="bestGuess"
              label="Best guess"
              onChange={(value) => {
                updateValue("bestGuess", value);
              }}
              placeholder="985000"
              value={values.bestGuess}
            />
            <GuessInput
              disabled={!isEditable || isSubmitting}
              error={errors.highGuess}
              id="highGuess"
              label="High guess"
              onChange={(value) => {
                updateValue("highGuess", value);
              }}
              placeholder="1050000"
              value={values.highGuess}
            />
          </div>

          <label className="space-y-2" htmlFor="note">
            <div className="flex items-center justify-between gap-3">
              <span className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
                Short note
              </span>
              <span className="text-xs text-slate-500">
                {noteCharactersLeft} left
              </span>
            </div>
            <textarea
              className={cn(
                "focus-ring min-h-28 w-full rounded-[1.35rem] border bg-white/5 px-4 py-3 text-sm text-white outline-none placeholder:text-slate-500",
                errors.note ? "border-rose-400/35" : "border-white/10",
                !isEditable || isSubmitting ? "opacity-70" : "",
              )}
              disabled={!isEditable || isSubmitting}
              id="note"
              maxLength={MAX_GUESS_NOTE_LENGTH}
              name="note"
              onChange={(event) => {
                updateValue(
                  "note",
                  event.target.value.slice(0, MAX_GUESS_NOTE_LENGTH),
                );
              }}
              placeholder="Optional note about demand, layout, or what could move the number."
              value={values.note}
            />
            {errors.note ? (
              <p className="text-xs text-rose-200">{errors.note}</p>
            ) : null}
          </label>

          {errorMessage ? (
            <div className="rounded-[1.2rem] border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
              {errorMessage}
            </div>
          ) : null}

          {successMessage ? (
            <div className="flex items-center gap-2 rounded-[1.2rem] border border-emerald-400/25 bg-emerald-400/10 px-4 py-3 text-sm text-emerald-100">
              <CheckCircle2 className="h-4 w-4" />
              {successMessage}
            </div>
          ) : null}

          <div className="flex flex-col gap-3 border-t border-white/10 pt-4">
            <div className="flex flex-wrap items-center justify-between gap-3 text-sm text-slate-400">
              <p>
                {isEditable
                  ? `Editable until ${lockLabel}.`
                  : `Locked after ${lockLabel}.`}
              </p>
              {savedGuess ? (
                <p>Last saved {savedGuess.updatedAtLabel}</p>
              ) : null}
            </div>

            <button
              className="focus-ring inline-flex w-full items-center justify-center gap-2 rounded-[1.3rem] bg-sky-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={!isEditable || isSubmitting}
              type="submit"
            >
              {isSubmitting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSubmitting
                ? "Saving"
                : savedGuess
                  ? "Update guess"
                  : "Save guess"}
            </button>
          </div>
        </form>
      </div>
    </section>
  );
}
