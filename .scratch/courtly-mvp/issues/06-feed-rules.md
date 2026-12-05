# What exactly does the Activity feed show, and to whom?

Type: grilling
Status: resolved
Blocked by: 05

## Question

Which Activity types appear, how are hidden Check-ins and cancelled Pickup Games represented, what ordering applies, and must it feel live (new Activity appears without refresh) or is pull-to-refresh enough?

## Answer

Settled by grilling, 2026-12-05.

- **Types**: exactly four: Check-in, Pickup Game created, Joined, Achievement earned. No Activity for cancellations or profile edits. Creating a game yields only "created" (no separate "joined" for the Host).
- **Hidden Check-ins**: one profile toggle. When on, the Player's Check-ins (past and future) vanish from others' feed and from their profile as others see it; the Player still sees their own. On Court pages they count toward "N here now" but are not named. Storage: data model ticket.
- **Cancelled Pickup Games**: existing "created"/"joined" Activity stays, shown with a "Cancelled" badge derived from the game's current status. No new Activity.
- **Ordering**: newest first by when the action happened (not game start time). 20 per page, "Load more", no age cutoff.
- **Live updates**: none. Fresh on load/navigation, native pull-to-refresh, own actions shown immediately. No polling, no Realtime.
- **Audience**: signed-in Players only (including the Demo Player). Signed-out visitors see a landing page with sign-in and "Try demo"; no public feed preview.
- **Surfaces**: global feed page plus "recent Activity" on Player profiles, same rules. No Court-page Activity list; Court page shows who's here now and upcoming Pickup Games.
