# How should the core loop look and flow on a phone?

Type: prototype
Status: resolved
Blocked by:

## Question

What screens and navigation carry a Player from opening Courtly to finding a Court (map, list or both), seeing who's checked in and upcoming Pickup Games there, and Checking in or Joining in the fewest taps?

## Answer

Settled by prototype, 2026-12-05. Prototype: branch `prototype/core-loop-ux` (`app/prototype/core-loop`, three variants: map first, nearby list, games agenda + "I'm here").

- **Winner: Nearby list.** Home is a distance-sorted list of Courts; each row shows hoops, indoor/outdoor, distance, "N here now" with avatars, and the next Pickup Game with players/max.
- **Inline actions**: each row has Check in (or Check out) and Join on its next game: 1 tap each from opening the app.
- **Court page**: tap a row to open it: attributes, Here now (named Players plus "+N hidden"), upcoming Pickup Games with Join/Leave, sticky Check in button at the bottom.
- **Map**: a List/Map toggle on the Courts screen, not the default view; pins open the Court page.
- **Navigation**: bottom tabs Courts / Feed / Profile.
- **Demo location**: the Demo Player is given a fake location at a seeded Court, so distance sorting and "near you" make sense for visitors outside the city. Real Players use device GPS.
- **Rejected**: map first (2–3 taps, sheet hides the roster); games agenda (strong for Join, but Courts become secondary).
