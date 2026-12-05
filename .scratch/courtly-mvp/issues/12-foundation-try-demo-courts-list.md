# 12: Foundation: Try demo, then Courts list

**What to build:** a visitor opens the app, sees the landing page, taps "Try demo" and lands on the signed-in shell (bottom tabs Courts / Feed / Profile) showing a plain list of seeded Courts. This lays the stack and the single test seam (Courtly core) every later ticket builds on. Spec: "Stack", "Architecture", "Data model", "Testing Decisions".

**Blocked by:** 11

**Status:** ready-for-agent

- [ ] shadcn/ui initialised with Base UI primitives; Geist font variable set to `--font-sans`; `.dark` class dark mode
- [ ] `appwrite.config.json` defines all six tables, columns and indexes from the spec plus the public-read bucket; applied with `appwrite push all`
- [ ] Seed script writes the Courts from ticket 11 and creates the Demo Player user (no email) with its `players` row
- [ ] Courtly core module, server-only, with admin SDK services and logger injected; Server Actions/Components stay thin and pass viewer and `now`
- [ ] Vitest 5 configured with a `test` script; in-memory TablesDB / Users fakes that interpret `Query` JSON, enforce unique indexes and throw `node-appwrite`-shaped errors; first core tests green
- [ ] Landing page with "Try demo"; the action calls `users.deleteSessions` then `users.createSession` for the Demo Player and sets the httpOnly session cookie
- [ ] Signed-out visitors cannot reach signed-in pages
- [ ] Any Appwrite `403 project_paused` renders a "Demo is asleep" page that makes no Appwrite calls
- [ ] Public `/privacy` page (signed-out reachable, no Appwrite calls): what Courtly stores (display name, photo, position, skill, home Court, Check-ins without GPS coordinates, Joins, Achievements), that email is not stored, sign-in via Google / magic link. Linked from the Google OAuth consent screen
- [ ] `vercel.json` pins `sin1`; `engines.node` is `26.x`; production deploy works and "Try demo" works there
