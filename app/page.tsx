import Link from "next/link";
import { signInWithGoogle, tryDemo } from "./actions";
import { MagicLinkForm } from "./magic-link-form";
import { SubmitButton } from "./submit-button";

// Appwrite accepts sign-in return URLs only on localhost and production, so previews offer the demo only.
const realSignIn = process.env.VERCEL_ENV !== "preview";

export default function Landing() {
  return (
    <main className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center gap-8 p-6">
      <div className="space-y-3">
        <h1 className="text-4xl font-semibold tracking-tight">Courtly</h1>
        <p className="text-lg text-muted-foreground">
          Find a basketball Court, see who&apos;s there and what Pickup Game is on, then Check in or
          Join.
        </p>
      </div>
      <form action={tryDemo} className="space-y-2">
        <SubmitButton pendingLabel="Starting demo…">Try demo</SubmitButton>
        <p className="text-center text-sm text-muted-foreground">
          No sign-up: you play as a shared Demo Player in Bacolod.
        </p>
      </form>
      {realSignIn && (
        <div className="space-y-3">
          <p className="text-center text-sm text-muted-foreground">Or sign in as yourself</p>
          <form action={signInWithGoogle}>
            <SubmitButton variant="outline" pendingLabel="Opening Google…">
              Continue with Google
            </SubmitButton>
          </form>
          <MagicLinkForm />
        </div>
      )}
      <Link href="/privacy" className="text-center text-sm text-muted-foreground underline">
        Privacy
      </Link>
    </main>
  );
}
