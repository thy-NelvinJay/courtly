import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
import { ActivityList } from "../activity-list";

export default function FeedPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading Activity…</p>}>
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
