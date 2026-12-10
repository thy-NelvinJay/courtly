"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { CalendarClock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Map, Marker, Popup } from "react-map-gl/maplibre";
import { buttonVariants } from "@/components/ui/button";
import type { NearbyCourt } from "@/lib/core";
import { cn } from "@/lib/utils";
import { photosOf } from "./court-photos";
import { formatCourtTime } from "./game-time";
import { SpotsLeft } from "./spots-left";

// MapLibre 6 under a bundler needs its worker URL set before the first map; loading it here keeps it out of the route chunk.
const mapLib = import("maplibre-gl").then((m) => {
  m.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
  return m;
});

/** A Court on the map; `gameSoon` is a Pickup Game on now or within 12 hours. */
type MapCourt = Pick<NearbyCourt, "id" | "name" | "lat" | "lng" | "timeZone" | "hereNow" | "checkedIn" | "distance" | "nextGame"> & {
  gameSoon: boolean;
};

const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

/**
 * Courts as pins coloured by what's happening: green with a count when Players are here, an icon
 * when a Pickup Game is soon, ringed where the viewer is. A pin opens a preview; names show on hover.
 */
export function CourtMap({ courts }: { courts: MapCourt[] }) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const selected = courts.find((c) => c.id === selectedId);
  const lngs = courts.map((c) => c.lng);
  const lats = courts.map((c) => c.lat);
  return (
    // On wide screens the map breaks out of the narrow column, up to 72rem, centred.
    <div className="overflow-hidden rounded-lg border md:relative md:left-1/2 md:w-[calc(100vw-2rem)] md:max-w-6xl md:-translate-x-1/2">
      <Map
        mapLib={mapLib}
        style={{ height: "70dvh" }}
        mapStyle="https://tiles.openfreemap.org/styles/positron"
        initialViewState={{
          bounds: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
          fitBoundsOptions: { padding: 48, maxZoom: 15 }, // one Court is a zero-size box
        }}
      >
        {courts.map((c) => (
          <Marker
            key={c.id}
            longitude={c.lng}
            latitude={c.lat}
            anchor="bottom"
            style={{ zIndex: c.id === selectedId ? 2 : c.hereNow > 0 ? 1 : 0 }}
            onClick={(e) => {
              e.originalEvent.stopPropagation(); // the map's own click would close the preview
              setSelectedId(c.id);
            }}
          >
            <Pin court={c} selected={c.id === selectedId} />
          </Marker>
        ))}
        {selected && (
          <Popup
            longitude={selected.lng}
            latitude={selected.lat}
            anchor="bottom"
            offset={44}
            closeButton={false}
            maxWidth="16rem"
            className="court-preview"
            onClose={() => setSelectedId(null)}
          >
            <Preview court={selected} />
          </Popup>
        )}
      </Map>
    </div>
  );
}

function Pin({ court: c, selected }: { court: MapCourt; selected: boolean }) {
  const busy = c.hereNow > 0;
  return (
    <button
      type="button"
      aria-label={`${c.name}${busy ? `, ${c.hereNow} here now` : ""}${c.gameSoon ? ", Pickup Game soon" : ""}`}
      className="group relative flex cursor-pointer flex-col items-center"
    >
      <span
        className={cn(
          "flex size-8 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-md transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-95",
          busy ? "bg-green-600" : c.gameSoon ? "bg-orange-500" : "bg-neutral-500",
          c.checkedIn && "ring-2 ring-primary ring-offset-2",
          selected && "scale-110",
        )}
      >
        {busy ? c.hereNow : c.gameSoon ? <CalendarClock className="size-4" aria-hidden /> : null}
      </span>
      {/* The pin's tail, so the tip sits on the Court. */}
      <span aria-hidden className={cn("-mt-1 size-2 rotate-45", busy ? "bg-green-600" : c.gameSoon ? "bg-orange-500" : "bg-neutral-500")} />
      {/* Name on hover or when selected; out of flow so the tip stays on the Court. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-full mt-1 w-max max-w-32 rounded bg-background/95 px-1.5 py-0.5 text-center text-xs leading-tight font-medium shadow transition-opacity duration-150",
          selected ? "opacity-0" : "opacity-0 group-hover:opacity-100",
        )}
      >
        {c.name}
      </span>
    </button>
  );
}

/** What a pin opens: enough to choose a Court without leaving the map. */
function Preview({ court: c }: { court: MapCourt }) {
  return (
    <div className="w-60 overflow-hidden rounded-lg bg-background text-foreground">
      <div className="relative h-28">
        <Image src={photosOf(c.id)[0]} alt="" fill sizes="240px" className="object-cover" />
      </div>
      <div className="space-y-1 p-3 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-semibold">{c.name}</p>
          {c.distance !== null && <p className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDistance(c.distance)}</p>}
        </div>
        {c.checkedIn && <p className="text-xs font-medium text-primary">You&apos;re here</p>}
        <p className={c.hereNow > 0 ? "" : "text-muted-foreground"}>
          {c.hereNow > 0 ? `${c.hereNow} here now` : "Nobody here yet"}
        </p>
        {c.nextGame && (
          <p className="text-xs">
            <span className="text-muted-foreground">Next: </span>
            {formatCourtTime(c.nextGame.startsAt, c.timeZone)} · <SpotsLeft game={c.nextGame} />
          </p>
        )}
        <Link href={`/courts/${c.id}`} className={cn(buttonVariants(), "mt-2 h-9 w-full")}>
          Open Court
        </Link>
      </div>
    </div>
  );
}
