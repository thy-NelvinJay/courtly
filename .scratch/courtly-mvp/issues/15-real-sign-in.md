# 15: Real sign-in

**What to build:** a visitor signs in with Google or an email magic link, gets a `players` row on first sign-in, and can sign out.

**Blocked by:** 12

**Status:** ready-for-agent

- [ ] Google OAuth server-side flow with callback setting the session cookie
- [ ] Magic link sent via the admin client; link callback sets the session cookie
- [ ] `ensurePlayer` creates the `players` row on first sign-in; `displayName` from Google name or email local part; email never stored
- [ ] Sign out deletes the current session and returns to the landing page (works for the Demo Player too)
- [ ] Works on localhost and production; preview deploys show only "Try demo"
- [ ] Core tests cover `ensurePlayer` (first time vs returning)
- [ ] Hand-check ticket 16's real-Player location path at phone width: permission prompt, "Finding your location…", list re-sorted by distance after allowing, the "Location is off" hint after denying
