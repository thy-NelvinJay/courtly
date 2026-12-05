# Which Achievements ship in the MVP, and what triggers each?

Type: grilling
Status: resolved
Blocked by:

## Question

What is the exact fixed list of Achievements (name, description, criterion from Check-ins and Joins), are they one-time or tiered, and are they awarded retroactively?

## Answer

Settled by grilling, 2026-12-05.

**Catalogue** (one-time each, never revoked):

| Name | Description | Criterion |
|---|---|---|
| First Bucket | Checked in for the first time | Check-ins ≥ 1 |
| Regular | Checked in 10 times | Check-ins ≥ 10 |
| Court Hopper | Checked in at 3 different Courts | distinct Courts checked in at ≥ 3 |
| Next Up | Joined your first Pickup Game | Joins ≥ 1 |
| Run It Back | Joined 10 Pickup Games | Joins ≥ 10 |
| Shot Caller | Hosted your first Pickup Game | Pickup Games hosted ≥ 1 |

- **Inputs**: counts only, from four numbers: Check-ins, distinct Courts, Joins, Pickup Games hosted. No streaks, time-of-day or attendance.
- **Counting**: every Check-in counts (repeats at same Court included). Host's Join counts (first hosted game earns Next Up + Shot Caller). Joins on later-cancelled games count; un-Joined games don't.
- **Permanence**: never revoked, even if counts later drop.
- **Evaluation**: after every Check-in and Join, against full-history counts. Retroactive by design; no backfill job. Seeded Players earn via the same rule.
- **Hidden Check-ins**: still count; resulting Achievement Activity still shown to others.
- **Multiple at once**: one Activity and one toast per Achievement.
- **Feedback**: toast on earn plus feed Activity.
- **Profile**: full catalogue; earned with date, unearned greyed with progress (e.g. "7/10 Check-ins").
- **Demo Player**: earns like any Player. Each visit starts with First Bucket and Next Up earned, 9/10 Check-ins, 2/3 Courts, 0 hosted: a Check-in at a new Court earns Regular + Court Hopper; hosting earns Shot Caller. Reset mechanism: "How does the demo stay fresh and isolated between visitors?".
