# Courtly

Find a basketball Court, see who's there and what Pickup Game is on, and join.

Courtly is a social app for pickup basketball players. Find Courts near you on a map, check in when you get there, host or join Pickup Games, and earn Achievements as you play. A feed shows what other Players are up to.

## Try it

On the landing page, press **Try demo**. No sign-up is needed: you play as a shared Demo Player, and the demo resets each time someone starts it.

## Features

- **Courts map**: nearby Courts with photos, hoop count, and indoor or outdoor.
- **Check-in**: tell others you're at a Court. Courtly checks that you're close by, and the Check-in ends when you leave or after a while.
- **Pickup Games**: host a game with a start time, a player limit and an optional skill level, or take a spot in someone else's.
- **Feed and Achievements**: see Check-ins, games and milestones from other Players.
- **Profiles**: a photo and your Achievements. You can hide your Check-ins from other Players.

## Built with

- [Next.js](https://nextjs.org) 16 and React 19, deployed on [Vercel](https://vercel.com)
- [Appwrite](https://appwrite.io) for sign-in (Google or magic link), data and photo storage
- [MapLibre](https://maplibre.org) for the map
- Tailwind CSS, Base UI, Motion and Sonner for the interface
- Vitest for tests

Stock photos and videos are credited in [public/CREDITS.md](public/CREDITS.md).

## Run it locally

You need Node 26 and an Appwrite project. Create a `.env.local` file:

```bash
APPWRITE_ENDPOINT=https://<region>.cloud.appwrite.io/v1
APPWRITE_PROJECT_ID=<your project id>
APPWRITE_API_KEY=<a server API key>
```

Then run:

```bash
npm install
npm run seed   # adds the Courts, seeded Players and the Demo Player
npm run dev    # http://localhost:3000
npm test
```
