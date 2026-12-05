# 20: Create Pickup Game

**What to build:** a Player creates a Pickup Game from the Court page; it appears in the Court page's games list with the Host on the roster, and the Court row shows the next game with players/max.

**Blocked by:** 18

**Status:** ready-for-agent

- [ ] Form: Court-local date and time, max players 2–20, optional skill level; converted to UTC with `Temporal` (add a minimal type declaration if TypeScript lacks one)
- [ ] Rejects start in the past or more than 14 days ahead (`invalid-input`)
- [ ] One transaction: game with `spotsTaken = 1` plus Host's Join with `isHost = true`
- [ ] Games list shows upcoming and on now (start to start + 2h); past games hidden from the list; times labelled with the Court's time zone; skill level shown
- [ ] Core tests cover limits, time zone conversion (including DST if the zone has it), transaction, game states
