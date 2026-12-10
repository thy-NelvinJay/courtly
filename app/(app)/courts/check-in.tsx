"use client";

import { MapPin } from "lucide-react";
import { useEffect, useState, useTransition } from "react";
import { checkIn, checkOut } from "@/app/actions";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { Reading } from "@/lib/core";
import { toastEarned } from "../toast-earned";

const ERRORS = {
  "too-far": "Get within 200 m of this Court to Check in",
  "location-imprecise": "Location too imprecise, try again",
  "invalid-input": "This Court is no longer listed",
};

/**
 * The Check in / Check out button with `children` beside it (who's here now on a Court row, the
 * Court name on the Court page). `needsLocation` is false for the Demo Player, who Checks in without GPS.
 */
export function CheckIn({
  courtId,
  checkedIn,
  needsLocation,
  className,
  children,
}: {
  courtId: string;
  checkedIn: boolean;
  needsLocation: boolean;
  /** For the button, e.g. the Court page's orange. */
  className?: string;
  children: React.ReactNode;
}) {
  const [pending, startTransition] = useTransition();
  const [locating, setLocating] = useState(false);
  const [denied, setDenied] = useState(false);
  const [message, setMessage] = useState<string>();

  // Disable the button up front when location is blocked, and re-enable it if the Player allows it.
  useEffect(() => {
    if (!needsLocation || !navigator.permissions) return;
    let status: PermissionStatus | undefined;
    let gone = false;
    navigator.permissions.query({ name: "geolocation" }).then(
      (s) => {
        if (gone) return;
        status = s;
        s.onchange = () => setDenied(s.state === "denied");
        setDenied(s.state === "denied");
      },
      () => {}, // no answer: the click below finds out instead
    );
    return () => {
      gone = true;
      if (status) status.onchange = null;
    };
  }, [needsLocation]);

  const submit = (reading?: Reading) =>
    startTransition(async () => {
      const result = await checkIn(courtId, reading);
      setMessage("error" in result ? ERRORS[result.error] : undefined);
      if ("ok" in result) toastEarned(result.earned);
    });

  function onClick() {
    setMessage(undefined);
    if (checkedIn) return startTransition(() => checkOut());
    if (!needsLocation) return submit();
    if (!navigator.geolocation) return setDenied(true);
    setLocating(true);
    // A fresh, precise fix: the server checks distance and accuracy, so a cached one won't do.
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setLocating(false);
        submit({ lat: coords.latitude, lng: coords.longitude, accuracy: coords.accuracy });
      },
      (error) => {
        setLocating(false);
        if (error.code === error.PERMISSION_DENIED) setDenied(true);
        else setMessage("Couldn't find your location, try again");
      },
      { enableHighAccuracy: true, maximumAge: 0, timeout: 15_000 },
    );
  }

  const blocked = denied && !checkedIn;
  const label = locating ? "Locating…" : pending ? (checkedIn ? "Checking out…" : "Checking in…") : checkedIn ? "Check out" : "Check in";
  const note = blocked ? "Allow location access to Check in" : message;
  return (
    <>
      <div className="mt-2 flex items-center justify-between gap-3">
        {children}
        <Button
          className={cn("relative h-10 px-4", className)} // above a Court row's full-row link; thumb-sized
          variant={checkedIn ? "outline" : "default"}
          disabled={pending || locating || blocked}
          aria-describedby={note ? `${courtId}-check-in-note` : undefined}
          onClick={onClick}
        >
          {label === "Check in" && <MapPin aria-hidden />}
          {label}
        </Button>
      </div>
      {/* Always mounted so screen readers announce new notes. */}
      <p id={`${courtId}-check-in-note`} role="status" className="mt-1 text-right text-sm text-muted-foreground empty:hidden">
        {note}
      </p>
    </>
  );
}
