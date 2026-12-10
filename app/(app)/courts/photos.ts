// Not in court-photos.tsx: a "use client" module's functions can't be called from Server Components.

/** Stock placeholders in public/courts (see CREDITS.md), not photos of the Courts themselves. */
const PHOTOS = 7;
const PER_COURT = 3;

/** Three photos per Court, picked from its ID so a Court always shows the same ones. */
export function photosOf(courtId: string) {
  let hash = 0;
  for (const ch of courtId) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  const start = Math.abs(hash) % PHOTOS;
  return Array.from({ length: PER_COURT }, (_, i) => `/courts/court-${((start + i) % PHOTOS) + 1}.jpg`);
}
