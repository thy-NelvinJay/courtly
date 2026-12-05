# 25: Demo world refresh

**What to build:** whenever someone starts the demo or signs in and the world is more than 1h stale, seeded Check-ins, Pickup Games, Joins and Achievements are rewritten relative to now, so the app always looks alive.

**Blocked by:** 15, 23

**Status:** ready-for-agent

- [ ] Hand-written TS world template (about 100 rows max, fixed IDs) per spec "Demo and seed"
- [ ] Staleness from Demo Player prefs `lastRefreshAt`; checked in "Try demo" and the real sign-in callback
- [ ] Deletes template rows and every non-template Join on seeded games, then `createRows` with `$createdAt` relative to now; never touches real Players' own games or Check-ins
- [ ] Fake Players' Achievements computed with the catalogue code
- [ ] Errors logged; sign-in continues
- [ ] Core tests cover stale vs fresh, output timestamps, real-Player data untouched, failure path
