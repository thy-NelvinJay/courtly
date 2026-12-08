import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { courtly, requireViewer } from "@/lib/courtly";
import { CheckIn } from "../check-in";
import { courtFacts } from "../court-facts";
import { GameActions } from "../game-actions";
import { formatCourtTime } from "../game-time";
import { CreateGameForm } from "./create-game-form";

export default function CourtPage({ params }: { params: Promise<{ courtId: string }> }) {
  return (
    <>
      <Link href="/courts" className="mb-3 inline-flex items-center gap-1 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" aria-hidden />
        Courts
      </Link>
      <Suspense fallback={<p className="text-muted-foreground">Loading Court…</p>}>
        {params.then(({ courtId }) => (
          <CourtDetail courtId={courtId} />
        ))}
      </Suspense>
    </>
  );
}

async function CourtDetail({ courtId }: { courtId: string }) {
  const viewer = await requireViewer();
  const page = await courtly((c) => c.courtPage(viewer, courtId, new Date()));
  if (!page) notFound();
  const { court, games, newGameDates, usesDeviceLocation } = page;
  return (
    // Bottom padding keeps the fixed Check in bar from covering the last of the page.
    <div className="pb-20">
      <h1 className="text-2xl font-semibold">{court.name}</h1>
      <p className="text-sm text-muted-foreground">{court.address}</p>
      <p className="text-sm text-muted-foreground">{courtFacts(court)}</p>

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">{court.hereNow} here now</h2>
        <ul className="space-y-2">
          {court.named.map((p) => (
            <li key={p.id} className="flex items-center gap-2">
              <Avatar player={p} />
              <Link href={`/players/${p.id}`} className="underline-offset-2 hover:underline">
                {p.displayName}
              </Link>
              {p.id === viewer.id && <span className="text-sm text-muted-foreground">(you)</span>}
            </li>
          ))}
          {court.hiddenCount > 0 && <li className="text-sm text-muted-foreground">+{court.hiddenCount} hidden</li>}
        </ul>
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">Pickup Games</h2>
        {games.length === 0 && <p className="text-sm text-muted-foreground">No Pickup Games coming up.</p>}
        <ul className="space-y-3">
          {games.map((g) => (
            <li key={g.id} className="rounded-lg border p-3">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {formatCourtTime(g.startsAt, court.timeZone)}
                    {g.cancelled ? (
                      <span className="ml-2 text-sm text-destructive">Cancelled</span>
                    ) : (
                      g.state === "on-now" && <span className="ml-2 text-sm text-primary">On now</span>
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {g.spotsTaken}/{g.maxPlayers} players
                    {g.skillLevel && <span className="capitalize"> · {g.skillLevel}</span>}
                  </p>
                </div>
                <GameActions game={g} />
              </div>
              <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                {g.roster.map((p) => (
                  <li key={p.id} className="flex items-center gap-1.5">
                    <Avatar player={p} />
                    <Link href={`/players/${p.id}`} className="underline-offset-2 hover:underline">
                      {p.displayName}
                    </Link>
                    {p.isHost && <span className="text-muted-foreground">(Host)</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <details className="mt-3">
          <summary className="cursor-pointer text-sm font-medium">Create a Pickup Game</summary>
          <CreateGameForm
            courtId={court.id}
            timeZone={court.timeZone}
            minDate={newGameDates.min}
            maxDate={newGameDates.max}
          />
        </details>
      </section>

      {/* Always just above the bottom tabs: 57px is their height (see tabs.tsx). */}
      <div className="fixed inset-x-0 bottom-[calc(57px_+_env(safe-area-inset-bottom))] mx-auto max-w-md border-t bg-background px-4 pb-3">
        <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
          <p className="min-w-0 truncate text-sm font-medium">{court.name}</p>
        </CheckIn>
      </div>
    </div>
  );
}
