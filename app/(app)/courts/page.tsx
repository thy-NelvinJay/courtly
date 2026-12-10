import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { courtly, requireViewer } from "@/lib/courtly";
import { CHECK_IN_METRES, type Player } from "@/lib/core";
import { cn } from "@/lib/utils";
import { CheckIn } from "./check-in";
import { CourtMap } from "./court-map";
import { courtFacts } from "./court-facts";
import { GameActions } from "./game-actions";
import { formatCourtTime } from "./game-time";
import { DeviceLocation } from "./device-location";
import { fromLocationCookie, LOCATION_COOKIE } from "./location-cookie";

export default function CourtsPage({ searchParams }: PageProps<"/courts">) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Courts</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading Courts…</p>}>
        <CourtList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** List (the default) or Map. */
function ViewToggle({ map }: { map: boolean }) {
  const tab = (active: boolean) =>
    cn("flex-1 rounded-md py-1 text-center text-sm font-medium", active ? "bg-background shadow-sm" : "text-muted-foreground");
  return (
    <nav aria-label="Courts view" className="mb-3 flex rounded-lg bg-muted p-1">
      <Link href="/courts" replace className={tab(!map)} aria-current={!map ? "page" : undefined}>
        List
      </Link>
      <Link href="/courts?view=map" replace className={tab(map)} aria-current={map ? "page" : undefined}>
        Map
      </Link>
    </nav>
  );
}

/** Up to 3 avatars beside the count; nothing for an empty Court. */
function HereNowSummary({ count, named }: { count: number; named: Player[] }) {
  if (count === 0) return <span />; // keeps a Check in button right-aligned
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm">
      <span aria-hidden className="size-2 shrink-0 rounded-full bg-green-500" />
      {named.length > 0 && (
        <ul className="flex -space-x-2">
          {named.slice(0, 3).map((p) => (
            <li key={p.id}>
              <Avatar player={p} className="border-2 border-background" />
              <span className="sr-only">{p.displayName}</span>
            </li>
          ))}
        </ul>
      )}
      <span>{count} here now</span>
    </div>
  );
}

const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

async function CourtList({ searchParams }: Pick<PageProps<"/courts">, "searchParams">) {
  const map = (await searchParams).view === "map";
  const viewer = await requireViewer();
  const locationCookie = (await cookies()).get(LOCATION_COOKIE)?.value;
  const { courts, usesDeviceLocation } = await courtly((c) =>
    c.courtsOverview(viewer, fromLocationCookie(locationCookie), new Date()),
  );
  if (courts.length === 0) return <p className="text-muted-foreground">No Courts yet.</p>;
  if (map)
    return (
      <>
        <ViewToggle map />
        <CourtMap courts={courts} />
      </>
    );
  return (
    <>
      <ViewToggle map={false} />
      {usesDeviceLocation && <DeviceLocation current={locationCookie} />}
      <ul className="divide-y rounded-lg border">
        {/* The Court the Player is at comes first; the rest keep their order. */}
        {courts.toSorted((a, b) => Number(b.checkedIn) - Number(a.checkedIn)).map((court) => {
          // Check in only where it can work: within range, or anywhere for the Demo Player. Check out always.
          const canCheckIn =
            court.checkedIn || !usesDeviceLocation || (court.distance !== null && court.distance <= CHECK_IN_METRES);
          const hereNow = <HereNowSummary count={court.hereNow} named={court.named} />;
          return (
            <li
              key={court.id}
              className={cn(
                "relative p-3 transition-colors hover:bg-muted/50 has-[>a:active]:bg-muted",
                court.checkedIn && "bg-primary/5 hover:bg-primary/10",
              )}
            >
              {/* The link covers the whole row; the buttons sit above it. */}
              <Link href={`/courts/${court.id}`} className="block after:absolute after:inset-0">
                {court.checkedIn && <p className="text-xs font-medium text-primary">You&apos;re here</p>}
                <div className="flex items-baseline justify-between gap-3">
                  <p className="font-medium">{court.name}</p>
                  {court.distance !== null && (
                    <p className="shrink-0 text-sm text-muted-foreground tabular-nums">{formatDistance(court.distance)}</p>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">{court.address}</p>
                <p className="text-sm text-muted-foreground">{courtFacts(court)}</p>
              </Link>
              {court.nextGame && (
                <div className="mt-2 flex items-center justify-between gap-3">
                  <p className="text-sm">
                    Next Pickup Game: {formatCourtTime(court.nextGame.startsAt, court.timeZone)} ·{" "}
                    {court.nextGame.spotsTaken}/{court.nextGame.maxPlayers} players
                  </p>
                  <GameActions game={court.nextGame} inline />
                </div>
              )}
              {canCheckIn ? (
                <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
                  {hereNow}
                </CheckIn>
              ) : (
                court.hereNow > 0 && <div className="mt-2">{hereNow}</div>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
