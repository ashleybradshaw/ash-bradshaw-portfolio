"use client";

import { useEffect, useRef, useState } from "react";
import { scrollToWithLenis } from "@/lib/lenisBridge";
import { SPLIT_NAV_CLEARANCE, SPLIT_QUERY } from "@/lib/splitLayout";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

export type SplitPaginationSection = {
  id: string;
  title: string;
};

type SplitSectionPaginationProps = {
  sections: SplitPaginationSection[];
  hostIndex: number;
  mode?: "track" | "static";
  orientation?: "horizontal" | "vertical";
};

const clamp01 = (value: number) => Math.min(1, Math.max(0, value));

/** Screen reader titles: markdown stores these headings in capitals. */
function spokenTitle(title: string) {
  if (title === title.toUpperCase() && /[A-Z]/.test(title)) {
    return title.charAt(0) + title.slice(1).toLowerCase();
  }
  return title;
}

function scrollToSection(id: string, reduceMotion: boolean) {
  const dest = document.getElementById(id);
  if (!dest) {
    return;
  }

  const top = dest.getBoundingClientRect().top + window.scrollY - SPLIT_NAV_CLEARANCE;

  if (reduceMotion) {
    window.scrollTo({ top, behavior: "auto" });
    return;
  }

  if (!scrollToWithLenis(top)) {
    dest.scrollIntoView({ behavior: "smooth", block: "start" });
  }
}

function readSplitProgress() {
  const rows = document.querySelectorAll<HTMLElement>("[data-split-section]");
  if (rows.length === 0) {
    return { current: 0, progress: 0 };
  }

  const line = Math.max(SPLIT_NAV_CLEARANCE, window.innerHeight * 0.42);
  let current = 0;

  rows.forEach((row, index) => {
    if (row.getBoundingClientRect().top <= line) {
      current = index;
    }
  });

  const row = rows[current];
  const start = row.getBoundingClientRect().top;
  const next = rows[current + 1];
  const end = next
    ? next.getBoundingClientRect().top
    : row.getBoundingClientRect().bottom;
  const span = Math.max(end - start, 1);
  const progress = start > line ? 0 : clamp01((line - start) / span);

  return { current, progress };
}

/**
 * Pill pagination for split case studies. One pill per section, driven by
 * section count. Desktop tracks the section in view and fills the current
 * pill with scroll progress. Mobile stays static for the host section.
 */
export function SplitSectionPagination({
  sections,
  hostIndex,
  mode = "static",
  orientation = "vertical",
}: SplitSectionPaginationProps) {
  const reduceMotion = usePrefersReducedMotion();
  const count = sections.length;
  const [current, setCurrent] = useState(hostIndex);
  const fillRefs = useRef<Array<HTMLSpanElement | null>>([]);

  useEffect(() => {
    const split = window.matchMedia(SPLIT_QUERY);
    let frame = 0;

    const paintFills = (active: number, progress: number, live: boolean) => {
      fillRefs.current.forEach((fill, index) => {
        if (!fill) {
          return;
        }
        let value = 0;
        if (index < active) {
          value = 1;
        } else if (index === active) {
          value = live ? progress : 1;
        }
        fill.style.setProperty("--split-pill-fill", value.toFixed(4));
      });
    };

    const applyStatic = () => {
      setCurrent(hostIndex);
      paintFills(hostIndex, 1, false);
    };

    const measure = () => {
      frame = 0;
      if (mode === "static" || !split.matches) {
        applyStatic();
        return;
      }

      const next = readSplitProgress();
      setCurrent((prev) => (prev === next.current ? prev : next.current));
      paintFills(next.current, next.progress, !reduceMotion);
    };

    const schedule = () => {
      if (!frame) {
        frame = window.requestAnimationFrame(measure);
      }
    };

    measure();

    if (mode === "track" && split.matches) {
      window.addEventListener("scroll", schedule, { passive: true, capture: true });
      window.addEventListener("resize", schedule);
    }

    const onSplitChange = () => {
      if (mode === "track" && split.matches) {
        window.addEventListener("scroll", schedule, {
          passive: true,
          capture: true,
        });
        window.addEventListener("resize", schedule);
      } else {
        window.removeEventListener("scroll", schedule, { capture: true });
        window.removeEventListener("resize", schedule);
      }
      schedule();
    };

    split.addEventListener("change", onSplitChange);

    return () => {
      split.removeEventListener("change", onSplitChange);
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", schedule);
      if (frame) {
        window.cancelAnimationFrame(frame);
      }
    };
  }, [hostIndex, reduceMotion, count, mode]);

  return (
    <nav
      className="split-section-pagination"
      aria-label="Case study sections"
      data-split-pagination=""
      data-pagination-host={hostIndex}
      data-pagination-mode={mode}
      data-orientation={orientation}
    >
      <ul
        className="split-section-pagination-track"
        data-orientation={orientation}
      >
      {sections.map((section, index) => {
        const isCurrent = index === current;
        return (
          <li key={section.id}>
            <button
              type="button"
              className="split-section-pill"
              aria-current={isCurrent ? "step" : undefined}
              data-read={index < current ? "true" : undefined}
              data-ui-sound=""
              onClick={() => scrollToSection(section.id, reduceMotion)}
            >
              <span className="split-section-pill-track" aria-hidden="true">
                <span
                  ref={(node) => {
                    fillRefs.current[index] = node;
                  }}
                  className="split-section-pill-fill"
                />
              </span>
              <span className="sr-only">
                {`Go to section ${index + 1} of ${count}: ${spokenTitle(section.title)}`}
              </span>
            </button>
          </li>
        );
      })}
      </ul>
    </nav>
  );
}
