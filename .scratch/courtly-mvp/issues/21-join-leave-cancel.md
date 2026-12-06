# 21: Join, leave, cancel

**What to build:** a Player Joins a Pickup Game from the Court row or Court page, can leave before start, and a Host can cancel before start.

**Blocked by:** 20

**Status:** ready-for-agent

- [ ] Join: rejected if cancelled or started (`game-started`); one transaction `incrementRowColumn(spotsTaken, max: maxPlayers)` plus create Join; bound failure `game-full`; unique violation `already-joined`
- [ ] Leave: not allowed for the Host (`host-cannot-leave`); locked at start; transaction deletes Join plus `decrementRowColumn(spotsTaken, min: 1)`
- [ ] Cancel: Host only (`not-host`), before start; sets `cancelled`, keeps Joins
- [ ] Inline Join on the Court row's next game; Join/Leave/Cancel on the Court page
- [ ] Bound-failure error code confirmed against the live project; fake updated to match
- [ ] Core tests cover full game, double Join, race (bound), started lock, Host rules

## Comments

2026-12-06: decided with the builder: the Court row's inline Join targets the next Pickup Game that has not started (and is not cancelled), not one that is on now, so the row's Join is always usable. The row may still show an on-now game separately.
