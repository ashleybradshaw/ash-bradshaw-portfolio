"use client";

import { Fragment, useEffect, useRef, type CSSProperties } from "react";
import Link from "next/link";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

type ScrollWordRevealProps = {
  text: string;
  className?: string;
};

const BASE = 0.22;
/** Words in the moving wavefront, so 3 to 4 words show distinct shades at once. */
const WAVE = 4;

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

type RevealWord = { text: string; className?: string; href?: string };

/**
 * Splits copy into words while honouring inline markers used in project copy:
 * **bold** renders bold, ==figure== renders the semibold ink highlight (same
 * classes as renderProjectInline on the project page), @@phrase@@ renders
 * secondary taupe-ink. Markers are stripped. Text without markers yields
 * plain words, so existing paragraphs are unchanged.
 */
function splitRevealWords(text: string): RevealWord[] {
  const words: RevealWord[] = [];
  for (const part of text.split(/(\*\*[^*]+\*\*|==[^=]+==|@@[^@]+@@|\[[^\]]+\]\([^)]+\))/g)) {
    if (!part) continue;
    let body = part;
    let className: string | undefined;
    let href: string | undefined;
    const link = /^\[([^\]]+)\]\((\/[^)]+)\)$/.exec(part);
    if (link) {
      body = link[1];
      href = link[2];
      className = "underline underline-offset-4";
    } else if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      body = part.slice(2, -2);
      className = "font-bold";
    } else if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      body = part.slice(2, -2);
      className = "font-semibold text-text-dark";
    } else if (part.startsWith("@@") && part.endsWith("@@") && part.length > 4) {
      body = part.slice(2, -2);
      className = "text-taupe-ink";
    }
    for (const word of body.split(/\s+/).filter(Boolean)) {
      words.push({
        text: word,
        ...(className ? { className } : {}),
        ...(href ? { href } : {}),
      });
    }
  }
  return words;
}

/**
 * Scroll-scrubbed word shade reveal. Each word moves from opacity 0.22 to 1
 * as the paragraph travels up the viewport, with a wavefront about 4 words
 * wide, so neighbouring words sit at different shades. Opacity only: no lift,
 * blur or scale. Progress follows scroll position directly and reverses on
 * scroll up. A paragraph already on screen when the page loads (or restored
 * mid-page) starts fully revealed, so nothing above the fold looks dimmed.
 * Reduced motion renders full opacity.
 */
export function ScrollWordReveal({ text, className }: ScrollWordRevealProps) {
  const reduceMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLParagraphElement>(null);
  const words = splitRevealWords(text);
  const count = words.length;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const spans = Array.from(el.querySelectorAll<HTMLElement>("[data-word]"));
    const setAll = (v: number) =>
      spans.forEach((span) => span.style.setProperty("--w-opacity", v.toFixed(3)));

    if (reduceMotion) {
      setAll(1);
      return;
    }

    let frame = 0;
    // Viewport y of the paragraph top where the reveal starts and finishes.
    let startTop = 0;
    let endTop = 0;
    // When the paragraph was already on screen at load, its reveal range is
    // shifted up. Keep that shift across resizes and late layout passes.
    let initialShift = 0;

    const paint = () => {
      frame = 0;
      const sticky = el.closest<HTMLElement>("[data-split-copy]");
      if (sticky) {
        const pin = sticky.getBoundingClientRect().top;
        const stickyTop = Number.parseFloat(getComputedStyle(sticky).top) || 0;
        // While the split copy is pinned, keep the paragraph fully readable.
        if (Math.abs(pin - stickyTop) < 2) {
          setAll(1);
          return;
        }
      }
      const top = el.getBoundingClientRect().top;
      const p =
        startTop === endTop ? 1 : clamp01((startTop - top) / (startTop - endTop));
      const span = count + WAVE - 1;
      spans.forEach((node, i) => {
        const local = clamp01((p * span - i) / WAVE);
        node.style.setProperty(
          "--w-opacity",
          (BASE + (1 - BASE) * local).toFixed(3),
        );
      });
    };

    const schedule = () => {
      if (!frame) frame = window.requestAnimationFrame(paint);
    };

    const setup = (initial: boolean) => {
      const vh = window.innerHeight;
      startTop = vh * 0.9 - initialShift;
      endTop = vh * 0.4 - initialShift;
      if (initial) {
        const top = el.getBoundingClientRect().top;
        // Already on screen at load: move the range up so it begins fully revealed.
        if (top < startTop) {
          // Shift so the paragraph's load position is the point where it is fully revealed.
          initialShift = endTop - top;
        }
      }
      paint();
    };

    setup(true);
    el.dataset.wordsReady = "true";
    const onResize = () => setup(false);
    const timers = [150, 500, 1200].map((ms) => window.setTimeout(onResize, ms));
    window.addEventListener("scroll", schedule, { passive: true, capture: true });
    window.addEventListener("resize", onResize);

    return () => {
      timers.forEach((t) => window.clearTimeout(t));
      window.removeEventListener("scroll", schedule, { capture: true });
      window.removeEventListener("resize", onResize);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [reduceMotion, count]);

  return (
    <p ref={ref} className={className ? `scroll-words ${className}` : "scroll-words"}>
      {words.map((word, index) => (
        <Fragment key={`${word.text}-${index}`}>
          {word.href ? (
            <Link
              href={word.href}
              data-ui-sound=""
              data-word=""
              className={word.className}
              style={{ "--w-opacity": 1 } as CSSProperties}
            >
              {word.text}
            </Link>
          ) : (
            <span
              data-word=""
              className={word.className}
              style={{ "--w-opacity": 1 } as CSSProperties}
            >
              {word.text}
            </span>
          )}
          {index < count - 1 ? " " : null}
        </Fragment>
      ))}
    </p>
  );
}
