# 16: Nearby list

**What to build:** the Courts tab lists Courts sorted by distance from the Player, each row showing hoops, indoor/outdoor and distance.

**Blocked by:** 12

**Status:** resolved

- [x] Real Players use device GPS; the Demo Player uses a fake location at a configured seeded Court (real-Player path hand-check deferred to ticket 15)
- [x] Location denied or unavailable: list still works (unsorted or by name), with a hint (hand-check deferred to ticket 15)
- [x] Distance computed and sorted in core (Appwrite has no distance sort)
- [x] Core tests cover sorting and the no-location case

## Comments

2026-12-05: core `courtsOverview(viewer, location?)` replaces `listCourts`; returns `{ courts, usesDeviceLocation }`. Courts carry `distance` in metres (haversine), nearest first, or come by name with `distance: null` when the location is missing or not on Earth. The Demo Player is always at Estefania Covered Court (core's `DEMO_COURT_ID`; logged if not seeded), any device location is ignored, and `usesDeviceLocation` is false so the page never asks for GPS. Real Players: the browser writes device GPS to a `courtly-location` cookie ("lat,lng", 4 decimals) and refreshes; the page passes it to core. Not stored. `/privacy` says so. `now` is not taken yet; ticket 17 adds it for "here now".

Verified locally (`next build` + `next start`, live project): Try demo lists all 10 Courts from Estefania 0 m to Panaad Park 7.6 km; a location cookie doesn't move the Demo Player.

Not verified by hand: the real-Player GPS path (permission prompt, "Finding your location…", denied hint, cookie + refresh). No real Players exist until ticket 15, so the check is a criterion there. Ticket 17 needs its own fresh GPS reading with accuracy (the cookie has none) and its own denied state.
