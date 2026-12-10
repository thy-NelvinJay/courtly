# 24: Hide Check-ins toggle

**What to build:** a Player turns on "hide my Check-ins" on their profile; their Check-ins vanish from others' feeds and profile views, and they appear only as "+N hidden" on Court pages, while still seeing their own.

**Blocked by:** 22

**Status:** resolved

- [x] Toggle updates `players.hideCheckIns` and bulk-updates `hidden` on all the Player's Check-ins
- [x] Achievement Activity unaffected
- [x] Core tests cover toggling on and off across feed, profile and Court page
- [x] Hand-check on the live project at phone width: as a real Player, Check in, then open Edit profile on the Profile tab and press "Hide my Check-ins". As another Player (or the Demo Player), your Check-ins are gone from the feed and your profile, and the Court page shows "+1 hidden" instead of your name; your First Bucket Achievement still shows. You still see your own Check-ins. Press "Show my Check-ins" and they are back everywhere

## Comments

2026-12-10, implementation:

- Core: `setHideCheckIns(viewer, hide)` writes `players.hideCheckIns` first, so a Check-in made meanwhile copies the new value, then runs bulk `updateRows` on the Player's Check-ins whose `hidden` differs, 100 per request, until a request updates fewer than 100. A failure part-way is put right by toggling again. `profile()` now returns `hideCheckIns`.
- UI: the toggle is a button below the profile form under "Edit profile", with a line saying who sees the Player's Check-ins. It saves on press (its own Server Action, `setHideCheckIns`, bound to the new value), separate from "Save profile".
- The read side was already in place from earlier tickets: Check-ins copy the flag into `hidden`, and the hidden rule applies in the feed, profiles and Court pages. The tests' stand-in that set the flag through the fake is gone; they use the core toggle now.
- Unverified on the live project: that bulk `updateRows` honours `Query.limit`, as `deleteRows` does. The hand-check has too few Check-ins to show it; only the fake covers over 100.

2026-12-10: hand-check passed, with the Demo Player hiding (no GPS needed to Check in) and a real Player watching. Resolved.
