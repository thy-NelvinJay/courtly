# 24: Hide Check-ins toggle

**What to build:** a Player turns on "hide my Check-ins" on their profile; their Check-ins vanish from others' feeds and profile views, and they appear only as "+N hidden" on Court pages, while still seeing their own.

**Blocked by:** 22

**Status:** ready-for-agent

- [ ] Toggle updates `players.hideCheckIns` and bulk-updates `hidden` on all the Player's Check-ins
- [ ] Achievement Activity unaffected
- [ ] Core tests cover toggling on and off across feed, profile and Court page
