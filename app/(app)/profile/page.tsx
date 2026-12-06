import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
import { signOut } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { ActivityList } from "../activity-list";

export default function ProfilePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Profile</h1>
      <Suspense>
        <ProfileDetail />
      </Suspense>
      <form action={signOut} className="mt-8">
        <SubmitButton variant="outline" pendingLabel="Signing out…">
          Sign out
        </SubmitButton>
      </form>
    </>
  );
}

async function ProfileDetail() {
  const viewer = await requireViewer();
  const activity = await courtly((c) => c.playerActivity(viewer, viewer.id));
  return (
    <>
      <p className="text-muted-foreground">Signed in as {viewer.name}. Profiles are coming soon.</p>
      <h2 className="mt-6 mb-1 font-semibold">Recent Activity</h2>
      <ActivityList first={activity} playerId={viewer.id} />
    </>
  );
}
