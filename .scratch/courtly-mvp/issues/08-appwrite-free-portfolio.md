# How does a portfolio stay live on Appwrite Free?

Type: research
Status: resolved
Blocked by:

## Question

On Appwrite Cloud Free today: what exactly triggers the inactivity pause (what counts as activity: console logins, API calls, scheduled Function runs?), what a visitor sees when paused and how it resumes; whether Free allows a custom domain on the Appwrite endpoint; whether cached reads count toward the 500K monthly row-read quota; rate limits on magic links and on server-side calls from one host IP; and whether email/password or server-created sessions can back a shared demo account.

## Answer

Full findings with sources: branch `research/appwrite-free-portfolio` (commit 9977f34), file `research/appwrite-free-portfolio.md`. Read against Appwrite 2.7.2 source; not tested on a live project.

- **Inactivity pause**: only Console development activity counts; API/SDK calls, visitor traffic and (inferred) scheduled Functions do not. The signal fires when the project is opened in the Console (6-day cooldown), so someone must open the project at least every 7 days. Paused: all API calls return `403 project_paused` (sign-in and Realtime break). Resume is manual (Console "Restore project"). Paused 90 days: project deleted.
- **Custom API domain on Free**: yes, 1 apex domain per Free organization, subdomains allowed (e.g. app on `courtly.example`, Appwrite on `api.courtly.example`). Requires an owned domain; `*.vercel.app` won't do.
- **Quota**: cached reads (`listRows` ttl hits) count like misses; only caching outside Appwrite (Next.js `use cache`) saves quota. At the limit, Free freezes until next cycle (no overage).
- **Rate limits**: API-key calls bypass most limits, including `createMagicURLToken` and all reads/writes. Without a key, the 60/hour per-IP magic-link limit is shared with every Cloud project on the same Vercel IP, so always send via the admin client.
- **Demo Player**: possible without passwords: Server Action calls `users.createSession(DEMO_USER_ID)` (or `users.createToken` then `account.createSession`) with the API key; works with Email/Password disabled. Session limit default 10, max 100: `account.*` routes evict the oldest (logs out earlier visitors); `users.createSession` doesn't evict, so sessions accumulate. Give the Demo Player no email to avoid session-alert emails.
- **Unsettled**: full list of Console actions that count as activity; exact quota error code.
