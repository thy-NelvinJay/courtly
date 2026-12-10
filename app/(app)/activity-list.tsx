"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { moreActivity } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { Button } from "@/components/ui/button";
import type { Activity, ActivityPage } from "@/lib/core";
import { formatCourtTime } from "./courts/game-time";
import { LocalTime } from "./local-time";

const VERB = { "check-in": "checked in at", created: "created a Pickup Game at", joined: "joined a Pickup Game at" };

function ActivityItem({ activity: a }: { activity: Activity }) {
  return (
    <li className="flex gap-3 py-3">
      <Avatar player={a.player} />
      {a.kind === "achievement" ? (
        <div className="min-w-0 text-sm">
          <p>
            <Link href={`/players/${a.player.id}`} className="font-medium underline-offset-2 hover:underline">
              {a.player.displayName}
            </Link> earned{" "}
            <span className="font-medium">{a.achievement.name}</span>
          </p>
          <p className="text-muted-foreground">{a.achievement.description}</p>
          <p className="text-xs text-muted-foreground">
            <LocalTime at={a.at} />
          </p>
        </div>
      ) : (
        <div className="min-w-0 text-sm">
          <p>
            <Link href={`/players/${a.player.id}`} className="font-medium underline-offset-2 hover:underline">
              {a.player.displayName}
            </Link> {VERB[a.kind]}{" "}
            <Link href={`/courts/${a.court.id}`} className="font-medium underline-offset-2 hover:underline">
              {a.court.name}
            </Link>
          </p>
          {a.game && (
            <p className="text-muted-foreground">
              Starts {formatCourtTime(a.game.startsAt, a.court.timeZone)}
              {a.game.cancelled && <span className="ml-2 text-destructive">Cancelled</span>}
            </p>
          )}
          <p className="text-xs text-muted-foreground">
            <time dateTime={a.at}>{formatCourtTime(a.at, a.court.timeZone)}</time>
          </p>
        </div>
      )}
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
  const pages = [first, ...more];
  const activities = pages.flatMap((p) => p.activities);
  const cursor = pages.at(-1)!.nextCursor;
  if (activities.length === 0) return <p className="text-sm text-muted-foreground">No Activity yet.</p>;
  const collapsed = !expanded && preview !== undefined && (activities.length > preview || !!cursor);
  return (
    <>
      <ul className="divide-y">
        {(collapsed ? activities.slice(0, preview) : activities).map((a) => (
          <ActivityItem key={a.id} activity={a} />
        ))}
      </ul>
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
