# What are the edge-case rules for Check-ins and Pickup Games?

Type: grilling
Status: resolved
Blocked by:

## Question

What happens when: a Player Checks in at a second Court while still Checked in; a Join hits a full Pickup Game; a Host leaves or deletes their account; a Pickup Game's start time passes; a Player Joins overlapping Pickup Games; GPS is denied or inaccurate; a Player un-Joins? Which of these produce Activity?

## Answer

Settled by grilling, 2026-12-05.

- **Second Court**: one active Check-in per Player; a new Check-in silently ends the old one. At the Court where the Player is already Checked in, the button reads "Check out".
- **Lifetime**: exactly 2h, no extension. Ending a Check-in (check-out or expiry) produces no Activity; the original Check-in Activity stays as history; the Court's "here now" list drops the Player.
- **GPS**: permission denied disables the Check-in button with an enable-location hint; the rest of the app works. Accept only when distance ≤ 200m and reported accuracy ≤ 200m, else reject with "Location too imprecise, try again". The Demo Player is exempt.
- **Start time passes**: Join, un-Join and cancel lock at start time. "On now" from start to start + 2h, then past (history only). No end-time field.
- **Host**: counts as the first Join (takes a spot, on the roster). Cannot un-Join; leaves only by cancelling. No handover.
- **Full game**: Join rejected with "Game full"; no waitlist; server guarantees no overbooking under races (mechanism: data model ticket).
- **Overlapping Joins**: allowed, no check.
- **Account deletion**: out of scope for the MVP.
- **Creation limits**: start in the future and ≤ 14 days ahead; max players 2–20 including the Host; no editing (cancel and recreate); skill level is informational, never gates Joins.
- **Time zone**: Pickup Game times shown in the Court's time zone, labelled.
- **Activity**: un-Join deletes that Player's "joined" Activity. Rejected Joins, start time passing, check-out and expiry produce no Activity. Cancelled-game representation: feed rules ticket.
