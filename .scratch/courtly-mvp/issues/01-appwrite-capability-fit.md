# Does Appwrite cover the Courtly MVP, and how?

Type: research
Status: resolved
Blocked by:

## Question

Using current Appwrite docs, how does Appwrite (Cloud vs self-hosted) support: Google OAuth + email magic link; server-side sessions with Next.js 16 App Router; proximity queries (nearby Courts, Check-in within ~200m); auto-expiring Check-ins (scheduled Functions or equivalent); per-document permissions for signed-in-only visibility and hidden Check-ins; realtime for the feed; file storage for profile photos; and Cloud free-tier limits relevant to a one-city pilot? Flag any gap that forces a workaround.

## Answer

Appwrite (Cloud 2.7.2 / self-hosted 2.7.5; "tables"/"rows" replace "collections"/"documents") covers the MVP, with two workarounds and a paid plan for the live pilot. Full findings with sources: branch `research/appwrite-capability-fit` (commit 30731c4), file `research/appwrite-capability-fit.md`.

- **Google OAuth, email magic link**: native, server-side flows. Free Cloud has no custom SMTP (Appwrite-branded emails).
- **SSR sessions with Next 16**: native, documented (admin + per-request session client). `cookies()` async, `proxy` replaces `middleware`; repo has `cacheComponents: true`, so session reads need `<Suspense>` or `use cache: private`.
- **Nearby Courts / 200m Check-in**: native geo queries (`Query.distanceLessThan`). No distance sort (sort in app). Device location is not verifiable by Appwrite: the 200m check must run server-side (Server Action); Players must not create Check-in rows directly.
- **Check-in expiry**: workaround. No row TTL; store `expiresAt`, filter on it, clean up with a scheduled Function (Free: ≥60 min interval, up to 5 min late).
- **Signed-in-only / hidden Check-ins**: native row security with `Role.users()` / `Role.label()`; keep anonymous auth off (`Role.users()` includes anonymous). A label could carry the 18+ gate. Hiding fits on the Activity row.
- **Realtime feed**: native but browser connects as guest under the httpOnly server-cookie pattern. Needs a custom Appwrite domain, a server-minted JWT (≤1h), or polling.
- **Profile photos**: Storage or Avatars; no image transforms on Free (resize client-side); private images need cookie/token/proxy.
- **Free tier**: too tight for a live pilot (500K row-reads/month, ~300 active Players ≈ 3×; pauses after 1 week idle; 2 Functions, 1 bucket, no backups). Plan on Pro ($25/mo).
- **Unconfirmed**: custom Appwrite domain on Free; whether cached reads count toward quota; rate limits on magic links sent from one server IP.
