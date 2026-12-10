"use client";

import { motion, useReducedMotion, type Variants } from "motion/react";
import { useState, type ReactNode } from "react";
import type { AchievementProgress } from "@/lib/core";
import { cn } from "@/lib/utils";
import { LocalDate } from "./local-time";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
// Children turn about their own middle, not the SVG's top-left.
const OWN_CENTRE = { transformBox: "fill-box", transformOrigin: "center" } as const;

/** Lucide's shapes, with the parts that move on hover or tap. Every motion ends where it began. */
const ICONS: Record<string, { svg?: Variants; parts: ReactNode }> = {
  // The pin drops in and lands.
  "first-bucket": {
    svg: { play: { y: [0, -5, 0, -1.5, 0], transition: { duration: 0.6, ease: EASE_OUT } } },
    parts: (
      <>
        <path d="M20 10c0 4.993-5.539 10.193-7.399 11.799a1 1 0 0 1-1.202 0C9.539 20.193 4 14.993 4 10a8 8 0 0 1 16 0" />
        <motion.circle cx="12" cy="10" r="3" style={OWN_CENTRE} variants={{ play: { scale: [1, 0.4, 1.2, 1], transition: { duration: 0.6 } } }} />
      </>
    ),
  },
  // Round again: half a turn looks the same as none.
  regular: {
    svg: { play: { rotate: [0, 180], transition: { duration: 0.6, ease: EASE_OUT } } },
    parts: (
      <>
        <path d="m17 2 4 4-4 4" />
        <path d="M3 11v-1a4 4 0 0 1 4-4h14" />
        <path d="m7 22-4-4 4-4" />
        <path d="M21 13v1a4 4 0 0 1-4 4H3" />
      </>
    ),
  },
  // The map unfolds: outline, then each fold drawn in.
  "court-hopper": {
    parts: (
      <>
        <motion.path
          d="M14.106 5.553a2 2 0 0 0 1.788 0l3.659-1.83A1 1 0 0 1 21 4.619v12.764a1 1 0 0 1-.553.894l-4.553 2.277a2 2 0 0 1-1.788 0l-4.212-2.106a2 2 0 0 0-1.788 0l-3.659 1.83A1 1 0 0 1 3 19.381V6.618a1 1 0 0 1 .553-.894l4.553-2.277a2 2 0 0 1 1.788 0z"
          variants={{ play: { pathLength: [0, 1], transition: { duration: 0.5, ease: EASE_OUT } } }}
        />
        <motion.path d="M9 3.236v15" variants={{ play: { pathLength: [0, 1], transition: { duration: 0.3, delay: 0.2, ease: EASE_OUT } } }} />
        <motion.path d="M15 5.764v15" variants={{ play: { pathLength: [0, 1], transition: { duration: 0.3, delay: 0.3, ease: EASE_OUT } } }} />
      </>
    ),
  },
  // The player nods; the plus spins in.
  "next-up": {
    parts: (
      <>
        <motion.g variants={{ play: { y: [0, -1.5, 0], transition: { duration: 0.4, ease: EASE_OUT } } }}>
          <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
          <circle cx="9" cy="7" r="4" />
        </motion.g>
        <motion.g style={OWN_CENTRE} variants={{ play: { rotate: [0, 90], scale: [1, 1.35, 1], transition: { duration: 0.5, ease: EASE_OUT } } }}>
          <line x1="19" x2="19" y1="8" y2="14" />
          <line x1="22" x2="16" y1="11" y2="11" />
        </motion.g>
      </>
    ),
  },
  // Run it back: a full turn the other way.
  "run-it-back": {
    svg: { play: { rotate: [0, -360], transition: { duration: 0.7, ease: EASE_OUT } } },
    parts: (
      <>
        <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
        <path d="M3 3v5h5" />
      </>
    ),
  },
  // The megaphone shakes as it calls.
  "shot-caller": {
    svg: { play: { rotate: [0, -14, 10, -6, 3, 0], transition: { duration: 0.6, ease: "easeInOut" } } },
    parts: (
      <>
        <path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z" />
        <path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14" />
        <path d="M8 6v8" />
      </>
    ),
  },
};

/** One Achievement as a badge tile, its icon playing on hover (mouse) or tap (touch). */
export function AchievementTile({ achievement: a }: { achievement: AchievementProgress }) {
  const icon = ICONS[a.key] ?? ICONS["first-bucket"];
  const reduce = useReducedMotion();
  // Each play remounts the icon, so a tap mid-play starts it over instead of being dropped.
  const [plays, setPlays] = useState(0);
  const play = () => !reduce && setPlays((n) => n + 1);
  const oneMore = !a.earnedAt && a.target > 1 && a.target - a.count === 1;
  return (
    <motion.li
      onHoverStart={play}
      onTap={play}
      className={cn(
        "flex cursor-default flex-col items-center gap-1.5 rounded-lg p-3 text-center select-none",
        a.earnedAt ? "bg-amber-50 ring-1 ring-amber-200" : "bg-muted/60",
      )}
    >
      <span
        className={cn(
          "flex size-10 items-center justify-center rounded-full",
          a.earnedAt ? "bg-amber-500 text-white" : "bg-foreground/10 text-muted-foreground",
        )}
      >
        <motion.svg
          key={plays}
          initial="rest"
          animate={plays ? "play" : "rest"}
          variants={icon.svg}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden
          className="size-5 overflow-visible"
        >
          {icon.parts}
        </motion.svg>
      </span>
      <p className={cn("text-sm leading-tight font-medium", !a.earnedAt && "text-muted-foreground")}>{a.name}</p>
      <p className="text-xs leading-tight text-muted-foreground">{a.description}</p>
      {a.earnedAt ? (
        <p className="mt-auto text-xs font-medium text-amber-700">
          Earned <LocalDate at={a.earnedAt} />
        </p>
      ) : (
        <div className="mt-auto w-full space-y-1">
          <div
            role="progressbar"
            aria-label={`${a.name} progress`}
            aria-valuemin={0}
            aria-valuemax={a.target}
            aria-valuenow={a.count}
            className="h-1.5 overflow-hidden rounded-full bg-foreground/10"
          >
            <div className="h-full rounded-full bg-amber-500" style={{ width: `${(a.count / a.target) * 100}%` }} />
          </div>
          <p className={cn("text-xs tabular-nums", oneMore ? "font-medium text-amber-700" : "text-muted-foreground")}>
            {oneMore ? "1 more!" : a.progress}
          </p>
        </div>
      )}
    </motion.li>
  );
}
