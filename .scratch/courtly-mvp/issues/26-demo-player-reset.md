# 26: Demo Player reset

**What to build:** every "Try demo" puts the Demo Player back in the same starting state, so a Check-in at the nearby new Court earns Regular and Court Hopper and hosting earns Shot Caller.

**Blocked by:** 14, 25

**Status:** resolved

- [x] Deletes Demo Player's Check-ins, Joins (decrementing `spotsTaken` on surviving games), hosted games and Joins on them, Achievements, uploaded photo; restores profile fields and `hideCheckIns = false`
- [x] Recreates: 9 ended Check-ins at 2 Courts, Joins on past seeded games (≥1, <10), First Bucket and Next Up earned, 0 hosted
- [x] Fake location is a third seeded Court not yet visited
- [x] Errors logged; sign-in continues
- [x] Core tests assert the exact starting state after a messy session
- [x] Hand-check on the live project: Try demo; the Profile tab shows "Demo Player" with no photo, First Bucket and Next Up earned, 9/10 Check-ins and 2/3 Courts. Make a mess (edit the profile, add a photo, Check in at the nearby Court, host a Pickup Game, join another), then Try demo again: the profile, Achievements and photo are back to the start, the hosted game is gone, and the joined game's spots are back. Checking in nearby earns Regular and Court Hopper again

## Comments

2026-12-08, implementation:

- Template: `demo` in `scripts/world.ts`, with 9 ended Check-ins at USLS Coliseum and Mandalagan, and Joins on the past seeded Pickup Games `seed-g-01` and `seed-g-02`. Row IDs are fixed (`demo-ci-NN`, `<game>-demo`), so two resets at once fail on duplicates instead of doubling the history. The fake location stays Estefania, which the template never visits.
- Core: `startDemo(now)` runs the world refresh if stale, then the reset, then swaps the session. The reset deletes the Demo Player's hosted Pickup Games with every Join on them, then their other Joins, giving the spots back in one transaction of decrements. It deletes their Check-ins and Achievements, restores the profile (`DEMO_PROFILE`, which the seed now writes too, with `hideCheckIns` false and no photo) and deletes the photo file. It then recreates the starting rows with `createRows` and takes the spots on the joined games in one transaction of increments. The starting Achievements come from the same replay as the seeded Players' (First Bucket and Next Up), dated 1ms after their actions; the Joins are dated halfway between each game's creation and start. Errors are logged as "Demo Player reset failed" and sign-in continues.
- A refresh from the sign-in callback still deletes the Demo Player's Joins on seeded games and resets those games' spots; the next Try demo restores both.
- Shortcut: only the first 100 of the Demo Player's Joins get their spots back (noted in code).

2026-12-08: hand-check passed. Resolved.
