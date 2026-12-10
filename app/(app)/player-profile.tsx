import { EyeOff, MapPin, Pencil } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import type { AchievementProgress, Viewer } from "@/lib/core";
import { courtly } from "@/lib/courtly";
import { cn } from "@/lib/utils";
import { setHideCheckIns } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { AchievementTile } from "./achievement-tile";
import { ActivityList } from "./activity-list";
import { photosOf } from "./courts/photos";
import { PhotoUpload } from "./profile/photo-upload";
import { ProfileForm } from "./profile/profile-form";

/** Earned first, in catalogue order, then the rest closest to done first. */
const byEarnedThenClosest = (a: AchievementProgress, b: AchievementProgress) =>
  Number(!!b.earnedAt) - Number(!!a.earnedAt) || (a.earnedAt ? 0 : b.count / b.target - a.count / a.target);

/** A Player's profile, Achievements and recent Activity; the viewer's own comes with its edit form. */
export async function PlayerProfile({ viewer, playerId }: { viewer: Viewer; playerId: string }) {
  const own = playerId === viewer.id;
  const [profile, courts] = await Promise.all([
    courtly((c) => c.profile(viewer, playerId)),
    own ? courtly((c) => c.homeCourtChoices()) : [],
  ]);
  if (!profile) notFound();
  const { achievements, activity, ...about } = profile;
  const facts = [profile.position, profile.skill].filter((f) => f !== null);
  const earned = achievements.filter((a) => a.earnedAt).length;
  return (
    <>
      {/* The Home Court's photo as a banner, bleeding past the page's padding. */}
      <div className="relative -mx-4 -mt-4 h-32 overflow-hidden bg-linear-to-br from-orange-200 via-amber-100 to-background">
        {profile.homeCourt && <Image src={photosOf(profile.homeCourt.id)[0]} alt="" fill loading="eager" sizes="448px" className="object-cover" />}
        <div className="absolute inset-0 bg-linear-to-b from-transparent via-transparent to-background" />
      </div>
      <Avatar player={profile} className="relative -mt-10 size-20 text-2xl ring-4 ring-background" />
      <h1 className="mt-2 text-2xl font-semibold break-words">{profile.displayName}</h1>
      {(facts.length > 0 || (own && profile.hideCheckIns)) && (
        <div className="mt-1.5 flex flex-wrap gap-1.5">
          {facts.map((f) => (
            <span key={f} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium capitalize">
              {f}
            </span>
          ))}
          {own && profile.hideCheckIns && (
            <span className="inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-muted-foreground">
              <EyeOff className="size-3" aria-hidden />
              Check-ins hidden
            </span>
          )}
        </div>
      )}
      {profile.homeCourt && (
        <p className="mt-2 flex items-center gap-1 text-sm text-muted-foreground">
          <MapPin className="size-3.5 shrink-0" aria-hidden />
          Home Court{" "}
          <Link href={`/courts/${profile.homeCourt.id}`} className="font-medium text-foreground underline-offset-2 hover:underline">
            {profile.homeCourt.name}
          </Link>
        </p>
      )}
      {own && (
        <details className="mt-4">
          <summary className={cn(buttonVariants({ variant: "outline", size: "sm" }), "cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
            <Pencil aria-hidden />
            Edit profile
          </summary>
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
      <h2 className="mt-6 mb-2 font-semibold">
        Achievements <span className="text-sm font-normal text-muted-foreground tabular-nums">{earned} of {achievements.length}</span>
      </h2>
      <ul className="grid grid-cols-3 gap-x-2 gap-y-5 py-2">
        {achievements.toSorted(byEarnedThenClosest).map((a) => (
          <AchievementTile key={a.key} achievement={a} />
        ))}
      </ul>
      <h2 className="mt-6 mb-1 font-semibold">Recent Activity</h2>
      <ActivityList first={activity} playerId={playerId} preview={5} />
    </>
  );
}

/** Shaped like a profile (banner, avatar, name, Achievement tiles), so it lands without a jump. */
export function ProfileSkeleton() {
  return (
    <div aria-label="Loading profile">
      <div className="-mx-4 -mt-4 h-32 animate-pulse bg-muted" />
      <div className="relative -mt-10 size-20 rounded-full bg-muted ring-4 ring-background" />
      <div className="mt-3 h-7 w-1/2 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-4 w-1/3 animate-pulse rounded bg-muted" />
      <div className="mt-8 grid grid-cols-3 gap-x-2 gap-y-12 py-2">
        {[0, 1, 2, 3, 4, 5].map((i) => (
          <div key={i} className="mx-auto size-20 animate-pulse rounded-full bg-muted" />
        ))}
      </div>
    </div>
  );
}
