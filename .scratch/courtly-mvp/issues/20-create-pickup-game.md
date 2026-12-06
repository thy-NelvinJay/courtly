# 20: Create Pickup Game

**What to build:** a Player creates a Pickup Game from the Court page; it appears in the Court page's games list with the Host on the roster, and the Court row shows the next game with players/max.

**Blocked by:** 18

**Status:** resolved

- [x] Form: Court-local date and time, max players 2–20, optional skill level; converted to UTC with `Temporal` (add a minimal type declaration if TypeScript lacks one)
- [x] Rejects start in the past or more than 14 days ahead (`invalid-input`)
- [x] One transaction: game with `spotsTaken = 1` plus Host's Join with `isHost = true`
- [x] Games list shows upcoming and on now (start to start + 2h); past games hidden from the list; times labelled with the Court's time zone; skill level shown
- [x] Core tests cover limits, time zone conversion (including DST if the zone has it), transaction, game states
- [x] Hand-check at phone width (no browser in the agent session): open "Create a Pickup Game" on a Court page, submit tomorrow evening with a skill level; the game appears with "(Host)" and the form says "Pickup Game created."; the Court row shows "Next game"; a time earlier today shows the error message

## Comments

2026-12-06: core gained `createGame(viewer, input, now)` where `input` is `{ courtId, date: "YYYY-MM-DD", time: "HH:MM", maxPlayers, skillLevel? }` in Court-local time. It returns `{ ok: true }` or `{ error: "invalid-input" }` (malformed or impossible date or time, start not after `now` or more than 14 days ahead, max players not an integer 2–20, unknown skill level or Court). The game and the Host's Join are staged with `createOperations` and committed together. `courtPage` now returns `games` (upcoming and on now, soonest first, each with its roster, Host first) and `newGameDates` (Court-local min and max for the date picker) and every `courtsOverview` Court has `nextGame` (or null). Times are UTC ISO; daylight-saving gaps and overlaps resolve with Temporal's "compatible" default (a skipped 02:30 becomes 03:30).

TypeScript 5.9 has no Temporal types, so `lib/temporal.d.ts` declares only the few `PlainDateTime`, `ZonedDateTime`, `PlainDate` and `Instant` members core uses. The fake gained `createTransaction`, `createOperations` (create only) and `updateTransaction` (all or nothing), plus `failWritesTo(tableId)`: the transaction test fails the Join mid-commit and checks no Pickup Game is left.

UI: the Court page lists Pickup Games ("Mon, Dec 7, 6:00 PM GMT+8", "On now", players/max, skill level, roster with "(Host)") and has a "Create a Pickup Game" disclosure with the form (date picker bounded to the next 14 days in Court time, labelled with the time zone). Court rows show "Next Pickup Game: … · 1/10 players" or "On now: …".

Verified against the live project: `createGame` with the Demo Player committed the game and Join in one transaction (no index needed on `games` or `joins`), a 30-player game was refused, and `courtPage` and `courtsOverview` read it back. `next build` + `next start` rendered it on the Court page and the row. The test game and its Join were deleted afterwards.

Note for ticket 21: a row's next Pickup Game can be one that is on now (already started, so Join is locked), and a cancelled one still shows in the list and on the row; decide what the inline Join targets and how cancelled games appear. The fake's transactions support only `create`; add staged `incrementRowColumn` and deletes for Join and leave.

2026-12-06: hand-check passed (reported by the builder).
