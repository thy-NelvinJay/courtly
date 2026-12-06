# 18: Court page

**What to build:** tapping a Court row opens its page: attributes, Here now (named Players plus "+N hidden"), and a sticky Check in / Check out button.

**Blocked by:** 17

**Status:** resolved

- [x] Counts all active Check-ins; names only those with `hidden = false`, plus the viewer's own
- [x] Sticky button reuses the Check in / Check out action
- [x] Core tests cover the hidden count and naming rules
- [x] Hand-check at phone width (no browser in the agent session): tapping a row opens the Court page; Check in / Check out from the bottom button flips it and the Here now list; the bottom bar stays just above the tabs; "← Courts" returns to the list

## Comments

2026-12-06: core gained `courtPage(viewer, courtId, now)`, returning `{ court, usesDeviceLocation }` or null for an unknown or malformed Court ID. Both it and `courtsOverview` give each Court `HereNow`: `hereNow` (distinct Players, hidden ones included), `named` (Players with `hidden = false`, plus the viewer), `hiddenCount` (the rest) and `checkedIn`. `NearbyCourt.avatars` became `named`.

UI: `/courts/[courtId]` shows the name, address, hoops and indoor/outdoor, "N here now" with each named Player (the viewer marked "(you)") and "+N hidden", and a bottom bar reusing `CheckIn`, fixed just above the tabs. The whole row links to the page; its Check in button sits above the link. Initials avatars moved to `components/avatar.tsx` for ticket 14 to extend. An unknown Court shows the not-found page with status 200, since the check runs after streaming starts (Next.js adds `noindex`).

The bottom tabs now sit in a Suspense boundary: under Cache Components, `usePathname()` suspends on routes with dynamic params and failed the build. The fallback shows the tabs with none active.

Verified: `next build` + `next start` with a demo session against the live project rendered the Court page with "1 here now", "Demo Player (you)" and Check out, the 10 row links, and the not-found page for an unknown ID (cleaned up afterwards).

2026-12-06: hand-check passed (reported by the builder).
