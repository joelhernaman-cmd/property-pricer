"use client";

import {
  AlertTriangle,
  LoaderCircle,
  PencilLine,
  Save,
  Slash,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { cn } from "@/lib/utils";

type StatusActionMenuProps = {
  propertyId: string;
  currentStatus: "open" | "locked" | "sold" | "withdrawn" | "unresolved";
  soldPrice: number | null;
};

type StatusResponse =
  | {
      ok: true;
      message: string;
    }
  | {
      error?: string;
      fieldErrors?: Partial<
        Record<"soldPrice" | "status" | "propertyId", string>
      >;
    };

function isStatusSuccessResponse(
  data: StatusResponse,
): data is Extract<StatusResponse, { ok: true }> {
  return "ok" in data && data.ok === true;
}

export function StatusActionMenu({
  propertyId,
  currentStatus,
  soldPrice,
}: StatusActionMenuProps) {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [soldPriceValue, setSoldPriceValue] = useState(
    soldPrice === null ? "" : String(soldPrice),
  );
  const [isSoldFormOpen, setIsSoldFormOpen] = useState(
    currentStatus === "sold",
  );
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  async function submitStatusUpdate(
    nextStatus: "sold" | "withdrawn" | "unresolved",
  ) {
    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const response = await fetch("/api/admin/properties/status", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          propertyId,
          status: nextStatus,
          soldPrice:
            nextStatus === "sold"
              ? Number(soldPriceValue.replace(/[^\d]/g, "")) || null
              : null,
        }),
      });
      const data = (await response.json()) as StatusResponse;

      if (!response.ok) {
        if (isStatusSuccessResponse(data)) {
          setErrorMessage("Unable to update this property status right now.");
          return;
        }

        setErrorMessage(
          data.error ?? "Unable to update this property status right now.",
        );
        return;
      }

      if (!isStatusSuccessResponse(data)) {
        setErrorMessage("Unable to update this property status right now.");
        return;
      }

      router.refresh();
    } catch {
      setErrorMessage("Unable to update this property status right now.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        <Link
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white transition hover:border-sky-300/25 hover:bg-sky-300/10"
          href={`/admin/properties/${propertyId}`}
        >
          <PencilLine className="h-4 w-4" />
          Edit
        </Link>

        <button
          className={cn(
            "focus-ring inline-flex items-center gap-2 rounded-full border px-3 py-2 text-sm transition",
            isSoldFormOpen
              ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-100"
              : "border-white/10 bg-white/5 text-white hover:border-emerald-400/25 hover:bg-emerald-400/10",
          )}
          onClick={() => {
            setIsSoldFormOpen((currentValue) => !currentValue);
            setErrorMessage(null);
          }}
          type="button"
        >
          <TrendingUp className="h-4 w-4" />
          Mark sold
        </button>

        <button
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white transition hover:border-rose-400/25 hover:bg-rose-400/10 hover:text-rose-100"
          disabled={isSubmitting || currentStatus === "withdrawn"}
          onClick={() => {
            void submitStatusUpdate("withdrawn");
          }}
          type="button"
        >
          <Slash className="h-4 w-4" />
          Withdrawn
        </button>

        <button
          className="focus-ring inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/5 px-3 py-2 text-sm text-white transition hover:border-white/20 hover:bg-white/10"
          disabled={isSubmitting || currentStatus === "unresolved"}
          onClick={() => {
            void submitStatusUpdate("unresolved");
          }}
          type="button"
        >
          <AlertTriangle className="h-4 w-4" />
          Unresolved
        </button>
      </div>

      {isSoldFormOpen ? (
        <div className="rounded-[1.2rem] border border-white/10 bg-black/12 p-3">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
            <label className="flex-1 space-y-2">
              <span className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
                Sold price
              </span>
              <div className="focus-ring flex items-center gap-3 rounded-[1.15rem] border border-white/10 bg-white/5 px-4 py-3">
                <span className="font-display text-lg text-slate-300">$</span>
                <input
                  className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
                  inputMode="numeric"
                  onChange={(event) => {
                    setSoldPriceValue(event.target.value.replace(/[^\d]/g, ""));
                    setErrorMessage(null);
                  }}
                  placeholder="1250000"
                  type="text"
                  value={soldPriceValue}
                />
              </div>
            </label>

            <button
              className="focus-ring inline-flex items-center justify-center gap-2 rounded-[1.15rem] bg-emerald-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-emerald-300 disabled:cursor-not-allowed disabled:opacity-70"
              disabled={isSubmitting}
              onClick={() => {
                void submitStatusUpdate("sold");
              }}
              type="button"
            >
              {isSubmitting ? (
                <LoaderCircle className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              Save sold result
            </button>
          </div>
        </div>
      ) : null}

      {errorMessage ? (
        <div className="rounded-[1.15rem] border border-rose-400/30 bg-rose-400/10 px-3 py-2 text-sm text-rose-100">
          {errorMessage}
        </div>
      ) : null}
    </div>
  );
}
