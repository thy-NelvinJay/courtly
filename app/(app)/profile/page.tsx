import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";
import { signOut } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";

export default function ProfilePage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Profile</h1>
      <Suspense>
        <Placeholder />
      </Suspense>
      <form action={signOut} className="mt-8">
        <SubmitButton variant="outline" pendingLabel="Signing out…">
          Sign out
        </SubmitButton>
      </form>
    </>
  );
}

async function Placeholder() {
  const viewer = await requireViewer();
  return <p className="text-muted-foreground">Signed in as {viewer.name}. Profiles are coming soon.</p>;
}
