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

/** Courts as pins; a pin opens its Court page. OpenFreeMap adds its own attribution. */
export function CourtMap({ courts }: { courts: Pick<Court, "id" | "name" | "lat" | "lng">[] }) {
  const lngs = courts.map((c) => c.lng);
  const lats = courts.map((c) => c.lat);
  return (
    <div className="overflow-hidden rounded-lg border">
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
            <Link
              href={`/courts/${c.id}`}
              aria-label={c.name}
              title={c.name}
              className="block size-6 rounded-full rounded-br-none border-2 border-background bg-primary shadow rotate-45"
            />
          </Marker>
        ))}
      </Map>
    </div>
  );
}
