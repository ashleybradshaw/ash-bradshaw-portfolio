"use client";

import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";

import { Fragment, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { motion, useInView } from "framer-motion";

type ScrollDirection = "down" | "up";

// One shared passive scroll listener for every MaskedTitle on the page.
let direction: ScrollDirection = "down";
let lastY = 0;
let listening = false;
const listeners = new Set<() => void>();

function onScroll() {
  const y = window.scrollY;
  const delta = y - lastY;
  if (Math.abs(delta) > 2) {
    const next: ScrollDirection = delta > 0 ? "down" : "up";
    lastY = y;
    if (next !== direction) {
      direction = next;
      listeners.forEach((listener) => listener());
    }
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!listening && typeof window !== "undefined") {
    listening = true;
    lastY = window.scrollY;
    window.addEventListener("scroll", onScroll, { passive: true });
  }
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0 && listening) {
      window.removeEventListener("scroll", onScroll);
      listening = false;
    }
  };
}

function useScrollDirection() {
  return useSyncExternalStore(
    subscribe,
    () => direction,
    () => "down" as ScrollDirection,
  );
}

const EASE: [number, number, number, number] = [0.22, 1, 0.36, 1];

const HIDDEN = {
  down: { y: "52%", scale: 0.985, opacity: 0.15 },
  up: { y: "-26%", scale: 0.992, opacity: 0.55 },
} as const;

const SHOWN = { y: "0%", scale: 1, opacity: 1 } as const;

type MaskedTitleProps = {
  text: string;
  as?: "h2" | "h3" | "p";
  className?: string;
  id?: string;
};

/**
 * Masked Whip-Fade: word-by-word title reveal inside overflow-hidden masks.
 * Scrolling down whips words up into place; scrolling back up gives a lighter,
 * faster downward re-focus. Resets only once fully out of view.
 */
export function MaskedTitle({
  text,
  as = "h2",
  className,
  id,
}: MaskedTitleProps) {
  const reduceMotion = usePrefersReducedMotion();
  const ref = useRef<HTMLHeadingElement>(null);
  const inView = useInView(ref, { once: false, amount: 0.2 });
  const direction = useScrollDirection();
  const directionRef = useRef<ScrollDirection>(direction);
  const [shown, setShown] = useState(false);
  const [entryDirection, setEntryDirection] = useState<ScrollDirection>("down");

  useEffect(() => {
    directionRef.current = direction;
  }, [direction]);

  useEffect(() => {
    if (inView) {
      setEntryDirection(directionRef.current);
      setShown(true);
    } else {
      setShown(false);
    }
  }, [inView]);

  const Tag = as;

  if (reduceMotion) {
    return (
      <Tag id={id} className={className}>
        {text}
      </Tag>
    );
  }

  // Split on regular spaces only so a non-breaking space can keep pairs like "WITH AI" together.
  const words = text.split(/ +/).filter(Boolean);
  const isUp = entryDirection === "up";

  return (
    <Tag ref={ref} id={id} className={className} aria-label={text}>
      {words.map((word, index) => (
        <Fragment key={`${word}-${index}`}>
          <span
            aria-hidden="true"
            className="scroll-reveal-mask inline-block overflow-hidden align-bottom pb-[0.16em] -mb-[0.16em]"
          >
            <motion.span
              className="scroll-reveal inline-block will-change-transform"
              initial={HIDDEN.down}
              animate={shown ? SHOWN : HIDDEN[entryDirection]}
              transition={
                shown
                  ? {
                      duration: isUp ? 0.26 : 0.42,
                      ease: EASE,
                      delay: index * (isUp ? 0.02 : 0.035),
                    }
                  : { duration: 0 }
              }
            >
              {word}
            </motion.span>
          </span>
          {index < words.length - 1 ? " " : null}
        </Fragment>
      ))}
    </Tag>
  );
}
