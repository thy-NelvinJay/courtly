# 16: Nearby list

**What to build:** the Courts tab lists Courts sorted by distance from the Player, each row showing hoops, indoor/outdoor and distance.

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] Real Players use device GPS; the Demo Player uses a fake location at a configured seeded Court
- [ ] Location denied or unavailable: list still works (unsorted or by name), with a hint
- [ ] Distance computed and sorted in core (Appwrite has no distance sort)
- [ ] Core tests cover sorting and the no-location case
