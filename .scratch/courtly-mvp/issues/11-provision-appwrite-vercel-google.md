# 11: Provision Appwrite, Vercel and Google OAuth

**What to build:** the external accounts and inputs every other ticket needs. The builder does this by hand (consider `/wizard`). Spec: `.scratch/courtly-mvp/spec.md`.

**Blocked by:** None (can start immediately)

**Status:** resolved

- [x] Appwrite Cloud Free project created in region SGP
- [x] API key created with the scopes for tables, users, sessions, storage; stored in `.env.local` and Vercel env vars, never committed
- [x] Vercel Hobby project linked to the repo; production `*.vercel.app` hostname known
- [x] Appwrite platforms: exactly `localhost` and the production `*.vercel.app` hostname (no wildcard)
- [x] Google OAuth client created and the provider enabled in Appwrite; magic link (email token) enabled; anonymous auth and Email/Password off
- [x] Appwrite CLI logged in locally so `appwrite push all` works
- [x] Seed Court list supplied (about 8–12 Courts in the builder's city): name, address, coordinates, hoops, indoor/outdoor, IANA time zone
- [x] Recurring weekly calendar reminder to open the project in the Appwrite Console

## Comments

Done 2026-12-05. Production host `courtlybuckets.vercel.app`; Google consent screen published (privacy link `/privacy`, built in 12). Seed Courts: `.scratch/courtly-mvp/seed-courts.csv`, 10 Bacolod Courts geocoded via OpenStreetMap Nominatim (coordinates at landmark/barangay level; names, hoops and indoor/outdoor are estimates, not surveyed). Suggested demo setup: visited Courts USLS Coliseum + Mandalagan Barangay Court, fake location at Estefania Covered Court. Weekly Console reminder: not confirmed by builder.
