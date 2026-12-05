# 16: Nearby list

**What to build:** the Courts tab lists Courts sorted by distance from the Player, each row showing hoops, indoor/outdoor and distance.

**Blocked by:** 12

**Status:** resolved

- [x] Real Players use device GPS; the Demo Player uses a fake location at a configured seeded Court
- [x] Location denied or unavailable: list still works (unsorted or by name), with a hint
- [x] Distance computed and sorted in core (Appwrite has no distance sort)
- [x] Core tests cover sorting and the no-location case

## Comments

2026-12-05: core `courtsOverview(viewer, location?)` replaces `listCourts`; returns Courts with `distance` in metres (haversine), nearest first, or by name with `distance: null` when the location is missing or not on Earth. Demo Player is always at `DEMO_COURT_ID` (Estefania Covered Court) and any device location is ignored. The browser writes device GPS to a `courtly-location` cookie ("lat,lng", 4 decimals) and refreshes; the page passes it to core. Not stored. `/privacy` says so.

Verified locally (`next build` + `next start`, live project): Try demo lists all 10 Courts from Estefania 0 m to Panaad Park 7.6 km; a location cookie doesn't move the Demo Player.

Not verified by hand: the real-Player GPS path (permission prompt, "Finding your location…", denied hint, cookie + refresh). No real Players exist until ticket 15; check it there at phone width.
