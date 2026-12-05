import { cookies } from "next/headers";
import { Suspense } from "react";
import { DEMO_PLAYER_ID } from "@/lib/core";
import { courtly, requireViewer } from "@/lib/courtly";
import { DeviceLocation } from "./device-location";
import { LOCATION_COOKIE } from "./location-cookie";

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
  const near = (await cookies()).get(LOCATION_COOKIE)?.value;
  const [lat, lng] = (near ?? "").split(",").map(Number);
  const courts = await courtly((c) => c.courtsOverview(viewer, near ? { lat, lng } : undefined));
  if (courts.length === 0) return <p className="text-muted-foreground">No Courts yet.</p>;
  return (
    <>
      {viewer.id !== DEMO_PLAYER_ID && <DeviceLocation current={near} />}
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
