"use client";

import { useEffect, useRef } from "react";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/**
 * 2px Spray reading-progress line pinned to the bottom edge of the nav plate.
 * Tracks #progressId with scaleX (GPU friendly, no layout shift). Only mirrors
 * scroll position, so reduced motion needs no special handling.
 */
export function ReadingRunner({
  progressId,
  hidden = false,
}: {
  progressId: string;
  hidden?: boolean;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;

    const measure = () => {
      frame = 0;
      const fill = fillRef.current;
      const target = document.getElementById(progressId);
      if (!fill || !target) {
        return;
      }

      const rect = target.getBoundingClientRect();
      const viewport = window.innerHeight;
      const scrollY = window.scrollY;
      const top = rect.top + scrollY;
      const distance = rect.height - viewport;
      let progress: number;

      if (distance <= 0) {
        // Short article: complete once the body's bottom is on screen.
        progress = rect.bottom <= viewport ? 1 : 0;
      } else {
        progress = clamp01((scrollY - top) / distance);
      }

      // Past the body (author band, prev/next) the read is finished.
      if (rect.bottom <= viewport) {
        progress = 1;
      }

      fill.style.transform = `scaleX(${Math.round(progress * 1000) / 1000})`;
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(measure);
      }
    };

    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    const target = document.getElementById(progressId);
    const observer =
      target && "ResizeObserver" in window ? new ResizeObserver(schedule) : null;
    if (target && observer) {
      observer.observe(target);
    }

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [progressId]);

  return (
    <span
      aria-hidden="true"
      data-nav-progress=""
      data-hidden={hidden ? "true" : undefined}
      className="nav-reading-runner"
    >
      <span ref={fillRef} className="nav-reading-runner-fill" />
    </span>
  );
}
