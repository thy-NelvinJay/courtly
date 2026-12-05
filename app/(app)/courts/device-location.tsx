"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useState } from "react";
import { LOCATION_COOKIE } from "./location-cookie";

/**
 * Reads the device's GPS once per visit and keeps it in a cookie so the server can sort
 * Courts by distance. `current` is the cookie the page was rendered with.
 */
export function DeviceLocation({ current }: { current?: string }) {
  const router = useRouter();
  const [off, setOff] = useState(false);

  const save = useEffectEvent((value?: string) => {
    if (value === current) return;
    document.cookie = value
      ? `${LOCATION_COOKIE}=${value}; path=/; samesite=lax; secure`
      : `${LOCATION_COOKIE}=; path=/; max-age=0`;
    router.refresh();
  });

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => save(`${coords.latitude.toFixed(4)},${coords.longitude.toFixed(4)}`),
      () => {
        setOff(true);
        save(undefined);
      },
      { maximumAge: 60_000, timeout: 10_000 },
    );
  }, []);

  if (off)
    return (
      <p className="mb-3 text-sm text-muted-foreground">
        Location is off, so Courts are sorted by name. Allow location access to see the nearest first.
      </p>
    );
  if (current === undefined)
    return <p className="mb-3 text-sm text-muted-foreground">Finding your location…</p>;
  return null;
}
