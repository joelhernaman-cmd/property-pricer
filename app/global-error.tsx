"use client";

import { useEffect } from "react";

type GlobalErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function GlobalErrorPage({
  error,
  reset,
}: GlobalErrorPageProps) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-950 text-white">
        <main className="mx-auto flex min-h-screen w-full max-w-2xl items-center justify-center px-5 py-12">
          <section className="surface-card-strong w-full rounded-[2rem] p-6 sm:p-8">
            <p className="text-xs font-semibold tracking-[0.3em] text-sky-300/80 uppercase">
              Something went wrong
            </p>
            <h1 className="font-display mt-4 text-3xl font-semibold tracking-tight text-white">
              The app hit an unexpected error
            </h1>
            <p className="mt-3 text-sm leading-6 text-slate-300">
              Try again first. If the problem keeps happening, reload the page
              and check your Firebase configuration or recent data changes.
            </p>
            <button
              className="focus-ring mt-6 inline-flex items-center justify-center rounded-full bg-sky-300 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-sky-200"
              onClick={reset}
              type="button"
            >
              Try again
            </button>
          </section>
        </main>
      </body>
    </html>
  );
}
