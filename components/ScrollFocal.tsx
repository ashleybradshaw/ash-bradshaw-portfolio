"use client";

import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

import { useEffect, useRef, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import {
  motion,
  useMotionValue,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";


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
  /**
   * When false, the fade changes opacity only. Use this on sticky copy so the
   * block does not translate or scale while it is pinned.
   */
  shift?: boolean;
};

const SPRING = { stiffness: 180, damping: 28, mass: 0.45 } as const;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** 0 at the "from" edge position, 1 at the "to" edge position, like useScroll offsets. */
const progressBetween = (value: number, from: number, to: number) =>
  from === to ? (value <= to ? 1 : 0) : clamp01((from - value) / (from - to));

/** "start 68%" -> 0.68. Falls back to 0.68 for anything unexpected. */
function parseEntryEnd(entryEnd: string) {
  const match = /start\s+([\d.]+)%/.exec(entryEnd);
  const pct = match ? Number(match[1]) : 68;
  return Number.isFinite(pct) ? pct / 100 : 0.68;
}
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
  shift = true,
}: ScrollFocalProps) {
  const reduceMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLDivElement>(null);

  const pathname = usePathname();

  // Progress is measured from the element's own viewport rect, not from
  // window.scrollY. A hash jump from another page (or a reload on a hash) can
  // land the page without a window scroll, and on desktop body can be the
  // element that scrolls, so a scroll-position subscription can stay stale and
  // leave blocks stuck at the dim 0.20 start state.
  const enterProgress = useMotionValue(0);
  const exitProgress = useMotionValue(0);

  useEffect(() => {
    if (reduceMotion) {
      return;
    }

    const entry = parseEntryEnd(entryEnd);
    let frame = 0;

    const measure = () => {
      frame = 0;
      const el = ref.current;
      if (!el) {
        return;
      }
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      // Same ranges as the previous offsets: enter ["start 98%", entryEnd],
      // exit ["end 28%", "end 2%"].
      enterProgress.set(
        progressBetween(rect.top, vh * 0.98, vh * entry),
      );
      exitProgress.set(
        progressBetween(rect.bottom, vh * 0.28, vh * 0.02),
      );
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(measure);
      }
    };

    measure();
    // Catch late layout: hash scroll, font swaps, images and hydration settling.
    const raf1 = window.requestAnimationFrame(schedule);
    const timers = [80, 300, 800].map((ms) => window.setTimeout(schedule, ms));

    // Capture phase also hears scroll events from body or inner scrollers.
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    window.addEventListener("hashchange", schedule);
    window.addEventListener("popstate", schedule);
    window.addEventListener("pageshow", schedule);
    window.addEventListener("load", schedule);

    const el = ref.current;
    const observer =
      el && "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
    if (el && observer) {
      observer.observe(el);
      observer.observe(document.body);
    }

    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      window.removeEventListener("hashchange", schedule);
      window.removeEventListener("popstate", schedule);
      window.removeEventListener("pageshow", schedule);
      window.removeEventListener("load", schedule);
      window.cancelAnimationFrame(raf1);
      timers.forEach((t) => window.clearTimeout(t));
      observer?.disconnect();
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [reduceMotion, entryEnd, pathname, enterProgress, exitProgress]);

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
      style={shift ? { opacity, y, scale } : { opacity }}
    >
      {children}
    </motion.div>
  );
}
