"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { sendMagicLink } from "./actions";
import { SubmitButton } from "./submit-button";

export function MagicLinkForm() {
  const [state, action] = useActionState(sendMagicLink, null);
  if (state && "sent" in state)
    return (
      <p className="text-center text-sm" role="status">
        Check <span className="font-medium">{state.sent}</span> for a sign-in link. It works for 1 hour.
      </p>
    );
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="email" className="sr-only">
        Email
      </label>
      <Input
        id="email"
        name="email"
        type="email"
        required
        autoComplete="email"
        placeholder="you@example.com"
        aria-invalid={state ? true : undefined}
        aria-describedby={state ? "email-error" : undefined}
      />
      {state && (
        <p id="email-error" className="text-sm text-destructive">
          Enter a valid email address.
        </p>
      )}
      <SubmitButton variant="outline" pendingLabel="Sending link…">
        Email me a sign-in link
      </SubmitButton>
    </form>
  );
}
