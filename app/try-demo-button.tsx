"use client";

import { useFormStatus } from "react-dom";
import { Button } from "@/components/ui/button";

export function TryDemoButton() {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" disabled={pending}>
      {pending ? "Starting demo…" : "Try demo"}
    </Button>
  );
}
