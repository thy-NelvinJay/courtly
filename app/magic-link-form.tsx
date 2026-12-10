"use client";

import { Mail, MailCheck } from "lucide-react";
import { useActionState, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { sendMagicLink } from "./actions";
import { SubmitButton } from "./submit-button";

export function MagicLinkForm() {
  // "Use a different email" remounts the form, the one way to start useActionState over; the last email stays typed in.
  const [round, setRound] = useState(0);
  const [lastEmail, setLastEmail] = useState("");
  return (
    <EmailForm
      key={round}
      defaultEmail={lastEmail}
      onRetry={(email) => {
        setLastEmail(email);
        setRound((r) => r + 1);
      }}
    />
  );
}

function EmailForm({ defaultEmail, onRetry }: { defaultEmail: string; onRetry: (email: string) => void }) {
  const [state, action] = useActionState(sendMagicLink, null);
  if (state && "sent" in state)
    return (
      <div role="status" className="flex flex-col items-center gap-1.5 rounded-lg border bg-muted/40 p-4 text-center text-sm">
        <MailCheck className="size-6 text-green-600" aria-hidden />
        <p className="font-medium">Check your inbox</p>
        <p className="text-muted-foreground">
          We sent a sign-in link to <span className="font-medium break-all text-foreground">{state.sent}</span>. It works for 1 hour.
        </p>
        <Button variant="ghost" size="sm" onClick={() => onRetry(state.sent)}>
          Use a different email
        </Button>
      </div>
    );
  return (
    <form action={action} className="space-y-2">
      <label htmlFor="email" className="sr-only">
        Email
      </label>
      <div className="relative">
        <Mail className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@example.com"
          defaultValue={defaultEmail}
          className="pl-9"
          aria-invalid={state ? true : undefined}
          aria-describedby={state ? "email-error" : undefined}
        />
      </div>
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
