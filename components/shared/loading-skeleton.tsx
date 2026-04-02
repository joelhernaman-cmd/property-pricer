import { cn } from "@/lib/utils";

type LoadingSkeletonProps = {
  className?: string;
  lines?: number;
  showHeader?: boolean;
};

export function LoadingSkeleton({
  className,
  lines = 3,
  showHeader = true,
}: LoadingSkeletonProps) {
  const rows = Array.from({ length: lines }, (_, index) => index);

  return (
    <div
      className={cn(
        "surface-card rounded-[1.75rem] p-5 sm:p-6",
        "skeleton-shimmer",
        className,
      )}
    >
      <div className="space-y-4">
        {showHeader ? (
          <div className="space-y-3">
            <div className="h-3 w-24 rounded-full bg-white/8" />
            <div className="h-8 w-2/3 rounded-full bg-white/10" />
          </div>
        ) : null}
        <div className="space-y-3">
          {rows.map((row) => (
            <div
              className={cn(
                "h-4 rounded-full bg-white/8",
                row === rows.length - 1 ? "w-3/5" : "w-full",
              )}
              key={row}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
