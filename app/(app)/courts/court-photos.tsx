"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/** Stock placeholders in public/courts (see CREDITS.md), not photos of the Courts themselves. */
const PHOTOS = 7;
const PER_COURT = 3;
const HOVER_STEP_MS = 1500;

/** Three photos per Court, picked from its ID so a Court always shows the same ones. */
export function photosOf(courtId: string) {
  let hash = 0;
  for (const ch of courtId) hash = (hash * 31 + ch.charCodeAt(0)) | 0;
  const start = Math.abs(hash) % PHOTOS;
  return Array.from({ length: PER_COURT }, (_, i) => `/courts/court-${((start + i) % PHOTOS) + 1}.jpg`);
}

/**
 * A Court's photos: swipe on a phone; on a desktop they advance while the mouse is over the
 * Court's row or tile. Decorative, so hidden from screen readers; the row's link names the Court.
 */
export function CourtPhotos({ courtId, className }: { courtId: string; className?: string }) {
  const photos = photosOf(courtId);
  const strip = useRef<HTMLDivElement>(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const el = strip.current;
    const tile = el?.closest("li");
    if (!el || !tile || !matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const go = () => {
      const next = (Math.round(el.scrollLeft / el.clientWidth) + 1) % photos.length;
      el.scrollTo({ left: next * el.clientWidth, behavior: "smooth" });
    };
    const start = () => {
      go(); // move at once, so the hover visibly does something
      timer = setInterval(go, HOVER_STEP_MS);
    };
    const stop = () => clearInterval(timer);
    tile.addEventListener("mouseenter", start);
    tile.addEventListener("mouseleave", stop);
    return () => {
      stop();
      tile.removeEventListener("mouseenter", start);
      tile.removeEventListener("mouseleave", stop);
    };
  }, [photos.length]);

  return (
    // `relative` lifts it above the row link's full-row overlay, so a swipe reaches it; a tap still opens the Court.
    <div aria-hidden className={cn("relative overflow-hidden bg-muted", className)}>
      <div
        ref={strip}
        onScroll={(e) => setShown(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="flex h-full snap-x snap-mandatory overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {photos.map((src) => (
          <div key={src} className="relative h-full w-full shrink-0 snap-start">
            <Image src={src} alt="" fill sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw" className="object-cover" />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-2 flex justify-center gap-1.5">
        {photos.map((src, i) => (
          <span
            key={src}
            className={cn("size-1.5 rounded-full bg-white shadow transition-opacity duration-200", i === shown ? "opacity-100" : "opacity-50")}
          />
        ))}
      </div>
    </div>
  );
}
