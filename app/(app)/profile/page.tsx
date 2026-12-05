import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";

export default function ProfilePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Profile</h1>
      <Suspense>
        <Placeholder />
      </Suspense>
    </>
  );
}

async function Placeholder() {
  const viewer = await requireViewer();
  return <p className="text-muted-foreground">Signed in as {viewer.name}. Profiles are coming soon.</p>;
}
