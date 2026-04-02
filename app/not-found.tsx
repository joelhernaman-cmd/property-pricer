import Link from "next/link";
import { EmptyState } from "@/components/shared/empty-state";

export default function NotFoundPage() {
  return (
    <main className="flex min-h-[70vh] items-center justify-center">
      <EmptyState
        action={
          <Link
            className="focus-ring inline-flex items-center justify-center rounded-full border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-white transition hover:border-sky-300/25 hover:bg-sky-300/10"
            href="/"
          >
            Back to home
          </Link>
        }
        description="The page or property you were looking for is not available right now."
        eyebrow="Not found"
        title="Nothing to show here"
      />
    </main>
  );
}
