"use client";

import { CalendarClock, CalendarPlus, MapPin, Trophy, UserPlus } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState, useSyncExternalStore, useTransition } from "react";
import { moreActivity } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import type { Activity, ActivityPage } from "@/lib/core";
import { cn } from "@/lib/utils";
import { photosOf } from "./courts/court-photos";
import { formatCourtTime } from "./courts/game-time";

const VERB = { "check-in": "checked in at", created: "created a Pickup Game at", joined: "joined a Pickup Game at" };

/** Each kind's badge on the Player's avatar; green and orange match the Court map's pins. */
const BADGE = {
  "check-in": { Icon: MapPin, colour: "bg-green-600" },
  created: { Icon: CalendarPlus, colour: "bg-orange-500" },
  joined: { Icon: UserPlus, colour: "bg-blue-600" },
};

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

// The viewer's clock, read again each minute so "5m ago" stays true on a tab left open. The server
// knows neither the viewer's time zone nor when they read the page, so it renders without one.
let now = 0;
function subscribeToClock(onTick: () => void) {
  const tick = () => {
    now = Date.now();
    onTick();
  };
  tick();
  const id = setInterval(tick, MINUTE);
  return () => clearInterval(id);
}
const readClock = () => (now ||= Date.now());
const noClock = () => null;
const viewerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

const dayKey = (at: number, timeZone: string) => new Intl.DateTimeFormat("en-CA", { timeZone }).format(at);

function dayLabel(key: string, clock: number, timeZone: string) {
  if (key === dayKey(clock, timeZone)) return "Today";
  if (key === dayKey(clock - 24 * HOUR, timeZone)) return "Yesterday";
  return new Intl.DateTimeFormat("en", { timeZone: "UTC", weekday: "short", month: "short", day: "numeric" }).format(new Date(key));
}

/** "just now", "12m ago", "3h ago"; anything older sits under its day's heading, so it gets the clock time. */
function ago(at: string, clock: number, timeZone: string) {
  const since = clock - Date.parse(at);
  if (since < MINUTE) return "just now";
  if (since < HOUR) return `${Math.floor(since / MINUTE)}m ago`;
  if (since < 24 * HOUR) return `${Math.floor(since / HOUR)}h ago`;
  return new Intl.DateTimeFormat("en", { timeZone, hour: "numeric", minute: "2-digit" }).format(new Date(at));
}

/** "Starts in 2h" within the 12 hours the Courts list calls soon, else its Court-local day and time. */
function gameTime(startsAt: string, timeZone: string, clock: number | null) {
  const until = clock === null ? -1 : Date.parse(startsAt) - clock;
  if (until > 0 && until < HOUR) return `Starts in ${Math.max(1, Math.floor(until / MINUTE))}m`;
  if (until > 0 && until < 12 * HOUR) return `Starts in ${Math.floor(until / HOUR)}h`;
  return new Intl.DateTimeFormat("en", { timeZone, weekday: "short", month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }).format(
    new Date(startsAt),
  );
}

/** Activity under its day's heading in the viewer's time zone; one unheaded run until the page knows the viewer's clock. */
function byDay(activities: Activity[], clock: number | null) {
  const timeZone = clock === null ? "" : viewerZone();
  const days: { key: string; label: string | null; activities: Activity[] }[] = [];
  for (const a of activities) {
    const key = clock === null ? "" : dayKey(Date.parse(a.at), timeZone);
    if (days.at(-1)?.key !== key) days.push({ key, label: clock === null ? null : dayLabel(key, clock, timeZone), activities: [] });
    days.at(-1)!.activities.push(a);
  }
  return days;
}

function ActivityItem({ activity: a, clock }: { activity: Activity; clock: number | null }) {
  const player = (
    <Link href={`/players/${a.player.id}`} className="font-medium underline-offset-2 hover:underline">
      {a.player.displayName}
    </Link>
  );
  // Height kept while the time waits for the viewer's clock, so nothing moves when it appears.
  const when = (
    <p className="min-h-4 text-xs text-muted-foreground">
      {clock !== null && (
        <time dateTime={a.at} title={formatCourtTime(a.at, viewerZone())}>
          {ago(a.at, clock, viewerZone())}
        </time>
      )}
    </p>
  );

  if (a.kind === "achievement")
    return (
      <li className="py-3">
        <div className="flex items-start gap-3 rounded-lg bg-amber-50 p-3 ring-1 ring-amber-200 dark:bg-amber-950/40 dark:ring-amber-900">
          <Avatar player={a.player} className="size-9 text-sm" />
          <div className="min-w-0 flex-1 text-sm">
            <p>
              {player} earned <span className="font-semibold">{a.achievement.name}</span>
            </p>
            <p className="text-muted-foreground">{a.achievement.description}</p>
            {when}
          </div>
          <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-amber-100 text-amber-600 dark:bg-amber-900/60 dark:text-amber-400">
            <Trophy className="size-6" aria-hidden />
          </span>
        </div>
      </li>
    );

  const { Icon, colour } = BADGE[a.kind];
  return (
    <li className="flex items-start gap-3 py-3">
      <span className="relative shrink-0">
        <Avatar player={a.player} className="size-9 text-sm" />
        <span className={cn("absolute -right-1 -bottom-1 flex size-4 items-center justify-center rounded-full text-white ring-2 ring-background", colour)}>
          <Icon className="size-2.5" aria-hidden />
        </span>
      </span>
      <div className="min-w-0 flex-1 text-sm">
        <p>
          {player} {VERB[a.kind]}{" "}
          <Link href={`/courts/${a.court.id}`} className="font-medium underline-offset-2 hover:underline">
            {a.court.name}
          </Link>
        </p>
        {a.game && (
          <p className="mt-1">
            <span
              title={formatCourtTime(a.game.startsAt, a.court.timeZone)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-medium tabular-nums",
                a.game.cancelled ? "bg-muted text-muted-foreground line-through" : "bg-orange-50 text-orange-700 dark:bg-orange-950/40 dark:text-orange-300",
              )}
            >
              <CalendarClock className="size-3.5" aria-hidden />
              {gameTime(a.game.startsAt, a.court.timeZone, clock)}
            </span>
            {a.game.cancelled && <span className="ml-2 text-xs text-destructive">Cancelled</span>}
          </p>
        )}
        {when}
      </div>
      {/* The Court's name links there already; the photo is a bigger target for a thumb, not a second stop for a screen reader. */}
      <Link href={`/courts/${a.court.id}`} tabIndex={-1} aria-hidden className="shrink-0">
        <Image src={photosOf(a.court.id)[0]} alt="" width={48} height={48} className="size-12 rounded-md object-cover" />
      </Link>
    </li>
  );
}

/**
 * Activity newest first, with "Load more"; `playerId` limits it to one Player. `preview` shows only
 * that many at first, with "Show more" for the rest.
 */
export function ActivityList({ first, playerId, preview }: { first: ActivityPage; playerId?: string; preview?: number }) {
  const [more, setMore] = useState<ActivityPage[]>([]);
  const [shown, setShown] = useState(first);
  const [expanded, setExpanded] = useState(false);
  // Revisited tabs stay mounted (Cache Components keeps their state), so a fresh first page drops the loaded ones.
  if (shown !== first) {
    setShown(first);
    setMore([]);
    setExpanded(false);
  }
  const [pending, startTransition] = useTransition();
  const clock = useSyncExternalStore(subscribeToClock, readClock, noClock);
  const pages = [first, ...more];
  const activities = pages.flatMap((p) => p.activities);
  const cursor = pages.at(-1)!.nextCursor;
  if (activities.length === 0) return <p className="text-sm text-muted-foreground">No Activity yet.</p>;
  const collapsed = !expanded && preview !== undefined && (activities.length > preview || !!cursor);
  return (
    <>
      {byDay(collapsed ? activities.slice(0, preview) : activities, clock).map((day) => (
        <section key={day.key}>
          {day.label && (
            <h3 className="sticky top-0 z-10 bg-background/95 pt-3 pb-1 text-xs font-medium text-muted-foreground backdrop-blur">{day.label}</h3>
          )}
          <ul className="divide-y">
            {day.activities.map((a) => (
              <ActivityItem key={a.id} activity={a} clock={clock} />
            ))}
          </ul>
        </section>
      ))}
      {collapsed ? (
        <Button variant="outline" className="mt-3 w-full" onClick={() => setExpanded(true)}>
          Show more
        </Button>
      ) : cursor && (
        <Button
          variant="outline"
          className="mt-3 w-full"
          disabled={pending}
          onClick={() =>
            startTransition(async () => {
              const next = await moreActivity(cursor, playerId);
              setMore((m) => [...m, next]);
            })
          }
        >
          {pending ? "Loading…" : "Load more"}
        </Button>
      )}
    </>
  );
}
