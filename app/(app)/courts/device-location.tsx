"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { LOCATION_COOKIE, toLocationCookie } from "./location-cookie";

/**
 * Reads the device's GPS once per visit and keeps it in a cookie so the server can sort
 * Courts by distance. `current` is the cookie the page was rendered with.
 */
export function DeviceLocation({ current }: { current?: string }) {
  const router = useRouter();
  const [unavailable, setUnavailable] = useState(false);

  const save = useEffectEvent((value?: string) => {
    if (value === current) return;
    document.cookie = value
      ? `${LOCATION_COOKIE}=${value}; path=/; samesite=lax; secure`
      : `${LOCATION_COOKIE}=; path=/; max-age=0`;
    router.refresh();
  });
  const fail = useEffectEvent(() => {
    setUnavailable(true);
    save(undefined);
  });

  useEffect(() => {
    // Some browsers can turn the API off entirely; report it after the effect, not during it.
    if (!navigator.geolocation) return queueMicrotask(fail);
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save(toLocationCookie(coords.latitude, coords.longitude)),
      () => fail(),
      { maximumAge: 60_000, timeout: 10_000 },
    );
  }, []);

  if (unavailable)
    return (
      <p className="mb-3 text-sm text-muted-foreground">
        Location is off, so Courts are sorted by name. Allow location access to see the nearest first.
      </p>
    );
  if (current === undefined)
    return <p className="mb-3 text-sm text-muted-foreground">Finding your location…</p>;
  return null;
}
