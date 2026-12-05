# 17: Check in and Check out from the Court row

**What to build:** a Player taps Check in on a Court row and appears as here now; at their current Court the button reads Check out. Rows show "N here now" with avatars.

**Blocked by:** 16

**Status:** resolved

- [x] Server accepts only distance ≤ 200m and reported accuracy ≤ 200m; errors `too-far` and `location-imprecise` ("Location too imprecise, try again"); Demo Player exempt; coordinates never stored
- [x] One active Check-in: a new one sets `endsAt = now` on the old, then creates a row with `endsAt = now + 2h` and `hidden` copied from `players.hideCheckIns`
- [x] Check out sets `endsAt = now`; "here now" = `endsAt > now`
- [x] Button disabled while submitting; disabled with an enable-location hint when permission is denied
- [x] Core tests cover distance/accuracy, Demo exemption, one active Check-in, expiry via `now`, check-out
- [x] Hand-check at phone width (no browser in the agent session): Try demo, tap Check in, row flips to Check out with "1 here now" and the avatar, tap Check out; as a real Player, the permission prompt, a too-far or imprecise message, and the disabled button with "Allow location access to Check in" after denying

## Comments

2026-12-06: core gained `checkIn(viewer, courtId, reading, now)` (`reading` = `{ lat, lng, accuracy }`, optional for the Demo Player) returning `{ ok: true }` or `{ error: "too-far" | "location-imprecise" | "invalid-input" }` (unknown or malformed Court ID), and `checkOut(viewer, now)`. `courtsOverview` now takes `now` and each Court carries `hereNow` (all running Check-ins, hidden ones too), `avatars` (Players not hiding their Check-ins, plus the viewer) and `checkedIn` (the viewer's). Accuracy is checked before distance; a missing, off-Earth, negative-accuracy or NaN reading is `location-imprecise`. Checking in again at the Court where the Player is already Checked in (stale tab, hand-made request) succeeds without writing, so a Check-in never runs past 2h. The fake gained `updateRow`.

UI: each Court row shows up to 3 initials avatars (photos come in ticket 14) and "N here now" beside the button. Real Players get a fresh high-accuracy GPS fix on tap (no cache); the button is disabled while locating and submitting, and disabled with a hint when the Permissions API reports location denied (or a tap finds it denied). The actions call `refresh()`.

Verified against the live project with a script through core: Check in, here now with avatar, Check in elsewhere ends the first, unknown and malformed Court IDs give `invalid-input`, a far real Player gets `too-far`, Check out clears it, all without new indexes on `checkIns`. `next build` + `next start` with a demo session rendered the row's "1 here now", avatar and Check out (cleaned up afterwards).

Note for ticket 18: reuse `CheckIn` from `app/(app)/courts/check-in.tsx`; core's naming rule (`hidden = false` or the viewer) already lives in `courtsOverview`.

2026-12-06: hand-checks passed (reported by the builder).
