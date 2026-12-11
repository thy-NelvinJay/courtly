# Design rules

Rules learned from the owner's corrections. Each has its why; *inferred* means the owner did not give one and has not confirmed it.

## Surfaces

- **Every screen has a visual anchor: a photo or coloured banner at the top (Court photos via `photosOf`), people as `Avatar` (overlapping stacks when several), state as colour (green-500 live, orange-500 upcoming), facts as chips, Lucide icons on actions. Never ship a screen that is only text lines and default borders.**
  Why: five screens built that way (Map, Feed, Profile, Landing, Court page) were rejected as boring until they had these.
  <!-- 2026-12-10: "it looks so boring", "to not look boring", "kasi ang boring", "ang boring pa din" -->
- **Court imagery always uses the stock photos in `public/courts` via `photosOf()`, never a generated colour block or initial as a stand-in.**
  Why (*inferred*): a colour block reads as a placeholder; a photo makes the app look real.
  <!-- 2026-12-10: "just add stock photos" -->

## Color

- **The brand accent is `orange-500` (#f97316): the logo mark and the one most important action of a screen (e.g. Check in on the Court page). Other buttons keep the neutral `default` variant.**
  Why: the owner chose an orange accent for the brand.
  <!-- 2026-12-10: "Logo for Courtly, orange accent" -->

## Spacing & layout

- **On md+ screens, maps and tile grids break out of the `max-w-md` column (2–3 column grid). Text pages stay narrow.**
  Why (*inferred*): a phone-width column on a desktop wastes the screen and looks unfinished.
  <!-- 2026-12-10: "palawakin ito sa widescreen", "in wide screen" -->
- **A list placed under other content (e.g. Recent Activity on a profile) shows the first 5 with "Show more"; the full list lives on its own tab.**
  Why (*inferred*): 20 entries under the Achievements made the profile too long.
  <!-- 2026-12-10: "paikliin yung recent activities" -->
- **On phones, the primary action comes right after the page title in DOM order; feature lists and previews come after it.**
  Why (*inferred*): on the Landing the CTA sat below the fold on a phone.
  <!-- 2026-12-10: "ganito yung istura sa phone" -->

## Interaction

- **Confirming a destructive action always uses Base UI `AlertDialog` (pattern: `CancelDialog` in `app/(app)/courts/game-actions.tsx`), never `window.confirm()`.** Enforced by ESLint `no-alert`.
  Why (*inferred*): the browser's confirm can't be styled and breaks the app's look.
  <!-- 2026-12-10: "yung cancel game wlang modal" -->

## Media

- **Every file in `public/` is 1 MB or less before commit (video: 8 s or shorter, no audio, H.264 CRF 28, `+faststart`). Never commit originals.** Enforced by `public-assets.test.ts`.
  Why: git history keeps a big file forever.
  <!-- 2026-12-10: "permanente?" then "pakicompress nga" -->
