# Where does the Next.js app run, and how does the browser reach Appwrite Free?

Type: grilling
Status: resolved
Blocked by: 01, 08

## Question

Appwrite Cloud Free is decided. Where is the Next.js app hosted? Buy a domain so Appwrite sits on a custom subdomain (session cookies reach Realtime and private images), or skip the domain and use server-minted JWTs or polling? How is the project kept from pausing (a weekly Console visit is the only known signal; paused 90 days means deletion), and is that acceptable for a portfolio link? See "Does Appwrite cover the Courtly MVP, and how?" and "How does a portfolio stay live on Appwrite Free?".

## Answer

Resolved 2026-12-05 (grilling). Facts behind it: "Does Appwrite cover the Courtly MVP, and how?", "How does a portfolio stay live on Appwrite Free?", plus a hosting fact-check (Appwrite/Vercel docs and source, not tested live).

- **App host**: Vercel Hobby (personal, non-commercial portfolio is allowed), on the default `*.vercel.app` hostname; no domain bought. Functions pinned to `sin1` via `vercel.json` `"regions": ["sin1"]`. Appwrite Sites rejected: it pauses with the project and shares the Free execution quota.
- **Appwrite**: Cloud Free, region **SGP** (builder in the Philippines; region is fixed at creation, changing means migrating to a new project). One project serves local dev (`.env.local`) and production; no staging project.
- **Browser to Appwrite**: server-only. All Appwrite calls run in Next.js (SSR session cookie on the app domain plus API-key admin client). No Realtime (ruled out in "What exactly does the Activity feed show, and to whom?"), so no custom domain and no server-minted JWTs. Adding a domain later only changes the endpoint env var and the platform hostname.
- **Keep-alive**: the builder opens the project in the Appwrite Console at least weekly (recurring calendar reminder). Pro and scripted Console logins rejected. If it does pause, the app catches `403 project_paused` and renders a "Demo is asleep" page that makes no Appwrite calls (link to repo/screenshots).
- **Rebuildable project**: schema, permissions, bucket and Functions live in `appwrite.config.json`, applied with `appwrite push all`; a seed script fills data. A deleted project (paused 90 days) is recreated from the repo. Caveat: removing or retyping a column in the config can drop data on push.
- **Profile photos**: the single bucket is public-read (`read("any")`, file security off), with no client create permission. Upload: client resizes to about 512px JPEG; a Server Action validates type and size, uploads with the admin client, and deletes the previous photo (keeps under the 1MB Server Action default and the 4.5MB Vercel body cap). Display: plain `<img>` on the file `view` URL; no proxy, no Vercel image optimisation. Anyone holding a URL can see that photo (accepted).
- **Platforms** (Free: 3): exact hostnames only, `localhost` plus the production `*.vercel.app` host; third slot spare. Wildcard `*.vercel.app` rejected: it would let OAuth/magic-link tokens redirect to any Vercel app. Preview deploys therefore support only the Demo Player sign-in (server-side, no redirect); Google and magic link work in local and production only.
- **Scheduling budget** for later tickets: 2 Appwrite Functions (cron at most hourly) plus Vercel Hobby cron (at most daily, ±59 min).
