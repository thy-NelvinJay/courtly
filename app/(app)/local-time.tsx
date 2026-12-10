"use client";

import { useSyncExternalStore } from "react";
import { formatCourtTime } from "./courts/game-time";

const neverChanges = () => () => {};
const viewerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone;

/**
 * A day in the viewer's own time zone, "Dec 7", with the full time on hover; for things with no
 * Court (Achievements). The server doesn't know that zone, so the text appears once the page hydrates.
 */
export function LocalDate({ at }: { at: string }) {
  const zone = useSyncExternalStore(neverChanges, viewerZone, () => null);
  return (
    <time dateTime={at} title={zone ? formatCourtTime(at, zone) : undefined}>
      {zone && new Intl.DateTimeFormat("en", { timeZone: zone, month: "short", day: "numeric" }).format(new Date(at))}
    </time>
  );
}
