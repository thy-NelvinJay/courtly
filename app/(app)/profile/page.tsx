import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";
import { signOut } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { PlayerProfile, ProfileSkeleton } from "../player-profile";

export default function ProfilePage() {
  return (
    <Suspense fallback={<ProfileSkeleton />}>
      <OwnProfile />
    </Suspense>
  );
}

// Sign out streams in with the profile: under the shorter skeleton it showed early, then jumped down.
async function OwnProfile() {
  const viewer = await requireViewer();
  return (
    <>
      <PlayerProfile viewer={viewer} playerId={viewer.id} />
      <form action={signOut} className="mt-8">
        <SubmitButton variant="outline" pendingLabel="Signing out…">
          Sign out
        </SubmitButton>
      </form>
    </>
  );
}
