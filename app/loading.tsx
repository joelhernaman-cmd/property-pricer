import { LoadingSkeleton } from "@/components/shared/loading-skeleton";

export default function AppLoading() {
  return (
    <main className="space-y-4 sm:space-y-5">
      <LoadingSkeleton />
      <LoadingSkeleton lines={4} />
      <LoadingSkeleton lines={5} />
    </main>
  );
}
