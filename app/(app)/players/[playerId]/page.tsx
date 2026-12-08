import { redirect } from "next/navigation";
import { Suspense } from "react";
import { requireViewer } from "@/lib/courtly";
import { PlayerProfile } from "../../player-profile";

/** Another Player's profile, read-only; the viewer's own is the Profile tab. */
export default function PlayerPage({ params }: { params: Promise<{ playerId: string }> }) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Loading profile…</p>}>
      {params.then(({ playerId }) => (
        <OtherPlayer playerId={playerId} />
      ))}
    </Suspense>
  );
}

async function OtherPlayer({ playerId }: { playerId: string }) {
  const viewer = await requireViewer();
  if (playerId === viewer.id) redirect("/profile");
  return <PlayerProfile viewer={viewer} playerId={playerId} />;
}
