import { Suspense } from "react";
import { courtly, requireViewer } from "@/lib/courtly";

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

async function CourtList() {
  const viewer = await requireViewer();
  const courts = await courtly((c) => c.listCourts(viewer));
  if (courts.length === 0) return <p className="text-muted-foreground">No Courts yet.</p>;
  return (
    <ul className="divide-y rounded-lg border">
      {courts.map((court) => (
        <li key={court.id} className="p-3">
          <p className="font-medium">{court.name}</p>
          <p className="text-sm text-muted-foreground">{court.address}</p>
          <p className="text-sm text-muted-foreground">
            {court.hoops} {court.hoops === 1 ? "hoop" : "hoops"} · {court.indoor ? "Indoor" : "Outdoor"}
          </p>
        </li>
      ))}
    </ul>
  );
}
