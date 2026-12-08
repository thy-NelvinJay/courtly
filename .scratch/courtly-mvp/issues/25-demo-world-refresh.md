# 25: Demo world refresh

**What to build:** whenever someone starts the demo or signs in and the world is more than 1h stale, seeded Check-ins, Pickup Games, Joins and Achievements are rewritten relative to now, so the app always looks alive.

**Blocked by:** 15, 23

**Status:** resolved

- [x] Hand-written TS world template (about 100 rows max, fixed IDs) per spec "Demo and seed"
- [x] Staleness from Demo Player prefs `lastRefreshAt`; checked in "Try demo" and the real sign-in callback
- [x] Deletes template rows and every non-template Join on seeded games, then `createRows` with `$createdAt` relative to now; never touches real Players' own games or Check-ins
- [x] Fake Players' Achievements computed with the catalogue code
- [x] Errors logged; sign-in continues
- [x] Core tests cover stale vs fresh, output timestamps, real-Player data untouched, failure path
- [x] Hand-check on the live project (no live calls in the agent session): run `npm run seed` first (it now writes the seeded Players), then Try demo; the Courts list shows Players here now, the feed shows seeded Activity from the last few days, a Court page shows a Pickup Game on now and upcoming ones at Court-local clock times; the Demo Player's prefs show `lastRefreshAt` in the Console; a second Try demo within the hour leaves the feed's times as they were; nothing about refresh failures in the Vercel logs

## Comments

2026-12-08, implementation:

- Template: `scripts/world.ts`, 9 seeded Players plus 28 Check-ins (4 here now), 9 Pickup Games (3 past, 1 on now, 5 upcoming, 2 of them cancelled) and 27 Joins; with the 27 Achievements core computes, 91 rows. Check-ins are "minutes ago" and run their 2h. Pickup Games are a Court-local day offset plus clock time; past ones are day -1 (no later than 19:00) or earlier and upcoming ones day 1 or later, so their state doesn't depend on when the refresh runs. The on-now game can't be a clock time, so it starts on the half hour 30 to 60 minutes before now. Each game's `createdHoursBefore` counts back from its start or now, whichever is earlier, and its Joins spread evenly between creation and that point.
- Core: `refreshWorldIfStale(now)` reads `lastRefreshAt` from the Demo Player's prefs and rewrites when it's missing or an hour old. It deletes every Join on seeded Pickup Games (real Players' too), plus seeded Players' Pickup Games, Check-ins and Achievements, then `createRows` them with `$createdAt` relative to now, 100 rows per request, and writes `lastRefreshAt` only after that succeeds, so a failed refresh is retried at the next sign-in. Deletes go by seeded Player rather than by row ID, so rows dropped from the template go too. Errors are logged and swallowed. `startDemo(now)` runs it first; the sign-in callback runs it after the session is set up.
- Achievements: each seeded Player's actions are replayed in time order against the catalogue, and an Achievement is dated 1ms after the action that first reaches its target (so the feed shows it above that action, as live).
- `seed` writes the seeded Players' profiles (upsert, never touched by the refresh).
- The in-memory fake gains `createRows`, `deleteRows` (all matches without a limit, like live), `users.updatePrefs` and a `logs()` record.
- Not verified live: that `deleteRows` returns the number of rows deleted as `total` (the 100-per-request loop stops when it's under 100), and that `createRows` accepts `$createdAt` with the API key (the research ticket says it does). Ticket 26 restores the Demo Player's own rows, which a refresh leaves alone except for their Joins on seeded games.

2026-12-08: hand-check passed. Resolved.
