# How does the demo stay fresh and isolated between visitors?

Type: grilling
Status: resolved
Blocked by: 02, 03, 05

## Question

How do seeded Check-ins, Pickup Games and Activity stay current (Check-ins expire after ~2h) within Appwrite Free (2 Functions, none used yet: data model needs no Check-in cleanup; cron ≥60 min; Functions don't run while paused): scheduled Function, refresh triggered on demo sign-in, or seed timestamps computed relative to now? How are a visitor's Demo Player actions reset so the next visitor doesn't inherit them, and how are Demo Player sessions handled (`users.createSession` accumulates, `account.*` evicts the oldest)? The reset must restore the Demo Player's Achievement starting state set in "Which Achievements ship in the MVP, and what triggers each?".

## Answer

Settled by grilling, 2026-12-05. Appwrite facts checked against server source (main, utopia-php/database 10.3.11) and docs; not tested on live Cloud.

- **No Function.** Both Appwrite Function slots stay free.
- **World refresh (lazy)**: runs when the Demo Player's prefs `lastRefreshAt` is older than 1h, checked in the "Try demo" Server Action and in the Google / magic-link sign-in callback. Courts and fake Players' profiles are written once by the seed and never refreshed.
- **Fixed template**: hand-written TS fixture next to the seed script, about 100 rows max. Fixed row IDs. Check-ins as "N min ago" (a few active, within the last 60 min, most ended, over ~3 days); Pickup Games as day offset + local clock time in the Court's time zone (past, on now, upcoming within 14 days); Joins listed per game, `spotsTaken` derived; fake Players' Achievements computed from template counts with the catalogue code, dated by the triggering action.
- **Refresh mechanism**: delete template rows, then recreate with `createRows` (100 rows/request on Free) with `$createdAt` relative to now. Not `upsertRows`: it keeps the old `$createdAt` on existing rows. Also deletes every non-template Join on seeded games, whoever made it (real Players included). Real Players' own games and Check-ins are never touched. `deleteRows` by query passes its own `Query.limit(100)`. Concurrent refreshes: the second fails on duplicate IDs; covered by the failure rule.
- **Demo Player reset**: on every "Try demo" click. Deletes their Check-ins, Joins (decrementing `spotsTaken` on surviving games), hosted games and Joins on them, Achievements; restores profile fields, `hideCheckIns = false`, deletes uploaded photo. Restores starting state: 9 ended Check-ins at 2 Courts, Joins on past seeded games (≥1, <10), First Bucket + Next Up earned, 0 hosted. Fake location is a third Court not yet visited.
- **Sessions**: `users.deleteSessions(DEMO_USER_ID)` then `users.createSession`. Logs out concurrent demo visitors; shared account, collisions accepted.
- **Failure**: refresh/reset error is logged and sign-in continues. Paused project: "Demo is asleep" page.
- **Quota**: bulk ops bill per row, deletes count as writes; refresh ≈ 200 writes, abuse worst case ≈ 144K/month (cap 250K). Users API calls don't count against database quota.
