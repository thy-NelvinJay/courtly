# 21: Join, leave, cancel

**What to build:** a Player Joins a Pickup Game from the Court row or Court page, can leave before start, and a Host can cancel before start.

**Blocked by:** 20

**Status:** resolved

- [x] Join: rejected if cancelled or started (`game-started`); one transaction `incrementRowColumn(spotsTaken, max: maxPlayers)` plus create Join; bound failure `game-full`; unique violation `already-joined`
- [x] Leave: not allowed for the Host (`host-cannot-leave`); locked at start; transaction deletes Join plus `decrementRowColumn(spotsTaken, min: 1)`
- [x] Cancel: Host only (`not-host`), before start; sets `cancelled`, keeps Joins
- [x] Inline Join on the Court row's next game; Join/Leave/Cancel on the Court page
- [x] Bound-failure error code confirmed against the live project; fake updated to match
- [x] Core tests cover full game, double Join, race (bound), started lock, Host rules
- [x] Hand-check at phone width (no browser in the agent session): Join from a Court row and from the Court page, Leave, Cancel (with its confirm) as the Host, "Game full" on a full Pickup Game, the "Cancelled" badge

## Comments

2026-12-06: decided with the builder: the Court row's inline Join targets the next Pickup Game that has not started (and is not cancelled), not one that is on now, so the row's Join is always usable. The row may still show an on-now game separately.

2026-12-06: core gained `joinGame`, `leaveGame` and `cancelGame(viewer, gameId, now)`, each returning `{ ok: true }` or `{ error: GameError }`. A cancelled or started Pickup Game refuses all three (`game-cancelled`, `game-started`); then the Host can't leave (`host-cannot-leave`), only the Host can cancel (`not-host`), and an unknown ID is `invalid-input`. Leaving when not joined is a no-op. Join stages the Join before the bounded increment, so an existing Join reports `already-joined` ahead of `game-full`. Leave stages the delete plus `decrement(min: 1)`; cancel sets `cancelled` and keeps Joins. `Game` gained `cancelled`, `joined` (viewer, Host included) and `hosting`; a row's `nextGame` is now the next Pickup Game that hasn't started or been cancelled (the decision above).

Live project, confirmed by probes and an end-to-end run: inside a transaction the spot bound fails the commit as `400 attribute_limit_exceeded` (outside one it is `column_limit_exceeded`), a duplicate Join fails it as `409 transaction_conflict` (not `row_already_exists`), and simultaneous Joins below the bound all commit. A staged `delete` must have no `data` object (`400 general_argument_invalid`); the first live run caught that. The fake now matches all of these. A three-way race for two spots on the live project gave 2 Joins and 1 `game-full`.

UI: `GameActions` shows Join, Leave or Cancel (with a confirm) on the Court page, and Join, "Joined", "Hosting" or "Game full" on a Court row; nothing on started or cancelled Pickup Games, which carry a "Cancelled" badge on the Court page.

2026-12-06, review fixes: two leaves sent at once (a double tap) now both return `{ ok: true }` and free one spot. The second one finds the Join already deleted: live Appwrite returns `404 row_not_found` either when staging or when committing, and leave treats that as done. Nine live rounds of three simultaneous leaves all returned `ok`, and `spotsTaken` stayed at 1. The open/started/cancelled check is now a single core helper used by Join, leave, cancel and the row's next Pickup Game.

2026-12-06: hand-check passed on phone and PC; merged in PR #8. Resolved.
