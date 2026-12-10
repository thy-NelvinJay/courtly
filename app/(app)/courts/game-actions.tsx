"use client";

import { useState, useTransition } from "react";
import { cancelGame, joinGame, leaveGame } from "@/app/actions";
import { Button } from "@/components/ui/button";
import type { Game, GameError, GameResult } from "@/lib/core";
import { toastEarned } from "../toast-earned";

const ERRORS: Record<GameError, string> = {
  "game-full": "Game full",
  "already-joined": "You've already joined",
  "game-started": "This Pickup Game has started",
  "game-cancelled": "This Pickup Game was cancelled",
  "not-host": "Only the Host can cancel",
  "host-cannot-leave": "The Host can't leave, only cancel",
  "invalid-input": "This Pickup Game no longer exists",
};

/**
 * Join a Pickup Game, or Leave / Cancel it on the Court page. `inline` (a Court row) offers Join
 * only and shows "Joined" or "Hosting" instead. Nothing once it has started or been cancelled.
 */
export function GameActions({ game, inline = false }: { game: Game; inline?: boolean }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string>();
  if (game.cancelled || game.state === "on-now") return null;

  const run = (change: (gameId: string) => Promise<GameResult>) =>
    startTransition(async () => {
      const result = await change(game.id);
      setError("error" in result ? ERRORS[result.error] : undefined);
      if ("ok" in result) toastEarned(result.earned);
    });
  const label = (text: string) => <span className="text-sm text-muted-foreground">{text}</span>;

  let action;
  if (game.hosting)
    action = inline
      ? label("Hosting")
      : (
          // Destructive, so quiet: a small text button under the label rather than a big red one.
          <>
            {label("Hosting")}
            <Button
              variant="ghost"
              size="xs"
              className="text-destructive hover:text-destructive"
              disabled={pending}
              onClick={() => {
                if (confirm("Cancel this Pickup Game for everyone?")) run(cancelGame);
              }}
            >
              {pending ? "Cancelling…" : "Cancel game"}
            </Button>
          </>
        );
  else if (game.joined)
    action = inline
      ? label("Joined")
      : (
          <Button variant="outline" disabled={pending} onClick={() => run(leaveGame)}>
            {pending ? "Leaving…" : "Leave"}
          </Button>
        );
  else if (game.spotsTaken >= game.maxPlayers) action = label("Game full");
  else
    action = (
      <Button className={inline ? "h-10 px-4" : undefined} disabled={pending} onClick={() => run(joinGame)}>
        {pending ? "Joining…" : "Join"}
      </Button>
    );

  return (
    // `relative` keeps it above a Court row's full-row link.
    <div className="relative flex shrink-0 flex-col items-end gap-1">
      {action}
      {/* Always mounted so screen readers announce new errors. */}
      <p role="status" className="text-xs text-destructive empty:hidden">
        {error}
      </p>
    </div>
  );
}
