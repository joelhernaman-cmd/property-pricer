"use client";

import { signInWithEmailAndPassword, signOut } from "firebase/auth";
import { LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { useRouter } from "next/navigation";
import { type FormEvent, useState, useTransition } from "react";
import { getFirebaseClientAuth } from "@/lib/firebase/client";

type LoginFormProps = {
  redirectTo: string;
};

type SessionResponse = {
  error?: string;
  redirectTo?: string;
};

const AUTH_ERROR_MESSAGES: Record<string, string> = {
  "auth/invalid-email": "Enter a valid email address.",
  "auth/invalid-credential": "The email or password is incorrect.",
  "auth/user-disabled": "This account has been disabled.",
  "auth/user-not-found": "The email or password is incorrect.",
  "auth/wrong-password": "The email or password is incorrect.",
};

function getErrorMessage(error: unknown) {
  if (typeof error === "object" && error && "code" in error) {
    const code = error.code;

    if (typeof code === "string" && AUTH_ERROR_MESSAGES[code]) {
      return AUTH_ERROR_MESSAGES[code];
    }
  }

  if (error instanceof Error && error.message.length > 0) {
    return error.message;
  }

  return "Unable to sign in right now.";
}

function getFormValue(formData: FormData, key: string) {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

export function LoginForm({ redirectTo }: LoginFormProps) {
  const router = useRouter();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isNavigating, startTransition] = useTransition();

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const formData = new FormData(event.currentTarget);
    const email = getFormValue(formData, "email").trim();
    const password = getFormValue(formData, "password");

    try {
      const auth = getFirebaseClientAuth();
      const credential = await signInWithEmailAndPassword(
        auth,
        email,
        password,
      );
      const idToken = await credential.user.getIdToken();
      const response = await fetch("/api/auth/session", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          idToken,
          redirectTo,
        }),
      });
      const data = (await response.json()) as SessionResponse;

      if (!response.ok) {
        await signOut(auth).catch(() => undefined);
        throw new Error(data.error || "Unable to create a secure session.");
      }

      startTransition(() => {
        router.replace(data.redirectTo || redirectTo);
        router.refresh();
      });
    } catch (error) {
      setErrorMessage(getErrorMessage(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  const isPending = isSubmitting || isNavigating;

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        void handleSubmit(event);
      }}
    >
      <div className="space-y-2">
        <label
          className="text-xs font-medium tracking-[0.2em] text-slate-400 uppercase"
          htmlFor="email"
        >
          Email
        </label>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <Mail className="h-4 w-4 text-slate-500" />
          <input
            autoComplete="username"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            id="email"
            name="email"
            placeholder="name@example.com"
            required
            type="email"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label
          className="text-xs font-medium tracking-[0.2em] text-slate-400 uppercase"
          htmlFor="password"
        >
          Password
        </label>
        <div className="flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-3">
          <LockKeyhole className="h-4 w-4 text-slate-500" />
          <input
            autoComplete="current-password"
            className="w-full bg-transparent text-sm text-white outline-none placeholder:text-slate-500"
            id="password"
            name="password"
            placeholder="Your password"
            required
            type="password"
          />
        </div>
      </div>

      {errorMessage ? (
        <div className="rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm text-rose-100">
          {errorMessage}
        </div>
      ) : null}

      <button
        className="flex w-full items-center justify-center gap-2 rounded-2xl bg-sky-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200 disabled:cursor-not-allowed disabled:opacity-70"
        disabled={isPending}
        type="submit"
      >
        {isPending ? <LoaderCircle className="h-4 w-4 animate-spin" /> : null}
        {isPending ? "Signing in" : "Sign in"}
      </button>

      <p className="text-center text-xs leading-5 text-slate-400">
        Access is limited to invited players and admins. Approved accounts are
        provisioned automatically on first sign-in.
      </p>
    </form>
  );
}
