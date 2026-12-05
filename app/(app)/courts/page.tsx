import { cookies } from "next/headers";
import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
import type { Player } from "@/lib/core";
import { CheckIn } from "./check-in";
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

/** Up to 3 initials avatars (photos come in ticket 14) beside the count. */
function HereNow({ count, avatars }: { count: number; avatars: Player[] }) {
  return (
    <div className="flex min-w-0 items-center gap-2 text-sm text-muted-foreground">
      {avatars.length > 0 && (
        <ul className="flex -space-x-2">
          {avatars.slice(0, 3).map((p) => (
            <li
              key={p.id}
              title={p.displayName}
              className="flex size-7 items-center justify-center rounded-full border-2 border-background bg-muted text-xs font-medium text-foreground"
            >
              <span aria-hidden>{[...p.displayName.trim()][0]?.toUpperCase()}</span>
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
          <li key={court.id} className="p-3">
            <p className="font-medium">{court.name}</p>
            <p className="text-sm text-muted-foreground">{court.address}</p>
            <p className="text-sm text-muted-foreground">
              {court.hoops} {court.hoops === 1 ? "hoop" : "hoops"} · {court.indoor ? "Indoor" : "Outdoor"}
              {court.distance !== null && ` · ${formatDistance(court.distance)}`}
            </p>
            <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
              <HereNow count={court.hereNow} avatars={court.avatars} />
            </CheckIn>
          </li>
        ))}
      </ul>
    </>
  );
}
