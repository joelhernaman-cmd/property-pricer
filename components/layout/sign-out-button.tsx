"use client";

import { LoaderCircle, LogOut } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { signOut } from "firebase/auth";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

export function SignOutButton() {
  const router = useRouter();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNavigating, startTransition] = useTransition();

  async function handleSignOut() {
    setIsSubmitting(true);

    try {
      await Promise.allSettled([
        fetch("/api/auth/session", {
          method: "DELETE",
        }),
        signOut(getFirebaseClientAuth()),
      ]);

      startTransition(() => {
        router.replace("/login");
        router.refresh();
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPending = isSubmitting || isNavigating;

  return (
    <button
      className="focus-ring surface-card surface-card-interactive flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium text-slate-100 disabled:cursor-not-allowed disabled:opacity-70"
      disabled={isPending}
      onClick={() => {
        void handleSignOut();
      }}
      type="button"
    >
      {isPending ? (
        <LoaderCircle className="h-4 w-4 animate-spin" />
      ) : (
        <LogOut className="h-4 w-4" />
      )}
      Sign out
    </button>
  );
}
