import type { Player } from "@/lib/core";
import { cn } from "@/lib/utils";

/** A Player's initial in a circle (photos come in ticket 14). Hidden from screen readers: callers show or announce the name. */
export function Avatar({ player, className }: { player: Player; className?: string }) {
  return (
    <span
      aria-hidden
      title={player.displayName}
      className={cn(
        "flex size-7 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-foreground",
        className,
      )}
    >
      {[...player.displayName.trim()][0]?.toUpperCase()}
    </span>
  );
}
