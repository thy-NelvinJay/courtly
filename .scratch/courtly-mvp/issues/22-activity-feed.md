# 22: Activity feed

**What to build:** the Feed tab shows Check-ins, Pickup Games created and Joins newest first, 20 per page with "Load more"; profiles show the same Player's recent Activity.

**Blocked by:** 21

**Status:** resolved

- [x] Derived at read time: per-type queries with `$createdAt` < cursor, merged, 20 kept, cursor = 20th item's time; designed so Achievement Activity (ticket 23) is one more query
- [x] Joins only with `isHost = false`; leaving removes the Activity
- [x] Hidden rule: feed `or(hidden = false, playerId = viewer)`; others' profile `hidden = false`
- [x] "Cancelled" badge from `games.cancelled`
- [x] Referenced Players and games batch-fetched per page; Courts batch-fetched per page too, not cached (decided, see comments)
- [x] Check in, Check out, create, Join, leave and cancel revalidate so own actions appear immediately; pull-to-refresh works
- [x] Core tests cover merge, order, pagination boundary, hidden rule, badge
- [x] Hand-check at phone width (no browser in the agent session): the Feed tab, "Load more", the Cancelled badge, your own action showing right away, pull-to-refresh, Recent Activity on the Profile tab

## Comments

2026-12-06: decided with the builder:
- Courts referenced on a page are batch-fetched with one `equal('$id', ids)` query, like Players and Pickup Games, rather than all Courts cached with `use cache`. It costs one read per page, needs no cache plumbing, and can't go stale.
- Profile Activity: core has `playerActivity(viewer, playerId, cursor?)` with the hidden rule; the Profile tab shows the viewer's own Recent Activity, and other Players' profiles get it in ticket 13.
- "Load more" appends the next 20; pull-to-refresh is the phone browser's own pull-down reload.

2026-12-06: core gained `feedPage(viewer, cursor?)` and `playerActivity(viewer, playerId, cursor?)`, both returning `{ activities, nextCursor }`. Each kind (Check-ins, Pickup Games created, Joins with `isHost = false`) is one query, newest first with `$createdAt < cursor`, limit 21 so the extra row tells whether another page exists (exactly 20 gives no empty second page). Merged, the newest 20 are kept, and the cursor is the 20th one's `$createdAt`. Achievement Activity (ticket 23) is one more query in that list. An Activity whose Player, Court or Pickup Game no longer exists is skipped. Same-millisecond ties at a page edge can skip an Activity (`shortcut:` comment in core).

Activity times show in the Court's time zone, labelled, like Pickup Game starts: relative times ("5 minutes ago") need the clock during render, which the React purity lint rule rejects.

Own actions show immediately: the Feed and Profile pages are dynamic, and the router doesn't cache dynamic data (`staleTimes.dynamic` defaults to 0), so opening the tab after acting fetches fresh data. With Cache Components, a revisited tab stays mounted and keeps its React state, so the list resets its loaded pages whenever a new first page arrives (found in review; untested without a browser, part of the hand-check).

Live project: the feed and cursor queries work (about 250 ms per page). A cursor taken from the middle of a page returned exactly the older Activities, in order. A signed-in production render of `/feed` and `/profile` showed Check-ins, Joins, created Pickup Games and the Cancelled badge.

2026-12-06, review: Achievement Activity has no Court, so ticket 23 adds an `achievement` kind with its own fields (and a line in the list) alongside its query; the query-per-kind merge is unchanged.

2026-12-06: hand-check passed; merged to main. Resolved.
