# 23: Achievements

**What to build:** Players earn the six catalogue Achievements automatically, see a toast for each, see them in the feed, and see the full catalogue with progress on profiles.

**Blocked by:** 22

**Status:** ready-for-agent

- [ ] Catalogue is a code constant (keys, names, descriptions, criteria per spec)
- [ ] Evaluated after Check-in, Join and Pickup Game creation against full-history counts (`listRows` `total`; distinct Courts via up to 3 `notEqual` probes); already-earned skipped; unique index prevents doubles; never revoked
- [ ] Actions return newly earned Achievements; one Sonner toast per Achievement
- [ ] Achievement Activity added to feed and profile Activity
- [ ] Profile catalogue: earned with date, unearned greyed with progress like "7/10 Check-ins"
- [ ] Core tests cover every threshold, Host's Join counting, cancelled-game Joins counting, retroactive award, no double award
