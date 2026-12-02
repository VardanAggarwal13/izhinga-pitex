import { Shell, Skeleton, SkeletonCards } from "@/components/customer/ui";

/** Shown while a campaign page loads: same frame as the real pages, with placeholders in the brand colours. */
export default function PublicLoading() {
  return (
    <Shell>
      <div className="mx-auto mt-4 w-full max-w-[min(100%,26rem)] space-y-5 lg:max-w-[32rem]" role="status" aria-busy="true">
        <span className="sr-only">Loading…</span>
        <Skeleton className="mx-auto h-8 w-3/4 !rounded-full" />
        <Skeleton className="mx-auto h-4 w-1/2 !rounded-full" />
        <SkeletonCards rows={2} />
        <Skeleton className="h-14 w-full !rounded-full" />
      </div>
    </Shell>
  );
}
