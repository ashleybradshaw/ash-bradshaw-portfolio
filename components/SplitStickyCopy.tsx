"use client";

import { useEffect, useRef, type ReactNode } from "react";
import {
  SPLIT_HANDOVER_LIFT,
  SPLIT_HANDOVER_OPACITY,
  SPLIT_NAV_CLEARANCE,
  SPLIT_QUERY,
} from "@/lib/splitLayout";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function supportsViewTimeline() {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline: view()")
  );
}

/**
 * Pins split-layout copy in the left column. CSS centres the block before paint.
 * On desktop the outgoing block fades and lifts as one piece when the next
 * section arrives. That handover is the only opacity owner for sticky copy.
 */
export function SplitStickyCopy({
  children,
  sectionId,
}: {
  children: ReactNode;
  sectionId: string;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduceMotion = usePrefersReducedMotion();

  useEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }

    const media = window.matchMedia(SPLIT_QUERY);
    const row = el.closest<HTMLElement>("[data-split-section]");
    let frame = 0;

    const reset = () => {
      el.style.opacity = "";
      el.style.transform = "";
      el.dataset.handover = "idle";
      row?.removeAttribute("data-split-active");
    };

    const paint = () => {
      frame = 0;
      if (!media.matches || !row) {
        reset();
        return;
      }

      const rows = [
        ...document.querySelectorAll<HTMLElement>("[data-split-section]"),
      ];
      const index = rows.indexOf(row);
      const line = Math.max(SPLIT_NAV_CLEARANCE, window.innerHeight * 0.42);
      let current = 0;
      rows.forEach((item, itemIndex) => {
        if (item.getBoundingClientRect().top <= line) {
          current = itemIndex;
        }
      });

      if (index === current) {
        row.dataset.splitActive = "true";
      } else {
        row.removeAttribute("data-split-active");
      }

      if (reduceMotion) {
        el.style.opacity = "1";
        el.style.transform = "none";
        el.dataset.handover = index === current ? "active" : "idle";
        return;
      }

      if (supportsViewTimeline()) {
        el.style.opacity = "";
        el.style.transform = "";
        el.dataset.handover = "view";
        return;
      }

      const next = rows[index + 1];
      if (!next) {
        el.style.opacity = "1";
        el.style.transform = "translateY(0px)";
        el.dataset.handover = "active";
        return;
      }

      const nextTop = next.getBoundingClientRect().top;
      const start = window.innerHeight * 0.72;
      const end = window.innerHeight * 0.38;
      const progress = clamp01((start - nextTop) / (start - end));
      const opacity = 1 - (1 - SPLIT_HANDOVER_OPACITY) * progress;
      const lift = -SPLIT_HANDOVER_LIFT * progress;
      el.style.opacity = opacity.toFixed(3);
      el.style.transform = `translateY(${lift.toFixed(2)}px)`;
      el.dataset.handover = progress > 0 ? "leaving" : "active";
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(paint);
      }
    };

    paint();
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    media.addEventListener("change", schedule);

    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      media.removeEventListener("change", schedule);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
      reset();
    };
  }, [reduceMotion]);

  return (
    <div className="split-copy-pin" data-split-copy={sectionId}>
      <div
        ref={ref}
        className="split-copy"
        data-sticky-pin="center"
        data-handover="idle"
      >
        {children}
      </div>
    </div>
  );
}
