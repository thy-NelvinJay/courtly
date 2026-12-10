"use client";

import { useActionState, useRef } from "react";
import { toast } from "sonner";
import { createGame, type CreateGameState } from "@/app/actions";
import { SubmitButton } from "@/app/submit-button";
import { Input } from "@/components/ui/input";
import { toastEarned } from "../../toast-earned";

/** Date and time are the Court's local time; `minDate` and `maxDate` bound the date picker to the next 14 days. */
export function CreateGameForm({
  courtId,
  timeZone,
  minDate,
  maxDate,
  defaultDate,
  defaultTime,
}: {
  courtId: string;
  timeZone: string;
  minDate: string;
  maxDate: string;
  /** Prefilled start, Court-local: the next full hour. */
  defaultDate: string;
  defaultTime: string;
}) {
  const ref = useRef<HTMLFormElement>(null);
  const [state, action] = useActionState(async (previous: CreateGameState, form: FormData) => {
    const result = await createGame(previous, form);
    if (result && "ok" in result) {
      toast.success("Pickup Game created");
      toastEarned(result.earned);
      ref.current?.closest("details")?.removeAttribute("open"); // the new game shows in the list above
    }
    return result;
  }, null);
  return (
    <form ref={ref} action={action} className="mt-3 space-y-3">
      <input type="hidden" name="courtId" value={courtId} />
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-sm">
          <span>Date</span>
          <Input type="date" name="date" required min={minDate} max={maxDate} defaultValue={defaultDate} />
        </label>
        <label className="space-y-1 text-sm">
          <span>Time</span>
          <Input type="time" name="time" required defaultValue={defaultTime} />
        </label>
      </div>
      <p className="text-xs text-muted-foreground">Court time ({timeZone})</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1 text-sm">
          <span>Max players</span>
          <Input type="number" name="maxPlayers" required min={2} max={20} defaultValue={10} />
        </label>
        <label className="space-y-1 text-sm">
          <span>Skill level</span>
          <select
            name="skillLevel"
            defaultValue=""
            className="h-8 w-full rounded-lg border border-input bg-transparent px-2 text-base md:text-sm"
          >
            <option value="">Any</option>
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </label>
      </div>
      {/* Always mounted so screen readers announce the result. */}
      <p role="status" className="text-sm empty:hidden">
        {state && "error" in state && (
          <span className="text-destructive">Pick a start within the next 14 days and 2–20 players.</span>
        )}
      </p>
      <SubmitButton pendingLabel="Creating…">Create Pickup Game</SubmitButton>
    </form>
  );
}
