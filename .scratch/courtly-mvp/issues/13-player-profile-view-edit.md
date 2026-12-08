# 13: Player profile view and edit

**What to build:** a Player opens the Profile tab, edits display name, position, self-rated skill and home Court, and can open any other Player's profile.

**Blocked by:** 12

**Status:** resolved

- [x] Profile tab shows the viewer's own profile with an edit form
- [x] Position and skill limited to the spec's enums; home Court picked from seeded Courts; display name required, trimmed, length-bounded (hand-written validation)
- [x] Other Players' profiles reachable by ID and read-only
- [x] Core tests cover update validation and profile read
- [x] Hand-check at phone width (no browser in the agent session): edit and save the profile on the Profile tab (the summary updates, clearing a select clears it on the live project); open another Player from the feed, a Court's here-now list and a roster; opening your own ID lands on the Profile tab

## Comments

2026-12-08, implementation:

- Core: `profile(viewer, playerId)` returns the profile, the Achievement catalogue and the first page of Activity in one read, as ticket 23 left for this ticket; `playerAchievements` is gone, `playerActivity` stays for "Load more". `updateProfile(viewer, input)` returns `invalid-input` for a blank or over-64-character display name (the column size), a position or skill outside the enums, or an unknown home Court; empty selects clear the column. `homeCourtChoices()` lists Courts by name for the picker.
- Other Players' profiles are at `/players/[playerId]`, so the Profile tab isn't highlighted for someone else; your own ID redirects to `/profile`. Player names in Activity, here-now and rosters link there.
- The in-memory fake now drops `undefined` values the way the SDK's JSON body does, so a clear written as `undefined` (a no-op on live Appwrite) fails the tests.
- No `now` argument: nothing on the profile depends on the clock yet.

2026-12-08: hand-check passed. Resolved.
