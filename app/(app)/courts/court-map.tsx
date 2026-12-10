"use client";

import "maplibre-gl/dist/maplibre-gl.css";
import Link from "next/link";
import { Map, Marker } from "react-map-gl/maplibre";
import type { Court } from "@/lib/core";

// MapLibre 6 under a bundler needs its worker URL set before the first map; loading it here keeps it out of the route chunk.
const mapLib = import("maplibre-gl").then((m) => {
  m.setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url).toString());
  return m;
});

/** Courts as named pins; a pin opens its Court page. OpenFreeMap adds its own attribution. */
export function CourtMap({ courts }: { courts: Pick<Court, "id" | "name" | "lat" | "lng">[] }) {
  const lngs = courts.map((c) => c.lng);
  const lats = courts.map((c) => c.lat);
  return (
    // On wide screens the map breaks out of the narrow column, up to 72rem, centred.
    <div className="overflow-hidden rounded-lg border md:relative md:left-1/2 md:w-[calc(100vw-2rem)] md:max-w-6xl md:-translate-x-1/2">
      <Map
        mapLib={mapLib}
        style={{ height: "70dvh" }}
        mapStyle="https://tiles.openfreemap.org/styles/liberty"
        initialViewState={{
          bounds: [Math.min(...lngs), Math.min(...lats), Math.max(...lngs), Math.max(...lats)],
          fitBoundsOptions: { padding: 48, maxZoom: 15 }, // one Court is a zero-size box
        }}
      >
        {courts.map((c) => (
          <Marker key={c.id} longitude={c.lng} latitude={c.lat} anchor="bottom">
            <Link href={`/courts/${c.id}`} className="relative block">
              <span aria-hidden className="block size-6 rotate-45 rounded-full rounded-br-none border-2 border-background bg-primary shadow" />
              {/* Positioned out of flow, so the pin's tip stays on the Court. */}
              <span className="absolute top-full left-1/2 mt-2 w-max max-w-32 -translate-x-1/2 rounded bg-background/90 px-1 text-center text-xs leading-tight font-medium shadow">
                {c.name}
              </span>
            </Link>
          </Marker>
        ))}
      </Map>
    </div>
  );
}
