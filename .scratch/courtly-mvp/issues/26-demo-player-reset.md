# 26: Demo Player reset

**What to build:** every "Try demo" puts the Demo Player back in the same starting state, so a Check-in at the nearby new Court earns Regular and Court Hopper and hosting earns Shot Caller.

**Blocked by:** 14, 25

**Status:** ready-for-agent

- [ ] Deletes Demo Player's Check-ins, Joins (decrementing `spotsTaken` on surviving games), hosted games and Joins on them, Achievements, uploaded photo; restores profile fields and `hideCheckIns = false`
- [ ] Recreates: 9 ended Check-ins at 2 Courts, Joins on past seeded games (≥1, <10), First Bucket and Next Up earned, 0 hosted
- [ ] Fake location is a third seeded Court not yet visited
- [ ] Errors logged; sign-in continues
- [ ] Core tests assert the exact starting state after a messy session
