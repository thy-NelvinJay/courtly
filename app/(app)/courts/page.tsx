import { cookies } from "next/headers";
import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";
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

const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

async function CourtList() {
  const viewer = await requireViewer();
  const locationCookie = (await cookies()).get(LOCATION_COOKIE)?.value;
  const { courts, usesDeviceLocation } = await courtly((c) =>
    c.courtsOverview(viewer, fromLocationCookie(locationCookie)),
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
          </li>
        ))}
      </ul>
    </>
  );
}
