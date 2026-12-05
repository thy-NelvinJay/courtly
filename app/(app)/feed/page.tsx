import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";

export default function FeedPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Feed</h1>
      <Suspense>
        <Placeholder />
      </Suspense>
    </>
  );
}

async function Placeholder() {
  await requireViewer();
  return <p className="text-muted-foreground">The Activity feed is coming soon.</p>;
}
