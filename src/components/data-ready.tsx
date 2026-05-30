"use client";

import { useStore } from "@/lib/store";
import { Skeleton } from "@/components/ui/skeleton";

function DefaultSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-10 w-32" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      </div>
      <Skeleton className="h-72 w-full rounded-xl" />
    </div>
  );
}

/**
 * Renders a skeleton until the client-side store has hydrated from
 * localStorage. This guarantees server and client render the same markup on
 * first paint (no hydration mismatch) before showing date-derived data.
 */
export function DataReady({
  children,
  fallback,
}: {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { ready } = useStore();
  if (!ready) return <>{fallback ?? <DefaultSkeleton />}</>;
  return <>{children}</>;
}
