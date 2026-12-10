# 19: Map view

**What to build:** a List/Map toggle on the Courts tab shows Courts as pins on a map; tapping a pin opens the Court page.

**Blocked by:** 18

**Status:** resolved

- [x] `react-map-gl/maplibre` + `maplibre-gl` 6 with `setWorkerUrl(new URL(...))`
- [x] OpenFreeMap `https://tiles.openfreemap.org/styles/liberty` style, attribution visible
- [x] List stays the default view
- [x] Street tiles confirmed rendering in a real browser at phone width

## Comments

2026-12-10, implementation:

- `CourtMap` (client component, `app/(app)/courts/court-map.tsx`): `react-map-gl/maplibre` 8.1 with `maplibre-gl` 6.21, loaded lazily through the `mapLib` prop with `setWorkerUrl(new URL("maplibre-gl/dist/maplibre-gl-worker.mjs", import.meta.url))`. `next build` emits the worker as a hashed asset. The view fits every Court, with a zoom cap for a single Court. A pin is a link to the Court page, labelled with the Court's name.
- Toggle: "List" and "Map" links at the top of the Courts tab; the Map view is `/courts?view=map`, so the list stays the default and the choice survives a reload. The map shows pins only, not here-now counts or Pickup Games.
- Hand-check found the map container collapsed to zero height; the map now gets its 70dvh height inline.

2026-12-10: hand-check passed. Resolved.
