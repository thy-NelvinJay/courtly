"use client";

import Image from "next/image";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { cn } from "@/lib/utils";

const REDUCED_MOTION = "(prefers-reduced-motion: reduce)";
const PORTRAIT = "(orientation: portrait)";

/** Clips per screen shape, played in turn; each is cropped to fill the screen. */
const CLIPS = {
  portrait: ["/5274900-hd_720_1366_25fps.mp4", "/12148230_720_1280_30fps.mp4"],
  landscape: ["/10397834-hd_1366_720_25fps.mp4", "/19570050-hd_1280_720_24fps.mp4"],
};
const CLIP_SECONDS = 8; // a visit is short, so move on before a long clip ends
const CROSSFADE_MS = 700;

function onQueryChange(onChange: () => void) {
  const queries = [matchMedia(REDUCED_MOTION), matchMedia(PORTRAIT)];
  for (const q of queries) q.addEventListener("change", onChange);
  return () => queries.forEach((q) => q.removeEventListener("change", onChange));
}

// Video only where it's welcome: not under reduced motion, not with Data Saver on.
function clipsWanted() {
  const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
  if (matchMedia(REDUCED_MOTION).matches || saveData) return null;
  return matchMedia(PORTRAIT).matches ? "portrait" : "landscape";
}

/**
 * The landing page's backdrop: a still of a court at once, then basketball clips fading in over it,
 * one after another. Decorative, so hidden from screen readers.
 */
export function CourtVideo() {
  const shape = useSyncExternalStore(onQueryChange, clipsWanted, () => null);
  return (
    // lvh: as tall as the screen gets, so it doesn't resize as a phone's URL bar slides away.
    <div aria-hidden className="fixed inset-x-0 top-0 -z-10 h-lvh bg-neutral-900">
      <Image src="/courts/court-4.jpg" alt="" fill preload sizes="100vw" className="object-cover" />
      {shape && <Clips key={shape} clips={CLIPS[shape]} />}
      <div className="absolute inset-0 bg-linear-to-b from-black/50 via-black/60 to-black/85" />
    </div>
  );
}

/** Plays `clips` in a loop, crossfading each into the next; only the next one loads ahead. */
function Clips({ clips }: { clips: string[] }) {
  const [shown, setShown] = useState(0);
  const [started, setStarted] = useState(false);
  const videos = useRef<(HTMLVideoElement | null)[]>([]);
  // Moves on from clip `from` only, so a second timeupdate before the re-render can't skip one.
  const advance = (from: number) => setShown((i) => (i === from ? (i + 1) % clips.length : i));

  useEffect(() => {
    const now = videos.current[shown];
    if (!now) return;
    now.currentTime = 0;
    now.play().catch(() => {}); // autoplay refused: the still stays
    // Stop the others once they have faded out.
    const settle = setTimeout(() => videos.current.forEach((v, i) => i !== shown && v?.pause()), CROSSFADE_MS);
    return () => clearTimeout(settle);
  }, [shown]);

  return clips.map((src, i) => (
    <video
      key={src}
      ref={(el) => {
        videos.current[i] = el;
      }}
      src={src}
      muted
      playsInline
      // The first clip loads at once; the next only once one is playing, to spare mobile data.
      preload={i === shown || (started && i === (shown + 1) % clips.length) ? "auto" : "none"}
      onPlaying={() => i === shown && setStarted(true)}
      onTimeUpdate={(e) => e.currentTarget.currentTime >= CLIP_SECONDS && advance(i)}
      onEnded={() => advance(i)}
      style={{ transitionDuration: `${CROSSFADE_MS}ms` }}
      className={cn("absolute inset-0 size-full object-cover transition-opacity ease-in-out", !(started && i === shown) && "opacity-0")}
    />
  ));
}
