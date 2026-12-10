import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import type { Viewer } from "@/lib/core";
import { courtly } from "@/lib/courtly";
import { cn } from "@/lib/utils";
import { setHideCheckIns } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { ActivityList } from "./activity-list";
import { LocalTime } from "./local-time";
import { PhotoUpload } from "./profile/photo-upload";
import { ProfileForm } from "./profile/profile-form";

/** A Player's profile, Achievements and recent Activity; the viewer's own comes with its edit form. */
export async function PlayerProfile({ viewer, playerId }: { viewer: Viewer; playerId: string }) {
  const own = playerId === viewer.id;
  const [profile, courts] = await Promise.all([
    courtly((c) => c.profile(viewer, playerId)),
    own ? courtly((c) => c.homeCourtChoices()) : [],
  ]);
  if (!profile) notFound();
  const { achievements, activity, ...about } = profile;
  const facts = [profile.position, profile.skill].filter(Boolean).join(" · ");
  return (
    <>
      <div className="flex items-center gap-3">
        <Avatar player={profile} className="size-12 text-lg" />
        <div className="min-w-0">
          <h1 className="text-2xl font-semibold break-words">{profile.displayName}</h1>
          {facts && <p className="text-sm text-muted-foreground capitalize">{facts}</p>}
          {profile.homeCourt && (
            <p className="text-sm text-muted-foreground">
              Home Court{" "}
              <Link href={`/courts/${profile.homeCourt.id}`} className="font-medium underline-offset-2 hover:underline">
                {profile.homeCourt.name}
              </Link>
            </p>
          )}
        </div>
      </div>
      {own && (
        <details className="mt-4">
          <summary className="cursor-pointer text-sm font-medium">Edit profile</summary>
          <PhotoUpload hasPhoto={!!profile.photoUrl} />
          <ProfileForm profile={about} courts={courts} />
          <form action={setHideCheckIns.bind(null, !profile.hideCheckIns)} className="mt-6 space-y-2">
            <p className="text-sm text-muted-foreground">
              {profile.hideCheckIns
                ? "Your Check-ins are hidden. Other Players see you only as “hidden” on Court pages."
                : "Other Players see your Check-ins in the feed, on your profile and on Court pages."}
            </p>
            <SubmitButton variant="outline" pendingLabel="Saving…">
              {profile.hideCheckIns ? "Show my Check-ins" : "Hide my Check-ins"}
            </SubmitButton>
          </form>
        </details>
      )}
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
      <ActivityList first={activity} playerId={playerId} preview={5} />
    </>
  );
}
