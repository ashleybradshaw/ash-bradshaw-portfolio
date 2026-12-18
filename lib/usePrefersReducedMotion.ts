"use client";

import { useEffect, useState } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";

/**
 * Hydration-safe reduced-motion check.
 * framer-motion's useReducedMotion() keeps the server value (null) after hydration,
 * so it never reports "reduce" on a statically rendered page.
 * Returns false on the server and on the first client render (matching SSR markup),
 * then the live preference after mount, and follows changes.
 */
export function usePrefersReducedMotion() {
  const [reduce, setReduce] = useState(false);

  useEffect(() => {
    const media = window.matchMedia(QUERY);
    const sync = () => setReduce(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  return reduce;
}
