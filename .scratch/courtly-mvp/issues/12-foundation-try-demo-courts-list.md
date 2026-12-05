# 12: Foundation: Try demo, then Courts list

**What to build:** a visitor opens the app, sees the landing page, taps "Try demo" and lands on the signed-in shell (bottom tabs Courts / Feed / Profile) showing a plain list of seeded Courts. This lays the stack and the single test seam (Courtly core) every later ticket builds on. Spec: "Stack", "Architecture", "Data model", "Testing Decisions".

**Blocked by:** 11

**Status:** resolved

- [x] shadcn/ui initialised with Base UI primitives; Geist font variable set to `--font-sans`; `.dark` class dark mode
- [x] `appwrite.config.json` defines all six tables, columns and indexes from the spec plus the public-read bucket; applied with `appwrite push all`
- [x] Seed script writes the Courts from ticket 11 and creates the Demo Player user (no email) with its `players` row
- [x] Courtly core module, server-only, with admin SDK services and logger injected; Server Actions/Components stay thin and pass viewer and `now`
- [x] Vitest 5 configured with a `test` script; in-memory TablesDB / Users fakes that interpret `Query` JSON, enforce unique indexes and throw `node-appwrite`-shaped errors; first core tests green
- [x] Landing page with "Try demo"; the action calls `users.deleteSessions` then `users.createSession` for the Demo Player and sets the httpOnly session cookie
- [x] Signed-out visitors cannot reach signed-in pages
- [x] Any Appwrite `403 project_paused` renders a "Demo is asleep" page that makes no Appwrite calls
- [x] Public `/privacy` page (signed-out reachable, no Appwrite calls): what Courtly stores (display name, photo, position, skill, home Court, Check-ins without GPS coordinates, Joins, Achievements), that email is not stored, sign-in via Google / magic link. Linked from the Google OAuth consent screen
- [x] `vercel.json` pins `sin1`; `engines.node` is `26.x`; production deploy works and "Try demo" works there

## Comments

2026-12-05: built on `planning/courtly-mvp`. Verified locally with `next build` + `next start` against the live project: Try demo sets the httpOnly cookie and lists the 10 seeded Courts; a second Try demo signs out the first visitor; signed-out `/courts` redirects to `/` without leaking Court data. Paused handling: core tests cover recognising `project_paused`; the `redirect("/asleep")` in `lib/courtly.ts` is untested and unverified live (the project can't be paused on demand). Signed-out and paused redirects inside `<Suspense>` arrive as client-side redirects after a 200 static shell (heading and tabs only, no data). Production deploy done 2026-12-05 (merged to `main`): Try demo on `courtlybuckets.vercel.app` sets the session cookie and lists the seeded Courts.

Notes for later tickets:
- Tests use Vitest globals; never `import ... from "vitest"` (Windows lowercase-drive cwd loads a second Vitest instance).
- Core imports use `.ts` extensions so `npm run seed` runs on plain Node 26.
- `startDemo` takes no `now` yet; ticket 25 adds it for the staleness check.
- Not checked live (spec Further Notes): whether queries need extra indexes, and the quota error code. The bounded-increment error code is ticket 21's job.
- `/asleep` links to the GitHub repo only (no screenshots exist yet); the link is dead if the repo is private.
- The in-memory fake reads columns and unique indexes from `appwrite.config.json`; it applies Appwrite's default page size of 25.

