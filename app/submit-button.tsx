"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

/** A form's submit button, disabled and relabelled while the form's action runs. */
export function SubmitButton({
  children,
  pending: pendingLabel,
  variant,
}: {
  children: React.ReactNode;
  pending: string;
  variant?: "default" | "outline";
}) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" variant={variant} className="w-full" disabled={pending}>
      {pending ? pendingLabel : children}
    </Button>
  );
}
