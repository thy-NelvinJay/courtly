import { ArrowRight, CalendarClock, MapPin, Trophy } from "lucide-react";
import type { Viewport } from "next";
import type { CSSProperties } from "react";
import Image from "next/image";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { PinMark } from "@/components/logo";
import { cn } from "@/lib/utils";
import { signInWithGoogle, tryDemo } from "./actions";
import { CourtVideo } from "./court-video";
import { MagicLinkForm } from "./magic-link-form";
import { SubmitButton } from "./submit-button";

// Appwrite accepts sign-in return URLs only on localhost and production, so previews offer the demo only.
const realSignIn = process.env.VERCEL_ENV !== "preview";

// A one-time entrance, by importance: the title leads, the sign-in panel follows, then the
// features and the Court preview, each gap shorter than the last. Under reduced motion it all
// just fades in together.
const ENTER =
  "motion-safe:animate-[rise_var(--dur)_cubic-bezier(0.23,1,0.32,1)_var(--delay)_both] motion-reduce:animate-[fade_200ms_ease_both]";
const enter = (delay: number, rise: number, dur: number) => ({
  className: ENTER,
  style: { "--delay": `${delay}ms`, "--rise": `${rise}px`, "--dur": `${dur}ms` } as CSSProperties,
});

const FEATURES = [
  { Icon: MapPin, colour: "bg-green-600", title: "See who's on court", text: "Players check in when they arrive." },
  { Icon: CalendarClock, colour: "bg-orange-500", title: "Join a Pickup Game", text: "Or host one and fill the spots." },
  { Icon: Trophy, colour: "bg-amber-500", title: "Earn Achievements", text: "For checking in, joining and hosting." },
];
const FEATURE_DELAYS = [180, 220, 250];

// The landing page opens on dark video, so the browser chrome goes dark with it.
export const viewport: Viewport = { themeColor: "#0a0a0a" };

export default function Landing() {
  const title = enter(0, 16, 600);
  const panel = enter(100, 10, 500);
  const preview = enter(280, 10, 500);
  return (
    <main className="relative isolate flex flex-1 flex-col text-white">
      <CourtVideo />
      <div className="mx-auto grid w-full max-w-5xl flex-1 gap-10 pt-[22svh] pr-[max(1.5rem,env(safe-area-inset-right))] pb-10 pl-[max(1.5rem,env(safe-area-inset-left))] md:grid-cols-[1fr_24rem] md:content-center md:gap-x-16 md:gap-y-8 md:pr-[max(2.5rem,env(safe-area-inset-right))] md:pl-[max(2.5rem,env(safe-area-inset-left))] md:py-16">
        <div className={cn("md:col-start-1 md:row-start-1", title.className)} style={title.style}>
          <h1 className="flex items-center gap-[0.14em] text-6xl font-semibold tracking-tight md:text-7xl">
            <PinMark className="h-[0.95em] w-auto" />
            Courtly
          </h1>
          <p className="mt-2 text-lg text-white/80 md:text-xl">Pickup basketball, without the guesswork.</p>
        </div>
        {/* Phones read top to bottom, so the sign-in panel comes right after the title; wide screens put it in its own column. */}
        <section
          aria-label="Get started"
          className={cn("space-y-6 rounded-2xl md:col-start-2 md:row-span-3 md:row-start-1 md:self-center bg-background/95 p-6 text-foreground shadow-2xl backdrop-blur", panel.className)}
          style={panel.style}
        >
          <form action={tryDemo} className="space-y-2">
            <SubmitButton pendingLabel="Starting demo…" className="h-12 text-base">
              Try the demo
              <ArrowRight aria-hidden />
            </SubmitButton>
            <p className="text-center text-sm text-muted-foreground">No sign-up: you play as a shared Demo Player in Bacolod.</p>
          </form>
          {realSignIn && (
            <div className="space-y-3">
              <p className="flex items-center gap-3 text-xs text-muted-foreground">
                <span className="h-px flex-1 bg-border" />
                or sign in as yourself
                <span className="h-px flex-1 bg-border" />
              </p>
              <form action={signInWithGoogle}>
                <SubmitButton variant="outline" pendingLabel="Opening Google…">
                  <GoogleLogo />
                  Continue with Google
                </SubmitButton>
              </form>
              <MagicLinkForm />
            </div>
          )}
          <footer className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-sm text-muted-foreground">
            <Link href="/privacy" className="underline-offset-2 hover:underline">
              Privacy
            </Link>
            <span aria-hidden>·</span>
            <a href="https://github.com/thy-NelvinJay/courtly" className="inline-flex items-center gap-1 underline-offset-2 hover:underline">
              <GitHubMark />
              GitHub
            </a>
            <span aria-hidden>·</span>
            <span>Built with Next.js and Appwrite</span>
          </footer>
        </section>
        <ul className="space-y-4 md:col-start-1 md:row-start-2">
          {FEATURES.map(({ Icon, colour, title, text }, i) => {
            const row = enter(FEATURE_DELAYS[i], 6, 450);
            return (
              <li key={title} className={cn("flex items-center gap-3", row.className)} style={row.style}>
                <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-full shadow-lg", colour)}>
                  <Icon className="size-5" aria-hidden />
                </span>
                <span>
                  <span className="block font-medium">{title}</span>
                  <span className="block text-sm text-white/70">{text}</span>
                </span>
              </li>
            );
          })}
        </ul>
        <div className={cn("max-w-xs md:col-start-1 md:row-start-3 md:-rotate-2", preview.className)} style={preview.style}>
          <CourtPreview />
        </div>
      </div>
    </main>
  );
}

/** A Court tile as the app draws one, with made-up Players: a picture of the product, not live data. */
function CourtPreview() {
  const players = ["Marco", "Jessa", "Kyle", "Bea"].map((name) => ({ id: name, displayName: name, photoUrl: null }));
  return (
    <div aria-hidden className="overflow-hidden rounded-xl bg-background text-foreground shadow-2xl ring-1 ring-white/10">
      <div className="relative h-28">
        <Image src="/courts/court-5.jpg" alt="" fill sizes="384px" className="object-cover" />
      </div>
      <div className="space-y-2 p-4 text-sm">
        <div className="flex items-baseline justify-between gap-2">
          <p className="font-semibold">USLS Coliseum</p>
          <p className="text-xs text-muted-foreground tabular-nums">1.6 km</p>
        </div>
        <div className="flex items-center gap-2">
          <span className="size-2 rounded-full bg-green-600" />
          <span className="flex -space-x-1.5">
            {players.map((p) => (
              <Avatar key={p.id} player={p} className="size-6 border-2 border-background text-[10px]" />
            ))}
          </span>
          <span>4 here now</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-md bg-orange-50 px-1.5 py-0.5 text-xs font-medium text-orange-700">
          <CalendarClock className="size-3.5" />
          Today 6:00 PM · 3 spots left
        </span>
      </div>
    </div>
  );
}

/** Google's "G", in its own colours, as Google's sign-in branding asks. */
function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z" />
      <path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z" />
      <path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z" />
    </svg>
  );
}

/** GitHub's mark (Octicons), in the text colour. */
function GitHubMark() {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" className="size-3.5" aria-hidden>
      <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0016 8c0-4.42-3.58-8-8-8z" />
    </svg>
  );
}
