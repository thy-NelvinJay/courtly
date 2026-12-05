import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export const metadata = { title: "Sign-in failed · Courtly" };

export default function SignInFailed() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Sign-in didn&apos;t work</h1>
      <p className="text-muted-foreground">
        The link may have expired or already been used, or Google sign-in was cancelled. Try again.
      </p>
      <Link href="/" className={buttonVariants()}>
        Back to sign-in
      </Link>
    </main>
  );
}
