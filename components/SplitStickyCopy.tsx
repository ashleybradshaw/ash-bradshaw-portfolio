"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const NAV_CLEARANCE = 144;
const BOTTOM_CLEARANCE = 24;
const SPLIT_QUERY = "(min-width: 768px)";
const HANDOVER_OPACITY = 0.35;
const HANDOVER_LIFT = 12;

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

function supportsViewTimeline() {
  return (
    typeof CSS !== "undefined" &&
    typeof CSS.supports === "function" &&
    CSS.supports("animation-timeline: view()")
  );
}

/**
 * Pins split-layout copy in the left column. When the block fits, it sits
 * vertically centred and stays clear of the floating nav and pager. If the
 * copy is taller than the space under the nav, it falls back to the top pin.
 * On desktop the outgoing block fades and lifts as one piece when the next
 * section arrives.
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

    const place = () => {
      if (!media.matches) {
        el.style.top = "";
        el.dataset.stickyPin = "static";
        return;
      }

      const viewport = window.innerHeight;
      const height = el.getBoundingClientRect().height;
      const available = viewport - NAV_CLEARANCE - BOTTOM_CLEARANCE;

      if (height > available) {
        el.style.top = `${NAV_CLEARANCE}px`;
        el.dataset.stickyPin = "top";
        return;
      }

      const centered = (viewport - height) / 2;
      const top = Math.max(NAV_CLEARANCE, centered);
      el.style.top = `${top}px`;
      el.dataset.stickyPin = top > NAV_CLEARANCE + 1 ? "center" : "top";
    };

    place();
    const observer =
      "ResizeObserver" in window ? new ResizeObserver(place) : null;
    observer?.observe(el);
    window.addEventListener("resize", place);
    media.addEventListener("change", place);

    return () => {
      observer?.disconnect();
      window.removeEventListener("resize", place);
      media.removeEventListener("change", place);
    };
  }, []);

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
      const line = Math.max(144, window.innerHeight * 0.42);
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
      const opacity = 1 - (1 - HANDOVER_OPACITY) * progress;
      const lift = -HANDOVER_LIFT * progress;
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
    <div
      ref={ref}
      className="split-copy"
      data-split-copy={sectionId}
      data-sticky-pin="top"
      data-handover="idle"
    >
      {children}
    </div>
  );
}
