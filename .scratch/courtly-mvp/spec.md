# Spec: Courtly MVP

Status: ready-for-agent

Source: wayfinder map `.scratch/courtly-mvp/map.md` and its resolved tickets in `.scratch/courtly-mvp/issues/`. Vocabulary: `GLOSSARY.md`.

## Problem Statement

Pickup basketball players don't know which Court has people on it right now or which Pickup Game is on, so they turn up to empty Courts or miss games. Courtly is also a portfolio project: a recruiter or developer visiting for a minute or two must be able to experience that loop (find a Court, see who's there and what Pickup Game is on, Check in or Join) without signing up, and the demo must look alive and stay isolated between visitors, all on free hosting.

## Solution

A mobile-first responsive web app on the existing Next.js 16.5 + Tailwind 4 scaffold, backed by Appwrite Cloud Free (region SGP) and hosted on Vercel Hobby (`sin1`, default `*.vercel.app` hostname).

- Signed-out visitors see a landing page with Google sign-in, email magic link sign-in and a "Try demo" button that signs them in as the shared Demo Player.
- Home is a Nearby list of Courts sorted by distance. Each row shows hoops, indoor/outdoor, distance, "N here now" with avatars, the next Pickup Game with players/max, an inline Check in / Check out button and an inline Join button on the next game. A List/Map toggle shows the same Courts on a MapLibre map.
- A Court page shows attributes, who's here now (named Players plus "+N hidden"), upcoming Pickup Games with Join/Leave, a create Pickup Game form and a sticky Check in button.
- A global Activity feed shows Check-ins, Pickup Games created, Joins and Achievements earned, newest first.
- A Player profile shows display name, photo, position, self-rated skill, home Court, the full Achievement catalogue with progress, and recent Activity; the Player edits their own profile and can hide their Check-ins.
- Achievements are awarded automatically after Check-ins, Joins and Pickup Game creation, with a toast and an Activity.
- Seeded Courts in the builder's city, fake Players, Pickup Games and Activity are refreshed lazily so the demo always looks current.
- Bottom tabs: Courts / Feed / Profile.

## User Stories

### Visitors and sign-in

1. As a signed-out visitor, I want a landing page explaining Courtly, so that I know what it does before signing in.
2. As a portfolio visitor, I want a "Try demo" button, so that I can use the app without creating an account.
3. As a portfolio visitor, I want the demo to start in the same state every time, so that I see a working, uncluttered demo whatever earlier visitors did.
4. As a portfolio visitor, I want the demo world to show recent Check-ins and upcoming Pickup Games, so that the app looks alive.
5. As a portfolio visitor outside the builder's city, I want the Demo Player to have a location at a seeded Court, so that distances and "near you" make sense.
6. As a portfolio visitor, I want a Check-in at a new Court to earn Achievements straight away, so that I see the Achievement feature within one visit.
7. As a Player, I want to sign in with Google, so that I don't manage a password.
8. As a Player, I want to sign in with an email magic link, so that I can sign in without Google.
9. As a new Player, I want my profile created on first sign-in with a display name taken from my Google name or email, so that I can start immediately.
10. As a Player, I want to sign out, so that I can leave a shared device.
11. As a signed-out visitor, I want the feed, Courts and profiles to be unavailable, so that Players' whereabouts are only visible to signed-in Players.
12. As a portfolio visitor arriving while the backend is paused, I want a "Demo is asleep" page with links to the repo and screenshots, so that I see something useful instead of an error.

### Court Directory

13. As a Player, I want a list of Courts sorted by distance from me, so that I find the closest one.
14. As a Player, I want each Court row to show hoops, indoor/outdoor and distance, so that I can pick a suitable Court.
15. As a Player, I want each Court row to show how many Players are here now with their avatars, so that I know where people are playing.
16. As a Player, I want each Court row to show the next Pickup Game with players/max, so that I can see what's on.
17. As a Player, I want to Check in from the Court row in one tap, so that the core action is fast.
18. As a Player, I want to Join the next Pickup Game from the Court row in one tap, so that committing to a game is fast.
19. As a Player who denied location permission, I want the Court list still to work, so that I can browse without GPS.
20. As a Player, I want to switch between list and map views of Courts, so that I can see where Courts are.
21. As a Player, I want to tap a map pin to open that Court's page, so that the map leads to detail.
22. As a Player, I want to open a Court page from a row, so that I see full detail.
23. As a Player, I want the Court page to list who's here now by name, with "+N hidden" for Players hiding their Check-ins, so that I know who I'll play with.
24. As a Player, I want the Court page to list upcoming and on-now Pickup Games with roster, skill level and time in the Court's time zone, so that I can plan.

### Check-ins

25. As a Player at a Court, I want to Check in, so that others know I'm here.
26. As a Player, I want my Check-in rejected if I'm more than 200m away or my location accuracy is worse than 200m, so that Check-ins are trustworthy.
27. As a Player whose location is imprecise, I want the message "Location too imprecise, try again", so that I know to retry.
28. As a Player who denied location permission, I want the Check in button disabled with a hint to enable location, so that I understand why.
29. As a Player, I want Checking in elsewhere to end my previous Check-in automatically, so that I'm only shown at one Court.
30. As a Player at the Court where I'm Checked in, I want the button to read "Check out", so that I can leave.
31. As a Player, I want my Check-in to end automatically after 2 hours, so that I'm not shown as present after I leave.
32. As the Demo Player, I want to Check in at any Court regardless of distance, so that the demo works from anywhere.

### Pickup Games

33. As a Player, I want to create a Pickup Game at a Court with a start time, max players (2–20) and optional skill level, so that others can join.
34. As a Host, I want to count as the first Join, so that the roster includes me.
35. As a Host, I want the start time entered and shown in the Court's time zone, so that times are unambiguous.
36. As a Player, I want creation rejected for start times in the past or more than 14 days ahead, so that games are near-term.
37. As a Player, I want to Join a Pickup Game, taking a spot, so that the Host knows I'm coming.
38. As a Player, I want "Game full" if the last spot is taken, even when others Join at the same moment, so that games never overbook.
39. As a Player, I want to leave a Pickup Game before it starts, so that my spot frees up.
40. As a Host, I want to cancel my Pickup Game before it starts, so that Players know it's off.
41. As a Host, I want to be unable to leave my own game except by cancelling, so that games always have a Host.
42. As a Player, I want Join, leave and cancel locked once a game has started, so that the roster is stable.
43. As a Player, I want a game shown as "on now" from its start until 2 hours after, then as past, so that I know what's live.
44. As a Player, I want to Join overlapping Pickup Games, so that I'm not blocked by schedule rules.
45. As a Player, I want skill level shown but never blocking my Join, so that games stay open.

### Activity feed

46. As a Player, I want a global feed of Check-ins, Pickup Games created, Joins and Achievements earned, newest first, so that I see what's happening.
47. As a Player, I want 20 Activities per page with "Load more", so that the feed loads quickly.
48. As a Player, I want my own actions to show in the feed immediately, so that I trust they worked.
49. As a Player, I want Activity for cancelled Pickup Games badged "Cancelled", so that I don't go to a cancelled game.
50. As a Player, I want leaving a game to remove my "joined" Activity, so that the feed doesn't mislead.
51. As a Player, I want pull-to-refresh to fetch new Activity, so that I can update without reloading.
52. As a Host, I want creating a game to show only "created", not also "joined", so that the feed has no duplicates.

### Profile and privacy

53. As a Player, I want to set my display name, position, self-rated skill and home Court, so that others know who I am.
54. As a Player, I want to upload a profile photo, so that others recognise me.
55. As a Player, I want my old photo removed when I upload a new one, so that storage doesn't fill up.
56. As a Player, I want to view other Players' profiles with their Achievements and recent Activity, so that I can learn about them.
57. As a Player, I want a toggle that hides all my Check-ins (past and future) from others' feeds and from my profile as others see it, so that I control who knows where I am.
58. As a Player hiding my Check-ins, I want to still see them myself, so that my history is intact.
59. As a Player hiding my Check-ins, I want to still count toward a Court's "N here now" without being named, so that counts stay accurate.

### Achievements

60. As a Player, I want Achievements awarded automatically when my counts reach a threshold, so that milestones are recognised.
61. As a Player, I want a toast when I earn an Achievement, one per Achievement, so that I notice it.
62. As a Player, I want earned Achievements to appear in the feed, so that others see them.
63. As a Player, I want my profile to show the full catalogue, earned ones dated and unearned ones greyed with progress such as "7/10 Check-ins", so that I know what's next.
64. As a Player, I want Achievements never revoked, so that leaving a game doesn't cost me one.
65. As a Player hiding my Check-ins, I want Achievement Activity from those Check-ins still shown, so that my milestones are visible.

### Builder

66. As the builder, I want the Appwrite schema, bucket and settings in `appwrite.config.json` and a seed script, so that I can rebuild a deleted project from the repo.
67. As the builder, I want all Appwrite access server-side with the API key, so that the browser never reaches Appwrite directly.
68. As the builder, I want refresh and reset failures logged without blocking sign-in, so that the demo degrades gracefully.
69. As the builder, I want core behaviour tested against in-memory fakes, so that tests don't touch the shared Appwrite project or its quota.
70. As the builder, I want preview deploys to support Demo Player sign-in, so that I can check changes before production.

## Implementation Decisions

### Stack

- Next.js 16.5 App Router with `cacheComponents: true` (already in the scaffold). Read `node_modules/next/dist/docs/` before writing Next.js code. Session reads need `<Suspense>` or `use cache: private`. `proxy` replaces `middleware`; `cookies()` is async.
- shadcn/ui on Tailwind 4 with Base UI primitives (fixed at init). After init: set the Geist font variable to `--font-sans`; dark mode is `.dark`-class based.
- Toasts: shadcn's Sonner component.
- Map: `react-map-gl/maplibre` + `maplibre-gl` 6, calling `setWorkerUrl(new URL(...))`; tiles from OpenFreeMap `https://tiles.openfreemap.org/styles/liberty`. Browser-only geolocation may use `use(browser())` inside `<Suspense>`.
- Court time zone math: `Temporal`, server-side only. Pin `engines.node` to `26.x`. Check whether the installed TypeScript ships `Temporal` types; if not, add the minimum declaration needed.
- Server Action input validation: hand-written checks, no zod.
- Appwrite Cloud Free, region SGP, one project for local dev and production. Node SDK (`node-appwrite`) only; no browser SDK.
- Vercel Hobby, `vercel.json` `"regions": ["sin1"]`, default `*.vercel.app` hostname, no custom domain.

### Architecture

- **Courtly core** (new, server-only, the one test seam). A module whose public functions are the app's use cases. Server Actions and Server Components are thin: they resolve the viewer (from the session client), read `now`, call one core function and render or revalidate. Core never reads cookies, env vars or the clock itself.
  - Dependencies are injected as the Appwrite admin SDK services core uses (TablesDB, Users, Storage), an `accountFor(secret)` session-client factory (so `viewer(secret)` resolves the Player inside core and is testable), plus a logger. Production wires the real `node-appwrite` services built from the API key; tests wire in-memory fakes.
  - Signed-in-only operations take the `Viewer` as an argument, so a page cannot call them without resolving the session first.
  - Public operations (names indicative):
    - `courtsOverview(viewer, location?, now)`: Courts with distance (sorted in app; Appwrite has no distance sort), active Check-in count and named avatars, next Pickup Game.
    - `courtPage(viewer, courtId, now)`.
    - `checkIn(viewer, courtId, reading, now)` where `reading` is `{ lat, lng, accuracy }`; `checkOut(viewer, now)`.
    - `createGame(viewer, input, now)`, `joinGame(viewer, gameId, now)`, `leaveGame(viewer, gameId, now)`, `cancelGame(viewer, gameId, now)`.
    - `feedPage(viewer, cursor?)`, `profile(viewer, playerId, now)`.
    - `updateProfile(viewer, input)`, `setHideCheckIns(viewer, hidden)`, `replacePhoto(viewer, file)`.
    - `ensurePlayer(user)`: creates the `players` row on first sign-in.
    - `startDemo(now)`: world refresh if stale, Demo Player reset, session swap; returns the session secret.
    - `refreshWorldIfStale(now)`: also called from the Google / magic-link sign-in callback.
  - Mutating operations that can award Achievements return the newly earned Achievements so the UI can toast them.
  - Errors the UI shows are returned as typed results with stable codes (e.g. `game-full`, `already-joined`, `too-far`, `location-imprecise`, `game-started`, `not-host`, `host-cannot-leave`, `invalid-input`), not thrown.
- **Appwrite clients**: an admin client from the API key for all data access, and a per-request session client from the httpOnly session cookie used only to identify the Player and to end their own session on sign out. No table permissions; Row Security off; visibility rules live in core queries.
- **Paused project**: any Appwrite `403 project_paused` renders a "Demo is asleep" page that makes no Appwrite calls.

### Data model

Six tables with plain string ID references, no relationship columns. `$createdAt` is the action time everywhere (feed order and cursor); the seed and refresh set it relative to now. `?` = nullable.

| Table | Columns | Indexes |
|---|---|---|
| `players` | `$id` = Appwrite user ID, `displayName`, `photoFileId?`, `position?` (guard/forward/center), `skill?` (beginner/intermediate/advanced), `homeCourtId?`, `hideCheckIns` (default false) | none |
| `courts` | `name`, `address`, `location` (point), `hoops` (≥1), `indoor`, `timeZone` (IANA) | spatial `location` |
| `checkIns` | `playerId`, `courtId`, `endsAt`, `hidden` | none |
| `games` | `courtId`, `hostId`, `startsAt` (UTC), `maxPlayers` (2–20), `skillLevel?`, `cancelled`, `spotsTaken` | none |
| `joins` | `gameId`, `playerId`, `isHost` | unique (`gameId`, `playerId`) |
| `achievements` | `playerId`, `achievementKey` | unique (`playerId`, `achievementKey`) |

- Add other indexes only if a slice needs one.
- Email is never stored in `players`. `displayName` defaults to the Google name or the email local part.
- Schema, bucket and settings live in `appwrite.config.json`, applied with `appwrite push all`. Removing or retyping a column can drop data on push.

### Rules

- **Check-in**: one active per Player. Server checks distance ≤ 200m and reported accuracy ≤ 200m (Demo Player exempt; coordinates never stored). Sets `endsAt = now` on the active Check-in, then creates a row with `endsAt = now + 2h` and `hidden` copied from `players.hideCheckIns`. Two plain writes; double-tap race accepted (button disabled while submitting). Check-out sets `endsAt = now`. "Here now" = `endsAt > now`. Fixed 2h, no extension. Ending produces no Activity.
- **Hide toggle**: updates `players.hideCheckIns` and bulk-updates `hidden` on all the Player's Check-ins.
- **Pickup Game create**: start in the future and ≤ 14 days ahead, entered as Court-local date and time and converted to UTC with `Temporal`; `maxPlayers` 2–20; `skillLevel` optional and informational. One transaction: game row with `spotsTaken = 1` plus the Host's Join with `isHost = true`. No editing.
- **Join**: rejected if cancelled or `startsAt <= now`. One transaction: `incrementRowColumn(spotsTaken, max: maxPlayers)` plus create Join. Bound failure → `game-full`; unique violation → `already-joined`. No waitlist, no overlap check.
- **Leave**: not allowed for the Host; locked once started. One transaction: delete Join plus `decrementRowColumn(spotsTaken, min: 1)`. Deleting the Join removes its Activity.
- **Cancel**: Host only, before start; sets `cancelled`, keeps Joins; no new Activity.
- **Game state**: upcoming before `startsAt`; "on now" from `startsAt` to `startsAt + 2h`; past after. Times shown in the Court's time zone, labelled.

### Activity feed

- Derived at read time; no Activity table. Four queries (Check-ins, games created, `joins` with `isHost = false`, `achievements`), each newest first, limit 20, `$createdAt` < cursor. Merge, keep 20, cursor = the 20th item's `$createdAt`.
- Hidden Check-ins: feed uses `or(hidden = false, playerId = viewer)`; others viewing a profile see `hidden = false` only.
- Per page, batch-fetch referenced Players and games with `equal('$id', ids)`. Courts are read once and cached with `use cache` and a long `cacheLife`.
- "Cancelled" badge from `games.cancelled`.
- Profile recent Activity uses the same queries filtered by Player.
- No Realtime, no polling. Fresh on load and navigation, pull-to-refresh, own actions shown immediately via revalidation.
- Signed-in only.

### Achievements

The catalogue is a code constant:

| Key | Name | Description | Criterion |
|---|---|---|---|
| `first-bucket` | First Bucket | Checked in for the first time | Check-ins ≥ 1 |
| `regular` | Regular | Checked in 10 times | Check-ins ≥ 10 |
| `court-hopper` | Court Hopper | Checked in at 3 different Courts | distinct Courts ≥ 3 |
| `next-up` | Next Up | Joined your first Pickup Game | Joins ≥ 1 |
| `run-it-back` | Run It Back | Joined 10 Pickup Games | Joins ≥ 10 |
| `shot-caller` | Shot Caller | Hosted your first Pickup Game | hosted ≥ 1 |

- Evaluated after every Check-in, Join and Pickup Game creation, against full-history counts; retroactive by design, no backfill.
- Counts on demand: Check-ins, Joins (Host's Join included, Joins on cancelled games included, left games not) and hosted games each via `listRows(limit 1)` `total`. Distinct Courts: up to 3 probes with `notEqual(courtId, [seen])`.
- Already-earned keys skipped; the unique index stops double awards. Never revoked.
- One toast and one Activity per Achievement earned.
- Profile shows the full catalogue: earned with date, unearned greyed with progress, using the same counts.

### Profile photos

- One bucket, public-read (`read("any")`), file security off, no client create permission.
- Client resizes to about 512px JPEG. A Server Action validates type and size (under the 1MB Server Action default), uploads with the admin client and deletes the previous photo.
- Displayed with a plain `<img>` on the file `view` URL; no proxy, no Next image optimisation.

### Auth and platforms

- Google OAuth and email magic link, both server-side flows. Magic links are always sent via the admin client (API-key calls bypass the shared per-IP limit). Anonymous auth and Email/Password stay off. Free plan has no custom SMTP (Appwrite-branded emails).
- Platforms: exact hostnames only, `localhost` plus the production `*.vercel.app` host. Preview deploys support only Demo Player sign-in.

### Demo and seed

- **Seed script** writes Courts (in the builder's city, each with an IANA `timeZone`) and fake Players' profiles once; they are never refreshed. It also creates the Demo Player user (no email) and its `players` row.
- **World template**: a hand-written TS fixture next to the seed script, about 100 rows max, with fixed row IDs. Check-ins as "N min ago" (a few active within the last 60 min, most ended, over about 3 days); Pickup Games as day offset plus local clock time in the Court's time zone (past, on now, upcoming within 14 days); Joins listed per game with `spotsTaken` derived; fake Players' Achievements computed from template counts with the catalogue code, dated by the triggering action.
- **World refresh**: runs when the Demo Player's prefs `lastRefreshAt` is older than 1h, checked in the "Try demo" action and in the real sign-in callback. Deletes template rows and every non-template Join on seeded games (real Players' included), then recreates the template with `createRows` (100 rows/request) and `$createdAt` relative to now. Not `upsertRows` (keeps old `$createdAt`). Real Players' own games and Check-ins are never touched. `deleteRows` by query passes `Query.limit(100)`. A concurrent second refresh fails on duplicate IDs and is handled by the failure rule.
- **Demo Player reset**, on every "Try demo": delete their Check-ins, Joins (decrementing `spotsTaken` on surviving games), hosted games and Joins on them, and Achievements; restore profile fields, `hideCheckIns = false`, delete the uploaded photo. Starting state: 9 ended Check-ins at 2 Courts, Joins on past seeded games (≥1, <10), First Bucket and Next Up earned, 0 hosted. Fake location is a third seeded Court not yet visited, so one Check-in there earns Regular and Court Hopper, and hosting earns Shot Caller.
- **Sessions**: `users.deleteSessions(DEMO_USER_ID)` then `users.createSession`; set the session cookie. Concurrent demo visitors log each other out (accepted).
- **Failure**: refresh or reset errors are logged and sign-in continues.
- No Appwrite Functions and no cron.

### Navigation

- Signed out: landing page. Signed in: bottom tabs Courts / Feed / Profile.
- Courts tab: Nearby list by default, List/Map toggle. Row tap and pin tap open the Court page.
- Real Players use device GPS; the Demo Player uses the fake location.

## Testing Decisions

- **Runner**: Vitest 5 (follow `node_modules/next/dist/docs/app/guides/testing/vitest.md`; it requires Node ≥ 24.15). Node environment for core tests; no jsdom needed.
- **One seam: Courtly core.** Tests call core's public operations with a viewer, `now` and inputs, and assert on returned results and on later reads through core (e.g. after `joinGame`, `courtPage` shows the Player on the roster and `feedPage` shows the Join). Never assert on which SDK calls were made or on internal helpers.
- **In-memory Appwrite fakes**: fakes of only the TablesDB, Users and Storage methods core uses. They interpret the `Query` JSON core sends (equal, notEqual, lessThan, greaterThan, or, distanceLessThan, orderDesc, limit, cursor), enforce unique indexes, honour `$createdAt` passed on create, implement bounded increment/decrement and transactions (all-or-nothing), and throw the same error types and codes as `node-appwrite` (e.g. 409 on unique violation, the documented code for a bound failure). The fakes are test infrastructure, written once in the foundation slice and extended as slices need more methods.
- **What to cover**: Check-in distance/accuracy and Demo exemption, one active Check-in, 2h expiry via `now`, hide toggle visibility in feed, profile and Court page; game creation limits and time zone conversion; Join full / already joined / started / cancelled; leave and cancel rules; feed merge, order, pagination and Cancelled badge; every Achievement threshold, no double award, retroactive award; world refresh staleness and output; Demo Player reset producing the exact starting state; `project_paused` handling.
- **Not tested automatically**: UI components (Vitest can't render async Server Components), the map, geolocation in the browser, real Appwrite behaviour. Each UI slice is checked by hand in a browser at phone width. No Playwright in the MVP.
- **Prior art**: none; the repo has no tests yet. The foundation slice sets the pattern.
- Run typecheck and single test files often, the full suite at the end of each slice.

## Out of Scope

- Game tracking (scores, stats), teams.
- AI-powered coaching.
- Native mobile apps and PWA.
- Following Players or Courts; city scoping of the feed.
- Court Suggestions and admin approval; all Courts are seeded.
- Notifications (reminders, cancellation notices).
- Live feed updates (Realtime or polling).
- Public feed preview for signed-out visitors.
- Moderation and reporting tooling.
- 18+ age gate.
- Self-serve account deletion.
- Pickup Game editing, waitlists, Host handover, overlap checks, end-time field.
- Custom domain, staging project, Appwrite Functions, cron.
- Browser end-to-end tests.

## Further Notes

- The builder must open the project in the Appwrite Console at least every 7 days, or it pauses; paused for 90 days means deletion, recoverable from `appwrite.config.json` plus the seed.
- Appwrite facts come from docs and server source (2.7.x), not tested on live Cloud. Unconfirmed: whether queries need extra indexes, the exact error code for a bounded increment failing inside a transaction, the exact quota error code. The foundation slice should check these against the live project and align the fakes.
- Quota: world refresh is about 200 writes; abuse worst case about 144K writes/month (cap 250K).
- Research notes: branches `research/appwrite-capability-fit`, `research/appwrite-free-portfolio`, `research/ui-map-stack-fit`. UI prototype: branch `prototype/core-loop-ux` (variant B won).
- Suggested first slice (for `/to-tickets`): foundation with shadcn init and fixes, Appwrite clients, `appwrite.config.json`, core skeleton with injected services, Vitest and the in-memory fakes, `ensurePlayer`, and the paused page.
