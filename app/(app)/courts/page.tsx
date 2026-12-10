import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { courtly, requireViewer } from "@/lib/courtly";
import { CHECK_IN_METRES, type Player } from "@/lib/core";
import { cn } from "@/lib/utils";
import { CheckIn } from "./check-in";
import { CourtPhotos } from "./court-photos";
import { CourtMap } from "./court-map";
import { courtFacts } from "./court-facts";
import { GameActions } from "./game-actions";
import { SpotsLeft } from "./spots-left";
import { formatCourtTime } from "./game-time";
import { DeviceLocation } from "./device-location";
import { fromLocationCookie, LOCATION_COOKIE } from "./location-cookie";

export default function CourtsPage({ searchParams }: PageProps<"/courts">) {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Courts</h1>
      <Suspense fallback={<CourtsSkeleton />}>
        <CourtList searchParams={searchParams} />
      </Suspense>
    </>
  );
}

/** Placeholder rows the height of real ones, so nothing jumps when the list arrives. */
function CourtsSkeleton() {
  return (
    <ul aria-label="Loading Courts" className="divide-y rounded-lg border">
      {[0, 1, 2].map((i) => (
        <li key={i} className="space-y-2 p-3">
          <div className="h-4 w-2/3 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
          <div className="h-3 w-1/3 animate-pulse rounded bg-muted" />
          <div className="ml-auto h-10 w-24 animate-pulse rounded-lg bg-muted" />
        </li>
      ))}
    </ul>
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

/** A location only if it's real coordinates (the cookie can be "off" or garbled). */
const onEarthOrNull = (l?: { lat: number; lng: number }) =>
  l && Math.abs(l.lat) <= 90 && Math.abs(l.lng) <= 180 ? l : null;

/** On now or starting within 12 hours; worked out on the server so the map needs no clock. */
const isSoon = (startsAt: string) => Date.parse(startsAt) - Date.now() < 12 * 3600_000;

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
        <CourtMap
          courts={courts.map((c) => ({ ...c, gameSoon: !!c.nextGame && isSoon(c.nextGame.startsAt) }))}
          // The Demo Player stands at the demo Court, listed first at 0 m; others at their device location, if known.
          me={usesDeviceLocation ? onEarthOrNull(fromLocationCookie(locationCookie)) : courts[0] && { lat: courts[0].lat, lng: courts[0].lng }}
        />
      </>
    );
  return (
    <>
      <ViewToggle map={false} />
      {usesDeviceLocation && <DeviceLocation current={locationCookie} />}
      {/* First visit: hold the list until the location is known, so rows don't re-sort under the Player's finger. */}
      {usesDeviceLocation && locationCookie === undefined ? <CourtsSkeleton /> : (
        <ul className="divide-y overflow-hidden rounded-lg border md:relative md:left-1/2 md:grid md:w-[calc(100vw-2rem)] md:max-w-6xl md:-translate-x-1/2 md:grid-cols-2 md:gap-4 md:divide-y-0 md:overflow-visible md:border-0 lg:grid-cols-3">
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
                  "relative p-3 transition-colors hover:bg-muted/50 has-[>a:active]:bg-muted md:flex md:flex-col md:overflow-hidden md:rounded-lg md:border",
                  court.checkedIn && "bg-primary/5 hover:bg-primary/10",
                )}
              >
                {/* The link covers the whole row; the buttons sit above it. */}
                <Link href={`/courts/${court.id}`} className="block after:absolute after:inset-0">
                  <CourtPhotos courtId={court.id} className="-mx-3 -mt-3 mb-3 h-40 md:h-44" />
                  {court.checkedIn && <p className="text-xs font-medium text-primary">You&apos;re here</p>}
                  <div className="flex items-baseline justify-between gap-3">
                    <p className="font-medium">{court.name}</p>
                    {court.distance !== null && (
                      <p className="shrink-0 text-sm text-muted-foreground tabular-nums">{formatDistance(court.distance)}</p>
                    )}
                  </div>
                  <p className="truncate text-sm text-muted-foreground">{court.address}</p>
                  <p className="text-sm text-muted-foreground">{courtFacts(court)}</p>
                </Link>
                {court.nextGame && (
                  <div className="mt-2 flex items-center justify-between gap-3">
                    <div className="min-w-0 text-sm">
                      <p className="text-xs text-muted-foreground">Next Pickup Game</p>
                      <p className="font-medium">{formatCourtTime(court.nextGame.startsAt, court.timeZone)}</p>
                      <p><SpotsLeft game={court.nextGame} /></p>
                    </div>
                    <GameActions game={court.nextGame} inline />
                  </div>
                )}
                {/* On a tile, Check in sits at the bottom so tiles in a row line up. */}
                <div className="md:mt-auto">
                  {canCheckIn ? (
                    <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
                      {hereNow}
                    </CheckIn>
                  ) : (
                    court.hereNow > 0 && <div className="mt-2">{hereNow}</div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
