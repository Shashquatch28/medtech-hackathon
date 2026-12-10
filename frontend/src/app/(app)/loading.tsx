import { LoadingLabel, Skeleton } from "@/components/ui/feedback";

/** Shown while a route segment loads during navigation: page header + content skeleton. */
export default function Loading() {
  return (
    <div aria-busy="true">
      <LoadingLabel />
      <Skeleton className="h-3 w-24" />
      <Skeleton className="mt-2 h-7 w-64" />
      <Skeleton className="mt-2 h-4 w-[26rem] max-w-full" />
      <div className="mt-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-[104px] rounded-card" />)}
      </div>
      <Skeleton className="mt-6 h-96 rounded-card" />
    </div>
  );
}
