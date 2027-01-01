"use client";

import { useEffect, useRef } from "react";
import {
  measureReadingProgress,
  sectionTickProgress,
} from "@/lib/readingProgress";

/**
 * 2px Spray reading-progress line pinned to the bottom edge of the nav plate.
 * Tracks #progressId with scaleX (GPU friendly, no layout shift). Only mirrors
 * scroll position, so reduced motion needs no special handling.
 */
export function ReadingRunner({
  progressId,
  hidden = false,
  split = false,
}: {
  progressId: string;
  hidden?: boolean;
  split?: boolean;
}) {
  const fillRef = useRef<HTMLSpanElement>(null);
  const ticksRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    let frame = 0;

    const syncTicks = (count: number) => {
      const ticksRoot = ticksRef.current;
      if (!ticksRoot) {
        return;
      }

      while (ticksRoot.childElementCount > count) {
        ticksRoot.lastElementChild?.remove();
      }

      while (ticksRoot.childElementCount < count) {
        const tick = document.createElement("span");
        tick.className = "nav-reading-runner-tick";
        tick.dataset.navProgressTick = "";
        tick.setAttribute("aria-hidden", "true");
        ticksRoot.appendChild(tick);
      }
    };

    const measure = () => {
      frame = 0;
      const fill = fillRef.current;
      const target = document.getElementById(progressId);
      if (!fill || !target) {
        return;
      }

      const reading = measureReadingProgress(target);
      fill.style.transform = `scaleX(${Math.round(reading.progress * 1000) / 1000})`;

      if (!split) {
        return;
      }

      const sections = [
        ...target.querySelectorAll<HTMLElement>("[data-split-section]"),
      ];
      syncTicks(sections.length);

      const ticksRoot = ticksRef.current;
      if (!ticksRoot) {
        return;
      }

      const ticks = [
        ...ticksRoot.querySelectorAll<HTMLElement>("[data-nav-progress-tick]"),
      ];

      sections.forEach((section, index) => {
        const tick = ticks[index];
        if (!tick) {
          return;
        }

        const at = sectionTickProgress(section, reading);
        tick.style.left = `${(at * 100).toFixed(3)}%`;
        tick.style.transform = at >= 0.999 ? "translateX(-100%)" : "none";
        if (reading.progress + 0.0005 >= at) {
          tick.dataset.read = "true";
        } else {
          delete tick.dataset.read;
        }
      });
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
      target
        .querySelectorAll<HTMLElement>("[data-split-section]")
        .forEach((section) => observer.observe(section));
    }

    return () => {
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      observer?.disconnect();
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [progressId, split]);

  return (
    <span
      aria-hidden="true"
      data-nav-progress=""
      data-hidden={hidden ? "true" : undefined}
      data-split-progress={split ? "true" : undefined}
      className="nav-reading-runner"
    >
      <span ref={fillRef} className="nav-reading-runner-fill" />
      {split ? (
        <span
          ref={ticksRef}
          className="nav-reading-runner-ticks"
          aria-hidden="true"
        />
      ) : null}
    </span>
  );
}
