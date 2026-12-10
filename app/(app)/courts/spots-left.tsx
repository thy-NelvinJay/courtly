import { cn } from "@/lib/utils";

/** "7 spots left", in amber once 2 or fewer remain; nothing when full (the action says "Game full"). */
export function SpotsLeft({ game }: { game: { spotsTaken: number; maxPlayers: number } }) {
  const left = game.maxPlayers - game.spotsTaken;
  if (left <= 0) return null;
  return (
    <span className={cn("tabular-nums", left <= 2 ? "font-medium text-amber-600 dark:text-amber-400" : "text-muted-foreground")}>
      {left} {left === 1 ? "spot" : "spots"} left
    </span>
  );
}
