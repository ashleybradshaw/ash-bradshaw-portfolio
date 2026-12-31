"use client";

import { useEffect, useState, type ReactNode } from "react";

import { SPLIT_QUERY } from "@/lib/splitLayout";

/**
 * Keeps one pager in the DOM at each breakpoint: the rail on tablet and
 * desktop, and the inline pills on phones.
 */
export function SplitPagerGate({
  mode,
  children,
}: {
  mode: "desktop" | "mobile";
  children: ReactNode;
}) {
  const [desktop, setDesktop] = useState<boolean | null>(null);

  useEffect(() => {
    const media = window.matchMedia(SPLIT_QUERY);
    const sync = () => setDesktop(media.matches);
    sync();
    media.addEventListener("change", sync);
    return () => media.removeEventListener("change", sync);
  }, []);

  if (desktop === null) {
    return (
      <div
        className={
          mode === "desktop" ? "split-pager-desktop" : "split-pager-mobile"
        }
      >
        {children}
      </div>
    );
  }

  if (mode === "desktop") {
    return desktop ? children : null;
  }

  return desktop ? null : children;
}
