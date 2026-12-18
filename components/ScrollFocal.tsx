"use client";

import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

import { useRef, type ReactNode } from "react";
import {
  motion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";

type ScrollOffset = NonNullable<Parameters<typeof useScroll>[0]>["offset"];

type ScrollFocalProps = {
  children: ReactNode;
  className?: string;
  /**
   * Where the top edge of the block must reach for the enter phase to finish.
   * Use a larger value (e.g. "start 82%") for blocks near the very bottom of the page.
   */
  entryEnd?: string;
  /** Gently soften the block as its bottom edge leaves the top of the viewport. */
  exitFade?: boolean;
};

const SPRING = { stiffness: 180, damping: 28, mass: 0.45 } as const;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;

/**
 * Focal Window: continuous, scroll-linked focus.
 * Entering from the bottom: opacity 0.20 -> 1, y 22 -> 0, scale 0.988 -> 1.
 * Middle of the viewport: locked at 1 / 0 / 1.
 * Leaving the top (and re-entering from the top on scroll up): opacity 1 -> 0.35,
 * y 0 -> -12, scale 1 -> 0.992, so scrolling back up settles it downward into place.
 * Enter progress is driven by the top edge and exit progress by the bottom edge,
 * so tall blocks and blocks at the end of the page still reach full focus.
 */
export function ScrollFocal({
  children,
  className,
  entryEnd = "start 68%",
  exitFade = true,
}: ScrollFocalProps) {
  const reduceMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const { scrollYProgress: enterProgress } = useScroll({
    target: ref,
    offset: ["start 98%", entryEnd] as ScrollOffset,
  });
  const { scrollYProgress: exitProgress } = useScroll({
    target: ref,
    offset: ["end 28%", "end 2%"] as ScrollOffset,
  });

  const smoothEnter = useSpring(enterProgress, SPRING);
  const smoothExit = useSpring(exitProgress, SPRING);

  const exitAmount = (x: number) => (exitFade ? clamp01(x) : 0);

  const opacity = useTransform(
    [smoothEnter, smoothExit] as MotionValue<number>[],
    ([e, x]: number[]) => lerp(0.2, 1, clamp01(e)) * lerp(1, 0.35, exitAmount(x)),
  );
  const y = useTransform(
    [smoothEnter, smoothExit] as MotionValue<number>[],
    ([e, x]: number[]) => lerp(22, 0, clamp01(e)) + lerp(0, -12, exitAmount(x)),
  );
  const scale = useTransform(
    [smoothEnter, smoothExit] as MotionValue<number>[],
    ([e, x]: number[]) =>
      lerp(0.988, 1, clamp01(e)) * lerp(1, 0.992, exitAmount(x)),
  );

  if (reduceMotion) {
    return (
      <div ref={ref} className={className}>
        {children}
      </div>
    );
  }

  return (
    <motion.div
      ref={ref}
      className={className ? `scroll-reveal ${className}` : "scroll-reveal"}
      style={{ opacity, y, scale }}
    >
      {children}
    </motion.div>
  );
}
