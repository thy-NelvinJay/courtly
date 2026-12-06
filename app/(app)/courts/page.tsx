import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { courtly, requireViewer } from "@/lib/courtly";
import type { Player } from "@/lib/core";
import { CheckIn } from "./check-in";
import { courtFacts } from "./court-facts";
import { GameActions } from "./game-actions";
import { formatGameStart } from "./game-time";
import { DeviceLocation } from "./device-location";
import { fromLocationCookie, LOCATION_COOKIE } from "./location-cookie";

export default function CourtsPage() {
  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Courts</h1>
      <Suspense fallback={<p className="text-muted-foreground">Loading Courts…</p>}>
        <CourtList />
      </Suspense>
    </>
  );
}

/** Up to 3 avatars beside the count. */
function HereNowSummary({ count, named }: { count: number; named: Player[] }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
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

async function CourtList() {
  const viewer = await requireViewer();
  const locationCookie = (await cookies()).get(LOCATION_COOKIE)?.value;
  const { courts, usesDeviceLocation } = await courtly((c) =>
    c.courtsOverview(viewer, fromLocationCookie(locationCookie), new Date()),
  );
  if (courts.length === 0) return <p className="text-muted-foreground">No Courts yet.</p>;
  return (
    <>
      {usesDeviceLocation && <DeviceLocation current={locationCookie} />}
      <ul className="divide-y rounded-lg border">
        {courts.map((court) => (
          <li key={court.id} className="relative p-3">
            {/* The link covers the whole row; the Check in button sits above it. */}
            <Link href={`/courts/${court.id}`} className="block after:absolute after:inset-0">
              <p className="font-medium">{court.name}</p>
              <p className="text-sm text-muted-foreground">{court.address}</p>
              <p className="text-sm text-muted-foreground">
                {courtFacts(court)}
                {court.distance !== null && ` · ${formatDistance(court.distance)}`}
              </p>
            </Link>
            {court.nextGame && (
              <div className="mt-2 flex items-center justify-between gap-3">
                <p className="text-sm">
                  Next Pickup Game: {formatGameStart(court.nextGame.startsAt, court.timeZone)} ·{" "}
                  {court.nextGame.spotsTaken}/{court.nextGame.maxPlayers} players
                </p>
                <GameActions game={court.nextGame} inline />
              </div>
            )}
            <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
              <HereNowSummary count={court.hereNow} named={court.named} />
            </CheckIn>
          </li>
        ))}
      </ul>
    </>
  );
}
