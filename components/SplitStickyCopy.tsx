"use client";

import { useEffect, useRef, type ReactNode } from "react";

const NAV_CLEARANCE = 88;
const BOTTOM_CLEARANCE = 24;
const SPLIT_QUERY = "(min-width: 768px)";

/**
 * Pins split-layout copy in the left column. When the block fits, it sits
 * vertically centred and stays clear of the floating nav. If the copy is taller
 * than the space under the nav, it falls back to the top pin.
 */
export function SplitStickyCopy({
  children,
  sectionId,
}: {
  children: ReactNode;
  sectionId: string;
}) {
  const ref = useRef<HTMLDivElement>(null);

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

  return (
    <div
      ref={ref}
      className="split-copy"
      data-split-copy={sectionId}
      data-sticky-pin="top"
    >
      {children}
    </div>
  );
}
