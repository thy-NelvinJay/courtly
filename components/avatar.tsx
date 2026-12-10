import type { Player } from "@/lib/core";
import { cn } from "@/lib/utils";

/** Initials' colours, picked from the Player's ID so each Player keeps theirs even after a rename. */
const COLOURS = [
  "bg-red-100 text-red-800",
  "bg-orange-100 text-orange-800",
  "bg-amber-100 text-amber-800",
  "bg-lime-100 text-lime-800",
  "bg-emerald-100 text-emerald-800",
  "bg-cyan-100 text-cyan-800",
  "bg-blue-100 text-blue-800",
  "bg-violet-100 text-violet-800",
  "bg-pink-100 text-pink-800",
];

function colourOf(playerId: string) {
  let hash = 0;
  for (const ch of playerId) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  return COLOURS[Math.abs(hash) % COLOURS.length];
}

/** A Player's photo, or their initial in a circle without one. Hidden from screen readers: callers show or announce the name. */
export function Avatar({ player, className }: { player: Player; className?: string }) {
  const circle = cn(
    "flex size-7 shrink-0 items-center justify-center rounded-full text-xs font-medium",
    className,
  );
  if (player.photoUrl)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- straight from Appwrite's view URL: no proxy, no Next image optimisation
      <img src={player.photoUrl} alt="" aria-hidden title={player.displayName} loading="lazy" className={cn(circle, "bg-muted object-cover")} />
    );
  return (
    <span aria-hidden title={player.displayName} className={cn(colourOf(player.id), circle)}>
      {[...player.displayName.trim()][0]?.toUpperCase()}
    </span>
  );
}
