"use client";

import { useEffect, useRef, useState } from "react";
import {
  SplitSectionPagination,
  type SplitPaginationSection,
} from "@/components/SplitSectionPagination";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const SPLIT_QUERY = "(min-width: 768px)";

/**
 * One vertical pager in the gutter between the split copy and media columns.
 * It stays at the vertical centre of the viewport, fades in when the split
 * body enters, and fades out after the last section.
 */
export function SplitPagerRail({
  sections,
}: {
  sections: SplitPaginationSection[];
}) {
  const reduceMotion = usePrefersReducedMotion();
  const railRef = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const rail = railRef.current;
    if (!rail) {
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
      const inView =
        caseRect.top < window.innerHeight && lastRect.bottom > 0;
      rail.dataset.visible = inView ? "true" : "false";
      setVisible(inView);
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
      <div className="split-pager-pin">
        <SplitSectionPagination
          sections={sections}
          hostIndex={0}
          mode="track"
          orientation="vertical"
        />
      </div>
    </div>
  );
}
