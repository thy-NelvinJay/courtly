import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
import { signOut } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { cn } from "@/lib/utils";
import { ActivityList } from "../activity-list";
import { LocalTime } from "../local-time";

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
  const [achievements, activity] = await Promise.all([
    courtly((c) => c.playerAchievements(viewer, viewer.id)),
    courtly((c) => c.playerActivity(viewer, viewer.id)),
  ]);
  return (
    <>
      <p className="text-muted-foreground">Signed in as {viewer.name}. Profiles are coming soon.</p>
      <h2 className="mt-6 mb-1 font-semibold">Achievements</h2>
      <ul className="divide-y text-sm">
        {achievements.map((a) => (
          <li key={a.key} className={cn("py-2", !a.earnedAt && "text-muted-foreground")}>
            <p className="font-medium">{a.name}</p>
            <p className={cn(a.earnedAt && "text-muted-foreground")}>{a.description}</p>
            <p className="text-xs">
              {a.earnedAt ? (
                <span className="text-muted-foreground">
                  Earned <LocalTime at={a.earnedAt} />
                </span>
              ) : (
                a.progress
              )}
            </p>
          </li>
        ))}
      </ul>
      <h2 className="mt-6 mb-1 font-semibold">Recent Activity</h2>
      <ActivityList first={activity} playerId={viewer.id} />
    </>
  );
}
