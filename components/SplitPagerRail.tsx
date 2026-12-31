"use client";

import { useEffect, useRef, useState } from "react";
import {
  SplitSectionPagination,
  type SplitPaginationSection,
} from "@/components/SplitSectionPagination";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const SPLIT_QUERY = "(min-width: 768px)";
const NAV_PIN = 104;
const MAX_ABOVE_TITLE = 96;

/**
 * One sticky pager for the split layout left column. It stays under the
 * floating nav, never drifts more than about 96px above the active title,
 * and fades in and out with the split body.
 */
export function SplitPagerRail({
  sections,
}: {
  sections: SplitPaginationSection[];
}) {
  const reduceMotion = usePrefersReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const pinRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const rail = railRef.current;
    const pin = pinRef.current;
    if (!rail || !pin) {
      return;
    }

    const split = window.matchMedia(SPLIT_QUERY);
    let frame = 0;

    const place = () => {
      frame = 0;
      if (!split.matches) {
        rail.dataset.visible = "false";
        setVisible(false);
        return;
      }

      const splitCase = rail.closest<HTMLElement>("[data-case-layout='split']");
      const rows = document.querySelectorAll<HTMLElement>("[data-split-section]");
      if (!splitCase || rows.length === 0) {
        return;
      }

      const caseRect = splitCase.getBoundingClientRect();
      const lastRect = rows[rows.length - 1].getBoundingClientRect();
      const inView = caseRect.top < window.innerHeight && lastRect.bottom > NAV_PIN;
      rail.dataset.visible = inView ? "true" : "false";
      setVisible(inView);

      const line = Math.max(NAV_PIN, window.innerHeight * 0.42);
      let current = 0;
      rows.forEach((row, index) => {
        if (row.getBoundingClientRect().top <= line) {
          current = index;
        }
      });

      const title = rows[current].querySelector("h2");
      const titleTop = title
        ? title.getBoundingClientRect().top
        : rows[current].getBoundingClientRect().top;
      const pagerHeight = pin.getBoundingClientRect().height || 24;
      const followTop = titleTop - MAX_ABOVE_TITLE - pagerHeight;
      const top = Math.max(NAV_PIN, followTop);
      pin.style.top = `${top}px`;
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(place);
      }
    };

    place();
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    split.addEventListener("change", schedule);

    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      split.removeEventListener("change", schedule);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [reduceMotion]);

  return (
    <div
      ref={railRef}
      className="split-pager-rail"
      data-split-pager-rail=""
      data-visible={visible ? "true" : "false"}
      data-reduced-motion={reduceMotion ? "true" : undefined}
    >
      <div ref={pinRef} className="split-pager-pin">
        <SplitSectionPagination sections={sections} hostIndex={0} mode="track" />
      </div>
    </div>
  );
}
