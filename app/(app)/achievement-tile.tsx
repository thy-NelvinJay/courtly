"use client";

import { Map as MapIcon, MapPin, Megaphone, Repeat, RotateCcw, UserPlus } from "lucide-react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { useState, type PointerEvent } from "react";
import type { AchievementProgress } from "@/lib/core";
import { cn } from "@/lib/utils";
import { LocalDate } from "./local-time";

const EASE_OUT = [0.23, 1, 0.32, 1] as const;
const LEAN = { stiffness: 250, damping: 18 };
const MAX_TILT = 16; // degrees

/** Each Achievement's medal icon, by catalogue key. */
const ICONS: Record<string, typeof MapPin> = {
  "first-bucket": MapPin,
  regular: Repeat,
  "court-hopper": MapIcon,
  "next-up": UserPlus,
  "run-it-back": RotateCcw,
  "shot-caller": Megaphone,
};

/**
 * One Achievement as a medal. With a mouse it leans toward the pointer, an earned one catching a
 * glare; each hover or tap sweeps a shine across an earned one. Still under reduced motion.
 */
export function AchievementTile({ achievement: a }: { achievement: AchievementProgress }) {
  const Icon = ICONS[a.key] ?? MapPin;
  const reduce = useReducedMotion();
  // Pointer position over the medal, 0 to 1 each way; the middle is upright.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [MAX_TILT, -MAX_TILT]), LEAN);
  const rotateY = useSpring(useTransform(px, [0, 1], [-MAX_TILT, MAX_TILT]), LEAN);
  const glareX = useTransform(px, (v) => `${v * 100}%`);
  const glareY = useTransform(py, (v) => `${v * 100}%`);
  const glare = useMotionTemplate`radial-gradient(circle at ${glareX} ${glareY}, rgb(255 255 255 / 0.75), transparent 55%)`;
  // Each sweep remounts the shine, so a tap mid-sweep starts it over.
  const [sweeps, setSweeps] = useState(0);
  const sweep = () => !reduce && setSweeps((n) => n + 1);
  const track = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return; // touch would tilt toward where a finger lifted, and stay
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const settle = () => {
    px.set(0.5);
    py.set(0.5);
  };
  const oneMore = !a.earnedAt && a.target > 1 && a.target - a.count === 1;
  return (
    <li className="flex flex-col items-center gap-1.5 text-center select-none" style={{ perspective: 500 }}>
      <motion.div
        onPointerMove={track}
        onPointerLeave={settle}
        onHoverStart={sweep}
        onTap={sweep}
        whileTap={reduce ? undefined : { scale: 0.93 }}
        style={{ rotateX, rotateY }}
        className={cn(
          "relative flex size-20 items-center justify-center overflow-hidden rounded-full shadow-md",
          a.earnedAt
            ? "bg-linear-to-br from-amber-200 via-amber-400 to-amber-600 text-white ring-4 ring-amber-100"
            : "bg-linear-to-br from-neutral-100 to-neutral-300 text-neutral-500 ring-4 ring-neutral-100",
        )}
      >
        <Icon className="size-8 drop-shadow-sm" aria-hidden />
        {a.earnedAt && !reduce && (
          <motion.div aria-hidden className="pointer-events-none absolute inset-0 mix-blend-overlay" style={{ background: glare }} />
        )}
        {a.earnedAt && sweeps > 0 && (
          <motion.div
            key={sweeps}
            aria-hidden
            className="pointer-events-none absolute inset-y-0 left-0 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/80 to-transparent"
            initial={{ x: "-150%" }}
            animate={{ x: "250%" }}
            transition={{ duration: 0.7, ease: EASE_OUT }}
          />
        )}
      </motion.div>
      <p className={cn("text-sm leading-tight font-medium", !a.earnedAt && "text-muted-foreground")}>{a.name}</p>
      <p className="sr-only">{a.description}</p>
      {a.earnedAt ? (
        <p className="text-xs font-medium text-amber-700">
          <span className="sr-only">Earned </span>
          <LocalDate at={a.earnedAt} />
        </p>
      ) : (
        <p className={cn("text-xs tabular-nums", oneMore ? "font-medium text-amber-700" : "text-muted-foreground")}>
          {oneMore ? "1 more!" : a.progress}
        </p>
      )}
    </li>
  );
}
