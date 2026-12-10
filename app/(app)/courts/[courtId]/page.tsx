import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import { courtly, requireViewer } from "@/lib/courtly";
import { CheckIn } from "../check-in";
import { courtFacts } from "../court-facts";
import { GameActions } from "../game-actions";
import { formatCourtTime } from "../game-time";
import { SpotsLeft } from "../spots-left";
import { cn } from "@/lib/utils";
import { CreateGameForm } from "./create-game-form";

export default function CourtPage({ params }: { params: Promise<{ courtId: string }> }) {
  return (
    <>
      <Link href="/courts" className="-mx-2 mb-1 inline-flex items-center gap-1 rounded-md px-2 py-2 text-sm text-muted-foreground">
        <ChevronLeft className="size-4" aria-hidden />
        Courts
      </Link>
      <Suspense fallback={<CourtSkeleton />}>
        {params.then(({ courtId }) => (
          <CourtDetail courtId={courtId} />
        ))}
      </Suspense>
    </>
  );
}

/** Placeholder shaped like the page: name, address, here now, one Pickup Game. */
function CourtSkeleton() {
  return (
    <div aria-label="Loading Court" className="space-y-2">
      <div className="h-7 w-2/3 animate-pulse rounded bg-muted" />
      <div className="h-4 w-1/2 animate-pulse rounded bg-muted" />
      <div className="h-4 w-1/3 animate-pulse rounded bg-muted" />
      <div className="mt-6 h-5 w-24 animate-pulse rounded bg-muted" />
      <div className="h-7 w-40 animate-pulse rounded bg-muted" />
      <div className="mt-6 h-28 animate-pulse rounded-lg bg-muted" />
    </div>
  );
}

/**
 * The create form's defaults: the next full hour, Court-local.
 * shortcut: rounds in UTC, so zones off by a half hour get a :30 start; round in the Court's zone if one is ever seeded.
 */
function nextFullHour(timeZone: string) {
  const at = new Date((Math.floor(Date.now() / 3600_000) + 1) * 3600_000);
  const part = (type: string) => parts.find((p) => p.type === type)!.value;
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(at);
  return { defaultDate: `${part("year")}-${part("month")}-${part("day")}`, defaultTime: `${part("hour")}:${part("minute")}` };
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
      <a
        href={`https://www.google.com/maps/dir/?api=1&destination=${court.lat},${court.lng}`}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-1 inline-block text-sm font-medium underline-offset-2 hover:underline"
      >
        Directions ↗
      </a>

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">{court.hereNow} here now</h2>
        {court.hereNow === 0 && <p className="text-sm text-muted-foreground">Nobody here yet.</p>}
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
            <li key={g.id} className={cn("rounded-lg border p-3", g.cancelled ? "opacity-60" : g.joined && "border-primary/40 bg-primary/5")}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-medium">
                    {formatCourtTime(g.startsAt, court.timeZone)}
                    {g.cancelled ? (
                      <span className="ml-2 text-sm text-destructive">Cancelled</span>
                    ) : (
                      g.state === "on-now" && (
                        <span className="ml-2 inline-flex items-center gap-1.5 text-sm font-normal">
                          <span aria-hidden className="size-2 rounded-full bg-green-500" />
                          On now
                        </span>
                      )
                    )}
                  </p>
                  <p className="text-sm text-muted-foreground">
                    {g.cancelled ? `${g.spotsTaken}/${g.maxPlayers} players` : <SpotsLeft game={g} />}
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
                    {p.id === viewer.id && <span className="text-muted-foreground">(you)</span>}
                  </li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <details className="mt-3">
          <summary className={cn(buttonVariants({ variant: "outline" }), "h-10 w-full cursor-pointer list-none [&::-webkit-details-marker]:hidden")}>
            + Create a Pickup Game
          </summary>
          <CreateGameForm
            courtId={court.id}
            timeZone={court.timeZone}
            minDate={newGameDates.min}
            maxDate={newGameDates.max}
            {...nextFullHour(court.timeZone)}
          />
        </details>
      </section>

      {/* Always just above the bottom tabs: 57px is their height (see tabs.tsx). */}
      <div className="fixed inset-x-0 bottom-[calc(57px_+_env(safe-area-inset-bottom))] mx-auto max-w-md border-t bg-background px-4 pb-3">
        <CheckIn courtId={court.id} checkedIn={court.checkedIn} needsLocation={usesDeviceLocation}>
          {court.checkedIn ? (
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <span aria-hidden className="size-2 shrink-0 rounded-full bg-green-500" />
              You&apos;re here
            </p>
          ) : (
            <p className="min-w-0 truncate text-sm text-muted-foreground">Check in when you arrive</p>
          )}
        </CheckIn>
      </div>
    </div>
  );
}
