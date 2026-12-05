# How does the demo stay fresh and isolated between visitors?

Type: grilling
Status: open
Blocked by: 02, 03, 05

## Question

How do seeded Check-ins, Pickup Games and Activity stay current (Check-ins expire after ~2h) within Appwrite Free (2 Functions, none used yet: data model needs no Check-in cleanup; cron ≥60 min; Functions don't run while paused): scheduled Function, refresh triggered on demo sign-in, or seed timestamps computed relative to now? How are a visitor's Demo Player actions reset so the next visitor doesn't inherit them, and how are Demo Player sessions handled (`users.createSession` accumulates, `account.*` evicts the oldest)? The reset must restore the Demo Player's Achievement starting state set in "Which Achievements ship in the MVP, and what triggers each?".
