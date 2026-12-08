import type { Player } from "@/lib/core";
import { cn } from "@/lib/utils";

/** A Player's photo, or their initial in a circle without one. Hidden from screen readers: callers show or announce the name. */
export function Avatar({ player, className }: { player: Player; className?: string }) {
  const circle = cn(
    "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground",
    className,
  );
  if (player.photoUrl)
    return (
      // eslint-disable-next-line @next/next/no-img-element -- straight from Appwrite's view URL: no proxy, no Next image optimisation
      <img src={player.photoUrl} alt="" aria-hidden title={player.displayName} loading="lazy" className={cn(circle, "object-cover")} />
    );
  return (
    <span aria-hidden title={player.displayName} className={circle}>
      {[...player.displayName.trim()][0]?.toUpperCase()}
    </span>
  );
}
