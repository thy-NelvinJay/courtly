# Courtly

A social platform for pickup basketball players: find a **Court**, see who's there and what **Pickup Game** is on, and join.

## Language

**Player**:
A signed-in person using Courtly.
_Avoid_: User, member, account

**Court**:
A single basketball location with one address (a park or gym); hoop count and indoor/outdoor are attributes of it, not separate Courts.
_Avoid_: Venue, location, hoop

**Check-in**:
A **Player**'s claim to be physically present at a **Court** right now; verified by proximity and ending by manual check-out, automatic expiry, or a new Check-in elsewhere. A Player has at most one at a time.
_Avoid_: Visit, presence

**Pickup Game**:
A scheduled game at a **Court** with a start time, max player count and optional skill level, created by its **Host**. No teams, no scores.
_Avoid_: Game, run, match, event

**Demo Player**:
A shared, pre-seeded **Player** that portfolio visitors use without signing up; exempt from **Check-in** proximity. Reset to the same starting state each time a visitor starts the demo, so visitors at the same moment share it.
_Avoid_: Guest, test user

**Host**:
The **Player** who created a **Pickup Game** and may cancel it; counts as its first **Join** and can leave only by cancelling.
_Avoid_: Organizer, owner

**Join**:
A **Player**'s commitment to attend a **Pickup Game**, taking one of its spots.
_Avoid_: Signup, registration

**Activity**:
A feed entry recording a **Check-in**, a **Pickup Game** created or joined, or an **Achievement** earned, visible to signed-in **Players**; a Player may hide their Check-in Activity from others.
_Avoid_: Post, event, update

**Achievement**:
A fixed, app-defined milestone automatically awarded once to a **Player** when counts of their **Check-ins**, **Joins** and hosted **Pickup Games** reach a threshold; never revoked.
_Avoid_: Badge, trophy, award
