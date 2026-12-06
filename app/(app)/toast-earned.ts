import { toast } from "sonner";
import type { Achievement } from "@/lib/core";

/** One toast per Achievement an action earned. */
export function toastEarned(earned: Achievement[] = []) {
  for (const a of earned) toast.success(`Achievement earned: ${a.name}`, { description: a.description });
}
