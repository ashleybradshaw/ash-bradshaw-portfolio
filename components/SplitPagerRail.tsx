"use client";

import { useEffect, useRef, useState } from "react";
import {
  SplitSectionPagination,
  type SplitPaginationSection,
} from "@/components/SplitSectionPagination";
import { SPLIT_QUERY } from "@/lib/splitLayout";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

const LOCK_SLACK = 2;

function stickyTop(copy: HTMLElement) {
  return Number.parseFloat(getComputedStyle(copy).top) || 0;
}

/** True once the sticky copy pin has reached its locked top and has not released upward. */
function copyHasLocked(copy: HTMLElement) {
  return copy.getBoundingClientRect().top <= stickyTop(copy) + LOCK_SLACK;
}

function copyHasReleased(copy: HTMLElement) {
  return copy.getBoundingClientRect().top < stickyTop(copy) - LOCK_SLACK;
}

/**
 * One vertical pager in the gutter between the split copy and media columns.
 * It stays hidden until the first sticky copy locks, then fades out when the
 * last sticky copy releases, and fades back in when scrolling returns.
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
    let hideTimer = 0;

    const setInteractive = (next: boolean) => {
      rail.inert = !next;
      if (next) {
        rail.removeAttribute("aria-hidden");
      } else {
        rail.setAttribute("aria-hidden", "true");
      }
    };

    const applyVisible = (next: boolean) => {
      rail.dataset.visible = next ? "true" : "false";
      setVisible(next);
      window.clearTimeout(hideTimer);
      if (next) {
        setInteractive(true);
        return;
      }
      const delay = reduceMotion ? 0 : 400;
      hideTimer = window.setTimeout(() => {
        if (rail.dataset.visible !== "true") {
          setInteractive(false);
        }
      }, delay);
    };

    const place = () => {
      frame = 0;
      if (!split.matches) {
        applyVisible(false);
        return;
      }

      const copies = document.querySelectorAll<HTMLElement>("[data-split-copy]");
      if (copies.length === 0) {
        return;
      }

      const first = copies[0];
      const last = copies[copies.length - 1];
      const inRange = copyHasLocked(first) && !copyHasReleased(last);
      applyVisible(inRange);
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(place);
      }
    };

    rail.inert = true;
    rail.setAttribute("aria-hidden", "true");
    place();
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", schedule);
    split.addEventListener("change", schedule);

    return () => {
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      split.removeEventListener("change", schedule);
      window.clearTimeout(hideTimer);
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
