/**
 * The Courtly mark: a map pin whose head is a ball. The same drawing as app/icon.svg, which the
 * PNG and ICO icons are rendered from; change them together.
 */
export function PinMark({ className }: { className?: string }) {
  return (
    <svg viewBox="14 9 36 50" className={className} aria-hidden>
      <path d="M32 58s-17-16-17-31a17 17 0 0 1 34 0c0 15-17 31-17 31z" fill="#f97316" />
      <circle cx="32" cy="27" r="9" fill="#fff" />
      <path
        d="M32 18v18M23 27h18M26 20.5c3 4 3 9 0 13M38 20.5c-3 4-3 9 0 13"
        fill="none"
        stroke="#f97316"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}
