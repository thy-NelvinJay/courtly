import { CalendarPlus, ChevronDown, ChevronLeft, Navigation } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Avatar } from "@/components/avatar";
import { buttonVariants } from "@/components/ui/button";
import type { Game, Player } from "@/lib/core";
import { courtly, requireViewer } from "@/lib/courtly";
import { CheckIn } from "../check-in";
import { courtFactList } from "../court-facts";
import { CourtPhotos } from "../court-photos";
import { GameActions } from "../game-actions";
import { formatCourtTime } from "../game-time";
import { SpotsLeft } from "../spots-left";
import { cn } from "@/lib/utils";
import { CreateGameForm } from "./create-game-form";

/** `<details>` summary without the browser's marker. */
const SUMMARY = "cursor-pointer list-none [&::-webkit-details-marker]:hidden";

export default function CourtPage({ params }: { params: Promise<{ courtId: string }> }) {
  return (
    // flow-root: the photo's negative top margin would otherwise collapse through, moving this box (and the link) up.
    <div className="relative flow-root">
      {/* Over the photo's top-left corner, and there at once, before the Court loads. */}
      <Link
        href="/courts"
        className="absolute -top-1 -left-1 z-10 inline-flex items-center gap-0.5 rounded-full bg-black/40 py-1.5 pr-3 pl-2 text-sm font-medium text-white backdrop-blur-sm transition-transform duration-100 ease-out active:scale-95"
      >
        <ChevronLeft className="size-4" aria-hidden />
        Courts
      </Link>
      <Suspense fallback={<CourtSkeleton />}>
        {params.then(({ courtId }) => (
          <CourtDetail courtId={courtId} />
        ))}
      </Suspense>
    </div>
  );
}

/** Placeholder shaped like the page: photo, facts, here now, one Pickup Game. */
function CourtSkeleton() {
  return (
    <div aria-label="Loading Court">
      <div className="-mx-4 -mt-4 h-56 animate-pulse bg-muted" />
      <div className="mt-3 flex gap-1.5">
        <div className="h-7 w-20 animate-pulse rounded-full bg-muted" />
        <div className="h-7 w-16 animate-pulse rounded-full bg-muted" />
      </div>
      <div className="mt-6 h-10 w-40 animate-pulse rounded bg-muted" />
      <div className="mt-6 h-6 w-28 animate-pulse rounded bg-muted" />
      <div className="mt-2 h-32 animate-pulse rounded-lg bg-muted" />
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

/** A green dot that pulses: someone is there right now. Still under reduced motion. */
function LiveDot() {
  return (
    <span aria-hidden className="relative flex size-2 shrink-0">
      <span className="absolute inset-0 rounded-full bg-green-500 opacity-75 motion-safe:animate-ping motion-safe:[animation-duration:2s]" />
      <span className="relative size-2 rounded-full bg-green-500" />
    </span>
  );
}

/** Overlapping avatars, the first `max` of them. */
function AvatarStack({ players, max }: { players: Player[]; max: number }) {
  return (
    <span className="flex -space-x-2">
      {players.slice(0, max).map((p) => (
        <Avatar key={p.id} player={p} className="ring-2 ring-background" />
      ))}
    </span>
  );
}

/** One dot per spot, filled for each Player in: how full the Game is at a glance. The text beside it says it in words. */
function SpotDots({ game }: { game: Game }) {
  return (
    <span aria-hidden className="flex flex-wrap gap-1">
      {Array.from({ length: game.maxPlayers }, (_, i) => (
        <span key={i} className={cn("size-2 rounded-full", i < game.spotsTaken ? "bg-orange-500" : "bg-muted-foreground/20")} />
      ))}
    </span>
  );
}

/** Each Game's edge colour: green on now, orange coming up, grey cancelled. */
const EDGE = { "on-now": "border-l-green-500", upcoming: "border-l-orange-500", cancelled: "border-l-muted-foreground/30" };

async function CourtDetail({ courtId }: { courtId: string }) {
  const viewer = await requireViewer();
  const page = await courtly((c) => c.courtPage(viewer, courtId, new Date()));
  if (!page) notFound();
  const { court, games, newGameDates, usesDeviceLocation } = page;
  const you = (id: string) => id === viewer.id && <span className="text-muted-foreground"> (you)</span>;
  return (
    // One entrance: the page fades in as a whole and the Court's name rises with it. Opacity only
    // here: a transform would pin the fixed Check in bar to this box instead of the screen.
    // Bottom padding keeps the fixed Check in bar from covering the last of the page.
    <div className="pb-20 motion-safe:animate-[fade_200ms_ease-out_both]">
      {/* The photos, bleeding past the page's padding, with the name over them. */}
      <div className="relative -mx-4 -mt-4 h-56">
        <CourtPhotos courtId={court.id} className="h-full" eager />
        <div className="pointer-events-none absolute inset-0 bg-linear-to-t from-black/75 via-black/10 to-black/30" />
        <div className="pointer-events-none absolute inset-x-4 bottom-6 text-white motion-safe:animate-[rise_300ms_cubic-bezier(0.23,1,0.32,1)_both]">
          <h1 className="text-2xl font-semibold text-balance drop-shadow-sm">{court.name}</h1>
          <p className="text-sm text-white/80">{court.address}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {courtFactList(court).map((f) => (
          <span key={f} className="rounded-full bg-muted px-2.5 py-1 text-xs font-medium">
            {f}
          </span>
        ))}
        <a
          href={`https://www.google.com/maps/dir/?api=1&destination=${court.lat},${court.lng}`}
          target="_blank"
          rel="noopener noreferrer"
          className={cn(buttonVariants({ variant: "outline", size: "sm" }), "ml-auto rounded-full")}
        >
          <Navigation aria-hidden />
          Directions
        </a>
      </div>

      <section className="mt-6">
        {court.hereNow === 0 ? (
          <>
            <h2 className="font-semibold">Nobody here yet</h2>
            <p className="text-sm text-muted-foreground">Be the first: Check in when you arrive.</p>
          </>
        ) : (
          <details className="group">
            <summary className={cn(SUMMARY, "-mx-2 flex items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-muted/50")}>
              <AvatarStack players={court.named} max={4} />
              <LiveDot />
              <h2 className="font-semibold">{court.hereNow} here now</h2>
              <ChevronDown className="ml-auto size-4 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="mt-2 space-y-2">
              {court.named.map((p) => (
                <li key={p.id} className="flex items-center gap-2">
                  <Avatar player={p} />
                  <Link href={`/players/${p.id}`} className="underline-offset-2 hover:underline">
                    {p.displayName}
                  </Link>
                  {you(p.id)}
                </li>
              ))}
              {court.hiddenCount > 0 && <li className="text-sm text-muted-foreground">+{court.hiddenCount} hidden</li>}
            </ul>
          </details>
        )}
      </section>

      <section className="mt-6">
        <h2 className="mb-2 font-semibold">Pickup Games</h2>
        {games.length === 0 && <p className="text-sm text-muted-foreground">No Pickup Games coming up.</p>}
        <ul className="space-y-3">
          {games.map((g) => {
            const [host] = g.roster;
            return (
              <li
                key={g.id}
                className={cn(
                  "rounded-lg border border-l-4 p-3",
                  EDGE[g.cancelled ? "cancelled" : g.state],
                  g.cancelled ? "opacity-60" : g.joined && "bg-primary/5",
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg leading-snug font-semibold tabular-nums">
                      {formatCourtTime(g.startsAt, court.timeZone)}
                      {g.cancelled ? (
                        <span className="ml-2 text-sm font-normal text-destructive">Cancelled</span>
                      ) : (
                        g.state === "on-now" && (
                          <span className="ml-2 inline-flex items-center gap-1.5 align-middle text-sm font-medium text-green-700">
                            {/* Still: the pulse is kept for people being here, so it doesn't loop all over the page. */}
                            <span aria-hidden className="size-2 rounded-full bg-green-500" />
                            On now
                          </span>
                        )
                      )}
                    </p>
                    {!g.cancelled && (
                      <div className="mt-1.5">
                        <SpotDots game={g} />
                      </div>
                    )}
                    <p className="mt-1 text-sm text-muted-foreground">
                      {g.cancelled || g.spotsTaken >= g.maxPlayers ? `${g.spotsTaken}/${g.maxPlayers} players` : <SpotsLeft game={g} />}
                      {g.skillLevel && <span className="capitalize"> · {g.skillLevel}</span>}
                    </p>
                  </div>
                  <GameActions game={g} />
                </div>
                {host && (
                  <details className="group mt-2">
                    <summary className={cn(SUMMARY, "-mx-1 flex items-center gap-2 rounded-md px-1 py-1 text-sm hover:bg-muted/50")}>
                      <AvatarStack players={g.roster} max={5} />
                      <span className="min-w-0 truncate">
                        {host.displayName} <span className="text-muted-foreground">(Host)</span>
                        {g.roster.length > 1 && <span className="text-muted-foreground"> + {g.roster.length - 1}</span>}
                      </span>
                      <ChevronDown className="ml-auto size-4 shrink-0 text-muted-foreground transition-transform duration-200 ease-out group-open:rotate-180" aria-hidden />
                    </summary>
                    <ul className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-sm">
                      {g.roster.map((p) => (
                        <li key={p.id} className="flex items-center gap-1.5">
                          <Avatar player={p} />
                          <Link href={`/players/${p.id}`} className="underline-offset-2 hover:underline">
                            {p.displayName}
                          </Link>
                          {p.isHost && <span className="text-muted-foreground">(Host)</span>}
                          {you(p.id)}
                        </li>
                      ))}
                    </ul>
                  </details>
                )}
              </li>
            );
          })}
        </ul>
        <details className="mt-3">
          <summary className={cn(buttonVariants({ variant: "outline" }), SUMMARY, "h-10 w-full border-dashed text-muted-foreground hover:text-foreground")}>
            <CalendarPlus aria-hidden />
            Create a Pickup Game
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
        <CheckIn
          courtId={court.id}
          checkedIn={court.checkedIn}
          needsLocation={usesDeviceLocation}
          className={court.checkedIn ? undefined : "bg-orange-500 text-white hover:bg-orange-600"}
        >
          {court.checkedIn ? (
            <p className="flex min-w-0 items-center gap-2 text-sm font-medium">
              <LiveDot />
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
