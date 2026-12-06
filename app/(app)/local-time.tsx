"use client";

import { useSyncExternalStore } from "react";
import { formatCourtTime } from "./courts/game-time";

const neverChanges = () => () => {};

/**
 * A time in the viewer's own time zone, for things with no Court (Achievements). The server
 * doesn't know that zone, so the text appears once the page hydrates.
 */
export function LocalTime({ at }: { at: string }) {
  const text = useSyncExternalStore(
    neverChanges,
    () => formatCourtTime(at, Intl.DateTimeFormat().resolvedOptions().timeZone),
    () => "",
  );
  return <time dateTime={at}>{text}</time>;
}
