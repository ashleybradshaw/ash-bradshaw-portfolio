"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  HOME_INTRO_CLASS,
  HOME_INTRO_DONE_CLASS,
  HOME_INTRO_STARTED_KEY,
  HOME_REVEAL_READY_ATTR,
} from "@/lib/homeIntro";

const INTRO_WINDOW_MS = 1500;

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function isInView(element: HTMLElement) {
  const rect = element.getBoundingClientRect();
  return rect.bottom > 0 && rect.top < window.innerHeight;
}

function revealAll(root: HTMLElement) {
  root.querySelectorAll<HTMLElement>("[data-home-reveal]").forEach((node) => {
    node.setAttribute("data-revealed", "");
  });
  root.setAttribute(HOME_REVEAL_READY_ATTR, "");
}

/**
 * Tiny homepage helper: scroll reveals via IntersectionObserver, then marks the
 * intro done. Hidden start states live in CSS behind `html.js-home-intro`, so a
 * failed script leaves every section visible.
 */
export function HomeIntroRuntime() {
  const pathname = usePathname();

  useEffect(() => {
    if (pathname !== "/") {
      return;
    }

    const root = document.documentElement;
    const reduce = prefersReducedMotion();
    const introActive =
      root.classList.contains(HOME_INTRO_CLASS) &&
      !root.classList.contains(HOME_INTRO_DONE_CLASS);

    if (reduce || !introActive) {
      revealAll(root);
      root.classList.add(HOME_INTRO_DONE_CLASS);
      return;
    }

    let startedAt = 0;
    try {
      startedAt = Number(sessionStorage.getItem(HOME_INTRO_STARTED_KEY) || 0);
    } catch {
      startedAt = 0;
    }

    // Later client visits back to home: skip motion and show the page at once.
    if (startedAt > 0 && Date.now() - startedAt > INTRO_WINDOW_MS) {
      revealAll(root);
      root.classList.add(HOME_INTRO_DONE_CLASS);
      return;
    }

    const nodes = [
      ...document.querySelectorAll<HTMLElement>("[data-home-reveal]"),
    ];

    nodes.forEach((node) => {
      if (isInView(node)) {
        node.setAttribute("data-revealed", "");
        node.setAttribute("data-reveal-instant", "");
      }
    });
    root.setAttribute(HOME_REVEAL_READY_ATTR, "");

    let observer: IntersectionObserver | null = null;
    try {
      observer = new IntersectionObserver(
        (entries) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) {
              continue;
            }
            const node = entry.target as HTMLElement;
            node.setAttribute("data-revealed", "");
            observer?.unobserve(node);
          }
        },
        { threshold: 0 },
      );
      nodes.forEach((node) => {
        if (!node.hasAttribute("data-revealed")) {
          observer?.observe(node);
        }
      });
    } catch {
      revealAll(root);
    }

    const doneTimer = window.setTimeout(() => {
      root.classList.add(HOME_INTRO_DONE_CLASS);
    }, INTRO_WINDOW_MS);

    const onMotionChange = () => {
      if (!prefersReducedMotion()) {
        return;
      }
      revealAll(root);
      root.classList.add(HOME_INTRO_DONE_CLASS);
    };
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    motionQuery.addEventListener("change", onMotionChange);

    return () => {
      observer?.disconnect();
      window.clearTimeout(doneTimer);
      motionQuery.removeEventListener("change", onMotionChange);
    };
  }, [pathname]);

  return null;
}
