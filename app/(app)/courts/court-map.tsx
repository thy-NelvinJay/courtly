"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import { CalendarClock } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRef, useState } from "react";
import { preconnect, preload } from "react-dom";
import { Map, type MapRef, Marker, NavigationControl, Popup } from "react-map-gl/maplibre";
import { buttonVariants } from "@/components/ui/button";
import type { Location, NearbyCourt } from "@/lib/core";
import { cn } from "@/lib/utils";
import { photosOf } from "./photos";
import { formatCourtTime } from "./game-time";
import { SpotsLeft } from "./spots-left";

// MapLibre 6 under a bundler needs its worker URL set before the first map; loading it here keeps it out of the route chunk.
const mapLib = import("maplibre-gl").then((m) => {
  m.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
  return m;
});

const TILES = "https://tiles.openfreemap.org";
const MAP_STYLE = `${TILES}/styles/positron`;
// The style's label fonts; MapLibre only requests them once tiles are parsed.
const MAP_FILES = [MAP_STYLE, `${TILES}/fonts/Noto%20Sans%20Regular/0-255.pbf`, `${TILES}/fonts/Noto%20Sans%20Italic/0-255.pbf`];

/** A Court on the map; `gameSoon` is a Pickup Game on now or within 12 hours. */
type MapCourt = Pick<NearbyCourt, "id" | "name" | "lat" | "lng" | "timeZone" | "hereNow" | "checkedIn" | "distance" | "nextGame"> & {
  gameSoon: boolean;
};

const formatDistance = (m: number) => (m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);
const pinColour = (c: MapCourt) => (c.hereNow > 0 ? "bg-green-600" : c.gameSoon ? "bg-orange-500" : "bg-neutral-500");

/**
 * Courts as pins coloured by what's happening: green with a count when Players are here, an icon
 * when a Pickup Game is soon, ringed where the viewer is. A pin opens a preview; names show on hover.
 * On wide screens a list sits beside the map, each row linked to its pin. `me` is the viewer's location.
 */
export function CourtMap({ courts, me }: { courts: MapCourt[]; me: Location | null }) {
  // MapLibre asks for these one after another, after hydration; hinting them in the HTML overlaps the waits.
  preconnect(TILES, { crossOrigin: "anonymous" });
  for (const href of MAP_FILES) preload(href, { as: "fetch", crossOrigin: "anonymous" });
  const map = useRef<MapRef>(null);
  const rows = useRef(new globalThis.Map<string, HTMLLIElement>());
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const selected = courts.find((c) => c.id === selectedId);
  const lngs = courts.map((c) => c.lng);
  const lats = courts.map((c) => c.lat);

  /** From a pin: show its preview and bring its list row into view. */
  function selectPin(id: string) {
    setSelectedId(id);
    rows.current.get(id)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  }
  /** From a list row: show its preview and move the map to it. */
  function selectRow(c: MapCourt) {
    setSelectedId(c.id);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const to = { center: [c.lng, c.lat] as [number, number], zoom: Math.max(map.current?.getZoom() ?? 14, 14) };
    if (still) map.current?.jumpTo(to);
    else map.current?.flyTo({ ...to, duration: 600 });
  }

  return (
    // On wide screens the map breaks out of the narrow column, up to 72rem, centred.
    <div className="overflow-hidden rounded-lg border md:relative md:left-1/2 md:grid md:w-[calc(100vw-2rem)] md:max-w-6xl md:-translate-x-1/2 md:grid-cols-[20rem_1fr]">
      <ul aria-label="Courts on the map" className="hidden divide-y overflow-y-auto border-r md:block" style={{ height: "70dvh" }}>
        {courts.map((c) => (
          <li
            key={c.id}
            ref={(el) => {
              if (el) rows.current.set(c.id, el);
              else rows.current.delete(c.id);
            }}
          >
            <button
              type="button"
              onClick={() => selectRow(c)}
              onMouseEnter={() => setHoveredId(c.id)}
              onMouseLeave={() => setHoveredId(null)}
              className={cn(
                "flex w-full items-center gap-3 p-3 text-left transition-colors hover:bg-muted/60",
                c.id === selectedId && "bg-muted",
              )}
            >
              <span aria-hidden className={cn("size-2.5 shrink-0 rounded-full", pinColour(c))} />
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium">{c.name}</span>
                <span className="block text-xs text-muted-foreground">
                  {c.hereNow > 0 ? `${c.hereNow} here now` : "Nobody here yet"}
                  {c.gameSoon && " · Pickup Game soon"}
                </span>
              </span>
              {c.distance !== null && <span className="shrink-0 text-xs text-muted-foreground tabular-nums">{formatDistance(c.distance)}</span>}
            </button>
          </li>
        ))}
      </ul>
      <Map
        ref={map}
        mapLib={mapLib}
        style={{ height: "70dvh" }}
        mapStyle={MAP_STYLE}
        initialViewState={{
          bounds: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
          fitBoundsOptions: { padding: 48, maxZoom: 15 }, // one Court is a zero-size box
        }}
      >
        <NavigationControl position="top-right" showCompass={false} />
        {me && (
          <Marker longitude={me.lng} latitude={me.lat} anchor="center">
            <span aria-label="You are here" className="block size-4 rounded-full border-2 border-white bg-blue-500 shadow-[0_0_0_6px_rgb(59_130_246/0.2)]" />
          </Marker>
        )}
        {courts.map((c, i) => (
          <Marker
            key={c.id}
            longitude={c.lng}
            latitude={c.lat}
            anchor="bottom"
            style={{ zIndex: c.id === selectedId || c.id === hoveredId ? 2 : c.hereNow > 0 ? 1 : 0 }}
            onClick={(e) => {
              e.originalEvent.stopPropagation(); // the map's own click would close the preview
              selectPin(c.id);
            }}
          >
            {/* Non-uniform stagger so the drop reads as one motion, not a metronome. */}
            <Pin court={c} selected={c.id === selectedId} highlighted={c.id === hoveredId} delayMs={i * 35 + (i % 3) * 12} />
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

function Pin({ court: c, selected, highlighted, delayMs }: { court: MapCourt; selected: boolean; highlighted: boolean; delayMs: number }) {
  const busy = c.hereNow > 0;
  return (
    <button
      type="button"
      aria-label={`${c.name}${busy ? `, ${c.hereNow} here now` : ""}${c.gameSoon ? ", Pickup Game soon" : ""}`}
      className="group relative flex cursor-pointer flex-col items-center motion-safe:animate-[pin-in_250ms_cubic-bezier(0.23,1,0.32,1)_both]"
      style={{ animationDelay: `${delayMs}ms` }}
    >
      {/* A slow pulse where Players are, so the eye finds them first. */}
      {busy && (
        <span aria-hidden className="absolute top-0 size-8 rounded-full bg-green-500/40 motion-safe:animate-ping motion-safe:[animation-duration:2s] motion-reduce:hidden" />
      )}
      <span
        className={cn(
          "relative flex size-8 items-center justify-center rounded-full border-2 border-white text-xs font-semibold text-white shadow-md transition-transform duration-150 ease-out group-hover:scale-110 group-active:scale-95",
          pinColour(c),
          c.checkedIn && "ring-2 ring-primary ring-offset-2",
          (selected || highlighted) && "scale-110",
        )}
      >
        {busy ? c.hereNow : c.gameSoon ? <CalendarClock className="size-4" aria-hidden /> : null}
      </span>
      {/* The pin's tail, so the tip sits on the Court. */}
      <span aria-hidden className={cn("-mt-1 size-2 rotate-45", pinColour(c))} />
      {/* Name on hover (of the pin or its list row); out of flow so the tip stays on the Court. */}
      <span
        aria-hidden
        className={cn(
          "pointer-events-none absolute top-full mt-1 w-max max-w-32 rounded bg-background/95 px-1.5 py-0.5 text-center text-xs leading-tight font-medium shadow transition-opacity duration-150",
          highlighted && !selected ? "opacity-100" : "opacity-0",
          !selected && "group-hover:opacity-100",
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
