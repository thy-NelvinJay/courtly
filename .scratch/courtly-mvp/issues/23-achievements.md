# 23: Achievements

**What to build:** Players earn the six catalogue Achievements automatically, see a toast for each, see them in the feed, and see the full catalogue with progress on profiles.

**Blocked by:** 22

**Status:** resolved

- [x] Catalogue is a code constant (keys, names, descriptions, criteria per spec)
- [x] Evaluated after Check-in, Join and Pickup Game creation against full-history counts (`listRows` `total`; distinct Courts via up to 3 `notEqual` probes); already-earned skipped; unique index prevents doubles; never revoked
- [x] Actions return newly earned Achievements; one Sonner toast per Achievement
- [x] Achievement Activity added to feed and profile Activity
- [x] Profile catalogue: earned with date, unearned greyed with progress like "7/10 Check-ins"
- [x] Core tests cover every threshold, Host's Join counting, cancelled-game Joins counting, retroactive award, no double award
- [x] Hand-check at phone width (no browser in the agent session): a toast per Achievement after Check in, Join and creating a Pickup Game; Achievement Activity in the Feed and Recent Activity; the profile catalogue's dates and progress

## Comments

2026-12-06: core keeps the catalogue as a constant and awards after every Check-in that writes a row (Checking in again at the Court you're already at writes nothing and earns nothing), every Join and every Pickup Game created. `checkIn`, `joinGame` and `createGame` return `{ ok: true, earned }`; `GameResult.earned` is optional because leave and cancel earn nothing. Counts come from `listRows(limit 1)` `total` for Check-ins, Joins (the Host's own included, cancelled Pickup Games included, left ones not) and Pickup Games hosted. Distinct Courts take up to 3 probes, each adding one `notEqual(courtId, id)` per Court already seen. The queries are ANDed rather than one `notEqual` with several values, which Appwrite's query validator may reject. Counts are skipped when everything is already earned.

- If awarding fails, the action still succeeds: the error is logged and nothing is earned. Counts cover the full history, so the next action awards what was missed. A unique-index clash from a simultaneous action counts as already earned.
- An Achievement Activity has no Court, so its time and the profile's "Earned" date show in the viewer's own time zone. That text appears once the page hydrates, because the server doesn't know the zone. Check-ins and Pickup Games still show Court time.
- Unearned Achievements show progress capped at the target ("10/10 Check-ins", not "12/10"). That cap only matters before the Player's next action awards it.
- Toasts: `sonner` with shadcn's Sonner component, minus `next-themes`, because the app has no theme switching. They show top centre, clear of the bottom tab bar.
- Existing feed tests now include the Achievement Activities their actions earn.

2026-12-06, review: `playerAchievements` now takes the Viewer, like the other signed-in operations. The Profile tab still calls two core operations (`playerAchievements` and `playerActivity`). Merging them into the spec's `profile(viewer, playerId, now)` is left to ticket 13, which builds the profile. `ACHIEVEMENTS` stays unexported until ticket 25 needs it for the fake Players.

2026-12-06: hand-check passed. Resolved.
