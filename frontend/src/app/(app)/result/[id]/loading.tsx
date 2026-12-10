import { LoadingLabel, Skeleton } from "@/components/ui/feedback";

export default function Loading() {
  return (
    <div aria-busy="true">
      <LoadingLabel>Loading screening result</LoadingLabel>
      <Skeleton className="h-28 rounded-xl" />
      <div className="mt-5 grid gap-5 lg:grid-cols-12">
        <Skeleton className="aspect-[3/2] rounded-card lg:col-span-7" />
        <div className="space-y-5 lg:col-span-5"><Skeleton className="h-52 rounded-card" /><Skeleton className="h-72 rounded-card" /></div>
      </div>
    </div>
  );
}
