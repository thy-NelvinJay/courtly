# 17: Check in and Check out from the Court row

**What to build:** a Player taps Check in on a Court row and appears as here now; at their current Court the button reads Check out. Rows show "N here now" with avatars.

**Blocked by:** 16

**Status:** ready-for-agent

- [ ] Server accepts only distance ≤ 200m and reported accuracy ≤ 200m; errors `too-far` and `location-imprecise` ("Location too imprecise, try again"); Demo Player exempt; coordinates never stored
- [ ] One active Check-in: a new one sets `endsAt = now` on the old, then creates a row with `endsAt = now + 2h` and `hidden` copied from `players.hideCheckIns`
- [ ] Check out sets `endsAt = now`; "here now" = `endsAt > now`
- [ ] Button disabled while submitting; disabled with an enable-location hint when permission is denied
- [ ] Core tests cover distance/accuracy, Demo exemption, one active Check-in, expiry via `now`, check-out
