# 22: Activity feed

**What to build:** the Feed tab shows Check-ins, Pickup Games created and Joins newest first, 20 per page with "Load more"; profiles show the same Player's recent Activity.

**Blocked by:** 21

**Status:** ready-for-agent

- [ ] Derived at read time: per-type queries with `$createdAt` < cursor, merged, 20 kept, cursor = 20th item's time; designed so Achievement Activity (ticket 23) is one more query
- [ ] Joins only with `isHost = false`; leaving removes the Activity
- [ ] Hidden rule: feed `or(hidden = false, playerId = viewer)`; others' profile `hidden = false`
- [ ] "Cancelled" badge from `games.cancelled`
- [ ] Referenced Players and games batch-fetched per page; Courts cached with `use cache` and a long `cacheLife`
- [ ] Check in, Check out, create, Join, leave and cancel revalidate so own actions appear immediately; pull-to-refresh works
- [ ] Core tests cover merge, order, pagination boundary, hidden rule, badge
