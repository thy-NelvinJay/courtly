"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { useState, useTransition } from "react";
import { cancelGame, joinGame, leaveGame } from "@/app/actions";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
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
            <CancelDialog pending={pending} onConfirm={() => run(cancelGame)} />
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

/** "Cancel game" and its confirm dialog; the dialog scales in from slightly smaller, centred, and leaves faster than it arrives. */
function CancelDialog({ pending, onConfirm }: { pending: boolean; onConfirm: () => void }) {
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger
        className={cn(buttonVariants({ variant: "ghost", size: "xs" }), "text-destructive hover:text-destructive")}
        disabled={pending}
      >
        {pending ? "Cancelling…" : "Cancel game"}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 min-h-dvh bg-black/40 transition-opacity duration-200 ease-out data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:opacity-0 supports-[-webkit-touch-callout:none]:absolute" />
        <AlertDialog.Popup className="fixed top-1/2 left-1/2 w-sm max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 rounded-xl border bg-background p-5 shadow-lg transition-[scale,opacity] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] data-ending-style:scale-[0.97] data-ending-style:opacity-0 data-ending-style:duration-150 data-starting-style:scale-[0.95] data-starting-style:opacity-0 motion-reduce:data-ending-style:scale-100 motion-reduce:data-starting-style:scale-100">
          <AlertDialog.Title className="text-base font-semibold">Cancel this Pickup Game?</AlertDialog.Title>
          <AlertDialog.Description className="mt-1 text-sm text-muted-foreground">
            It&apos;s called off for everyone who joined. You can&apos;t undo this.
          </AlertDialog.Description>
          <div className="mt-5 flex justify-end gap-2">
            <AlertDialog.Close className={cn(buttonVariants({ variant: "outline" }), "h-10 px-4")}>Keep it</AlertDialog.Close>
            <AlertDialog.Close
              className={cn(buttonVariants(), "h-10 bg-destructive px-4 text-white hover:bg-destructive/90")}
              onClick={onConfirm}
            >
              Cancel game
            </AlertDialog.Close>
          </div>
        </AlertDialog.Popup>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
