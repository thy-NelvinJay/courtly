# 15: Real sign-in

**What to build:** a visitor signs in with Google or an email magic link, gets a `players` row on first sign-in, and can sign out.

**Blocked by:** 12

**Status:** resolved

- [x] Google OAuth server-side flow with callback setting the session cookie
- [x] Magic link sent via the admin client; link callback sets the session cookie
- [x] `ensurePlayer` creates the `players` row on first sign-in; `displayName` from Google name or email local part; email never stored
- [x] Sign out deletes the current session and returns to the landing page (works for the Demo Player too)
- [x] Works on localhost and production; preview deploys show only "Try demo"
- [x] Core tests cover `ensurePlayer` (first time vs returning)
- [x] Hand-check ticket 16's real-Player location path at phone width: permission prompt, "Finding your location…", list re-sorted by distance after allowing, the "Location is off" hint after denying

## Comments

2026-12-05: core gained `ensurePlayer`, `googleSignInUrl`, `sendMagicLink` (hand-written email check, `invalid-input`), `finishSignIn` (token to session plus `ensurePlayer`; used, expired, made-up or malformed tokens return null) and `signOut` (current session only). Both providers return to `/auth/callback`; failures land on `/auth/failed`. The landing page hides Google and magic link when `VERCEL_ENV` is `preview`. `Viewer.name` falls back to the email local part like `displayName`.

Verified locally (`next build` + `next start`, live project): the Google button redirects to Google's consent page with `localhost:3100/auth/callback` as the return URL; a real token (minted with `users.createToken` for the Demo Player) through `/auth/callback` sets the httpOnly secure cookie and lists Courts; reusing it, a made-up secret, missing params and a malformed `userId` all go to `/auth/failed`; Sign out clears the cookie, returns to `/` and the old session stops working.

Left for the builder (needs a Google account, an inbox and a phone):
- Google sign-in end to end, on localhost and production
- Magic link email end to end; the `displayName` shows the email local part
- A Vercel preview deploy shows only "Try demo"
- Ticket 16's location path (criterion below)

Review fixes: production sign-ins always return to `VERCEL_PROJECT_PRODUCTION_URL`, so deployment-URL aliases (not registered in Appwrite) still work; a simultaneous first sign-in no longer fails on the `players` 409; Appwrite rejecting an email returns `invalid-input`. The spec now lets the session client end its own session (sign out).

Note for ticket 13: `Viewer.name` is the account name (Google name or email local part), not the editable `displayName`; show the profile from the `players` row.

Known risks, accepted for the MVP:
- Login CSRF, both flows (one shared `/auth/callback`): someone can send a victim their own sign-in URL and sign the victim in as themselves. Magic links opened in another browser can't carry a state cookie, so neither flow checks `state`.
- Email link scanners (e.g. Outlook Safe Links) that open links can use up the single-use magic-link token; the Player then lands on `/auth/failed` and must request a new link. Fix if it bites: a confirm page with a POST button.
- Magic links go out via the API key, which skips Appwrite's per-IP limit, so the form can be used to send many emails to one address. Add a per-email cooldown if it's abused.

2026-12-06: hand-checks passed (reported by the builder).
