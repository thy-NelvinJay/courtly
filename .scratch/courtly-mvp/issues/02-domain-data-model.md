# What is the data model for the MVP on Appwrite?

Type: grilling
Status: resolved
Blocked by: 01, 03, 06, 07

## Question

Which Appwrite collections, attributes, relationships, indexes and permissions represent Player, Court, Check-in, Pickup Game, Join, Activity and Achievement, given "Does Appwrite cover the Courtly MVP, and how?", the rules in "What are the edge-case rules for Check-ins and Pickup Games?" and "What exactly does the Activity feed show, and to whom?", and the catalogue in "Which Achievements ship in the MVP, and what triggers each?"? Includes: is Activity a stored table or derived at read time; how hidden Check-ins are stored; how overbooking is prevented under races; where Achievement counts come from (stored counters or counted on demand).

## Answer

Settled by grilling, 2026-12-05. Appwrite facts checked against docs and server source at 2.7.5 (not tested on live Cloud).

- **Access**: all data reads/writes use the admin (API-key) client in Server Actions/Components; the session client only identifies the Player. No table permissions, Row Security off; visibility rules live in server queries.
- **References**: plain string ID columns, no relationship columns (they block bulk operations).

| Table | Columns | Indexes |
|---|---|---|
| `players` | `$id` = Appwrite user ID, `displayName`, `photoFileId?`, `position?` (guard/forward/center), `skill?` (beginner/intermediate/advanced), `homeCourtId?`, `hideCheckIns` (default false) | none |
| `courts` | `name`, `address`, `location` (point), `hoops` (≥1), `indoor`, `timeZone` (IANA) | spatial `location` |
| `checkIns` | `playerId`, `courtId`, `endsAt`, `hidden` | none |
| `games` | `courtId`, `hostId`, `startsAt` (UTC), `maxPlayers` (2–20), `skillLevel?` (same scale as `skill`), `cancelled`, `spotsTaken` | none |
| `joins` | `gameId`, `playerId`, `isHost` | unique (`gameId`, `playerId`) |
| `achievements` | `playerId`, `achievementKey` | unique (`playerId`, `achievementKey`) |

`?` = nullable. `$createdAt` is the action time everywhere (feed order and cursor); seed sets it relative to now. Achievement catalogue is a code constant. Other indexes only if a build slice needs one (unconfirmed whether queries require them).

- **Players row**: created on first sign-in; `displayName` defaults to Google name or email local part; email never stored.
- **Activity**: derived at read time, no table. Four queries (Check-ins, games created, `joins` with `isHost = false`, `achievements`), each newest-first, limit 20, `$createdAt` < cursor; merge, keep 20, cursor = 20th item's time. Profile Activity = same, filtered by Player. Per page, batch-fetch referenced Players and games with `equal('$id', ids)`; Courts read once and cached (`use cache`, long `cacheLife`). Cancelled badge from `games.cancelled`.
- **Check-in**: server checks distance + accuracy (Demo Player exempt), sets `endsAt = now` on the active Check-in, creates new row with `endsAt = now + 2h`; two plain writes, double-tap race accepted (button disabled while submitting). Check-out sets `endsAt = now`. "Here now" = `endsAt > now`. Rows permanent; GPS coordinates not stored; no cleanup Function (one Function slot freed).
- **Hidden Check-ins**: `hidden` copied from `players.hideCheckIns` at creation; toggling runs bulk `updateRows` over all the Player's Check-ins. Feed: `or(hidden = false, playerId = viewer)`; others' profile view: `hidden = false`; Court page counts all active Check-ins, names only non-hidden (plus viewer).
- **Pickup Game create**: one transaction: game row (`spotsTaken = 1`) + Host's Join (`isHost = true`).
- **Join (overbooking)**: server checks not cancelled and `startsAt` in future, then one transaction: `incrementRowColumn(spotsTaken, max: maxPlayers)` + create Join. Bound failure → "Game full"; unique violation → already joined. Un-Join: transaction deleting Join + `decrementRowColumn(spotsTaken, min: 1)`. Cancel sets `cancelled`, keeps Joins.
- **Achievement counts**: on demand, no stored counters. Check-ins, Joins, hosted games each via `listRows(limit 1)` `total` (1 read; count unbilled). Distinct Courts: up to 3 probes with `notEqual(courtId, [seen])`. Already-earned skipped; unique index stops double awards. Profile progress uses same counts.
