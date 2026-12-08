import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";
import { signOut } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { PlayerProfile } from "../player-profile";

export default function ProfilePage() {
  return (
    <>
      <Suspense fallback={<p className="text-muted-foreground">Loading profile…</p>}>
        <OwnProfile />
      </Suspense>
      <form action={signOut} className="mt-8">
        <SubmitButton variant="outline" pendingLabel="Signing out…">
          Sign out
        </SubmitButton>
      </form>
    </>
  );
}

async function OwnProfile() {
  const viewer = await requireViewer();
  return <PlayerProfile viewer={viewer} playerId={viewer.id} />;
}
