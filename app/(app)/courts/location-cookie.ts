// Device location for sorting Courts: written by the browser, read by the Courts page; never stored.
export const LOCATION_COOKIE = "courtly-location";

/** Location unavailable: not coordinates, so the page sorts by name but knows not to wait. */
export const LOCATION_OFF = "off";

/** "lat,lng" to 4 decimals (about 11 m), so GPS jitter doesn't refresh the page on every visit. */
export const toLocationCookie = (lat: number, lng: number) => `${lat.toFixed(4)},${lng.toFixed(4)}`;

/** Core ignores coordinates that are not on Earth, so a garbled cookie just means "unknown". */
export function fromLocationCookie(value: string | undefined) {
  if (!value) return undefined;
  const [lat, lng] = value.split(",").map(Number);
  return { lat, lng };
}
