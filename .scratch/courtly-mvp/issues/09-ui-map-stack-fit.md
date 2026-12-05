# Do shadcn/ui and MapLibre fit Next.js 16 + Tailwind 4, and which free tiles?

Type: research
Status: resolved
Blocked by:

## Question

Does current shadcn/ui support Tailwind 4 and Next.js 16 App Router (with `cacheComponents: true`), and what does setup change in this repo? Which MapLibre React integration works with React 19 / Next 16 client components, and which free, keyless tile source (style URL) has terms permitting a public portfolio site? Note any SSR gotchas (window access, dynamic import).

## Answer

Both fit. Verified by `shadcn init` + `next build`/`next start` on a throwaway copy of this repo. Full findings with sources: branch `research/ui-map-stack-fit` (commit b726608), file `research/ui-map-stack-fit.md`.

- **shadcn/ui** (CLI 4.24.1): detects Next 16 + Tailwind 4, builds with `cacheComponents: true`; no conflict with the `@tailwindcss/turbopack` loader. Init adds `components.json`, `lib/utils.ts`, `components/ui/button.tsx`, 6 deps, OKLCH `globals.css`. Two post-init fixes: set the Geist font variable to `--font-sans` in `app/layout.tsx` (otherwise serif fallback); dark mode becomes `.dark`-class based, so following system preference needs a class toggle. Primitive library (Base UI default, or Radix via `-b radix`) is chosen at init and can't be switched later.
- **Map**: `react-map-gl/maplibre` 8.1.3 + `maplibre-gl` 6.21; React 19 OK, no `ssr: false` needed. MapLibre v6 requires `setWorkerUrl(new URL(...))` (Turbopack emits the worker). Browser-only parts (geolocation "near me") can use Next 16.5's `use(browser())` inside `<Suspense>`.
- **Tiles**: OpenFreeMap `https://tiles.openfreemap.org/styles/liberty`: keyless, no limits, commercial use allowed, no SLA; attribution automatic. Fallback VersaTiles. Avoid `tile.openstreetmap.org` (best-effort, may block) and CARTO (API key required since 2026-09-29).
- **Unverified**: actual street tiles rendering in a real browser (headless showed style background and attribution only).
