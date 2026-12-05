# Wayfinder map: Courtly MVP

Label: wayfinder:map

## Destination

A buildable MVP spec for Courtly: every decision needed to build Authentication, Player Profile, Court Directory, Court Check-ins, Activity Feed, Pickup Game creation, Joining Pickup Games and Achievements is made, ready to slice into one-agent-session build issues.

## Notes

- Domain: mobile-first responsive web app on the existing Next.js 16.5 + Tailwind 4 scaffold; no native app / PWA.
- Backend: Appwrite Cloud, Free plan (user's choice, 2026-12-05). Free limits shape design: 2 Functions, 1 bucket, cron ≥60 min, no custom SMTP, no image transforms; project pauses unless opened in the Console at least every 7 days (visitor traffic doesn't count).
- Purpose: portfolio project, not a live pilot (changed 2026-12-05). Viewers are recruiters/devs visiting briefly, not real Players at real Courts.
- Success: a portfolio viewer experiences the core loop in one short visit: find a Court, see who's there / what Pickup Game is on, Join or Check in. Feed and Achievements support it.
- Builder: solo dev + AI agents; final spec slices must fit one agent session.
- Vocabulary: `GLOSSARY.md`. Skills: grilling + domain-modeling for grilling tickets; research for research tickets.
- Read `node_modules/next/dist/docs/` before deciding anything Next.js-specific (see `AGENTS.md`).

### Settled while charting

- Court = one place with one address; hoops and indoor/outdoor are attributes.
- Check-in: GPS proximity (~200m), auto-expires ~2h, manual check-out.
- Pickup Game: Court, start time, max players, optional skill level; Join = commitment to attend, taking a spot; Host can cancel; no teams/scores.
- Auth: Google OAuth + email magic link, no passwords.
- Feed: one global feed, no following.
- Achievements: fixed list, auto-awarded from Check-ins and Joins.
- Profile: display name, photo, position, self-rated skill, home Court, Achievements, recent Activity.
- Privacy: Check-ins visible only to signed-in Players; Players can hide their Check-ins from the feed.
- Demo Player: a shared, pre-seeded account behind a "Try demo" button, alongside real sign-in.
- 200m GPS check applies to real Players; the Demo Player may Check in anywhere.
- Seed data: Courts in the user's own city plus fake Players, Pickup Games and Activity, refreshed periodically.
- All Courts are seeded; no Court Suggestions.
- UI: shadcn/ui on Tailwind 4 with Base UI primitives (user's choice, 2026-12-05; fixed at init).
- Court Directory has a map view using MapLibre with free OpenStreetMap-based tiles, no API key (prototype may still add or favour a list).

## Decisions so far

- [Does Appwrite cover the Courtly MVP, and how?](issues/01-appwrite-capability-fit.md): yes; native auth/SSR/geo/row security; workarounds for Check-in expiry (`expiresAt` + scheduled Function) and browser Realtime auth; 200m check server-side only; Free tier tight for a live pilot (project now portfolio on Free).
- [How does a portfolio stay live on Appwrite Free?](issues/08-appwrite-free-portfolio.md): pause prevented only by opening the project in the Console weekly; custom API subdomain allowed on Free (needs an owned domain); cached reads still count; API-key calls bypass rate limits; Demo Player sign-in works via `users.createSession` with no password.
- [Do shadcn/ui and MapLibre fit Next.js 16 + Tailwind 4, and which free tiles?](issues/09-ui-map-stack-fit.md): yes; shadcn builds with two post-init fixes (font variable, class-based dark mode); `react-map-gl/maplibre` + `maplibre-gl` 6 with `setWorkerUrl`; OpenFreeMap tiles.
- [What are the edge-case rules for Check-ins and Pickup Games?](issues/05-checkin-game-rules.md): one active Check-in (new one ends old), fixed 2h, GPS needs distance and accuracy ≤ 200m; Host is first Join, games lock at start, no waitlist/editing/overlap check; max 2–20, ≤14 days ahead, Court time zone; un-Join deletes its Activity, endings produce none.
- [What exactly does the Activity feed show, and to whom?](issues/06-feed-rules.md): four Activity types; hide toggle hides all own Check-ins from others (anonymous count on Court); cancelled games badged, no new Activity; newest first, 20/page; not live (no Realtime/polling); signed-in only; feed + profile only.
- [Which Achievements ship in the MVP, and what triggers each?](issues/03-achievement-catalogue.md): six one-time, never-revoked count Achievements (Check-ins, distinct Courts, Joins, hosted); checked after each action, retroactive; toast + Activity; profile shows full catalogue with progress; Demo Player starts one short of two.
- [Where does the Next.js app run, and how does the browser reach Appwrite Free?](issues/07-hosting-topology.md): Vercel Hobby `sin1` on `*.vercel.app` + Appwrite Free SGP, one project; server-only Appwrite access, no domain; weekly Console visit, "Demo is asleep" page on `project_paused`; project rebuilt from `appwrite.config.json` + seed; public-read photo bucket, uploads via Server Action; exact platform hostnames, previews demo-only.
- [What is the data model for the MVP on Appwrite?](issues/02-domain-data-model.md): six tables with plain ID refs, admin client only, no permissions; Activity derived at read time; Check-ins permanent with `endsAt` + `hidden` copy (no cleanup Function); overbooking via bounded `spotsTaken` increment in a transaction; Achievement counts on demand.
- [How should the core loop look and flow on a phone?](issues/04-core-loop-ux.md): Nearby list home with inline Check in + next-game Join (1 tap each); row opens Court page; map is a toggle; tabs Courts / Feed / Profile; Demo Player gets a fake location at a seeded Court.
- [How does the demo stay fresh and isolated between visitors?](issues/10-demo-freshness.md): no Function; lazy world refresh (>1h stale, on "Try demo" and real sign-in) rewrites a fixed ~100-row template via delete + `createRows`; Demo Player fully reset every "Try demo", sessions deleted then one created; errors logged, sign-in continues.

## Not yet specified

- Final spec assembly and slicing into build issues.

## Out of scope

- Game tracking (scores, stats).
- AI-powered coaching.
- Native mobile apps / PWA.
- Following Players or Courts.
- Court Suggestions and admin approval (portfolio: all Courts seeded).
- Notifications (game reminders, cancellation notices).
- Live feed updates (Realtime or polling; decided in [What exactly does the Activity feed show, and to whom?](issues/06-feed-rules.md)).
- Public feed preview for signed-out visitors (same ticket).
- Moderation and reporting tooling.
- 18+ age gate.
- City scoping of the feed (one global feed).
- Self-serve account deletion (portfolio has few real accounts; decided in [What are the edge-case rules for Check-ins and Pickup Games?](issues/05-checkin-game-rules.md)).
