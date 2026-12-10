import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
import { ActivityList } from "../activity-list";

export default function FeedPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Suspense fallback={<FeedSkeleton />}>
        <Feed />
      </Suspense>
    </>
  );
}

async function Feed() {
  const viewer = await requireViewer();
  const first = await courtly((c) => c.feedPage(viewer));
  return <ActivityList first={first} />;
}

/** Shaped like Activity rows (avatar, two lines, Court photo), so the Feed lands without a jump. */
function FeedSkeleton() {
  return (
    <ul aria-label="Loading Activity" className="divide-y">
      {[0, 1, 2, 3, 4].map((i) => (
        <li key={i} className="flex items-start gap-3 py-3">
          <div className="size-9 shrink-0 animate-pulse rounded-full bg-muted" />
          <div className="flex-1 space-y-2 pt-0.5">
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/4 animate-pulse rounded bg-muted" />
          </div>
          <div className="size-12 shrink-0 animate-pulse rounded-md bg-muted" />
        </li>
      ))}
    </ul>
  );
}
