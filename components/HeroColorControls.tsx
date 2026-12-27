"use client";

import { useEffect, useRef } from "react";
import {
  SprayCanIcon,
  type SprayCanIconHandle,
} from "@animateicons/react/lucide";
import { outlinedControlClass } from "@/components/Buttons";
import { useHeroTokens } from "@/components/HeroTokensProvider";

const SPRAY_DURATION = 1.15;

const compactSprayClass =
  "relative inline-flex size-8 cursor-pointer items-center justify-center rounded-[4px] before:absolute before:-inset-2 before:content-[''] border border-current p-0 font-sans text-xs font-bold uppercase leading-4 tracking-wider text-current transition-colors duration-[400ms] ease-in-out hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-current";

export function HeroColorControls({
  compact = false,
  label = "Spray",
}: {
  compact?: boolean;
  label?: string;
}) {
  const { randomize } = useHeroTokens();
  const iconRef = useRef<SprayCanIconHandle>(null);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    let timer = 0;

    const stop = () => {
      window.clearInterval(timer);
      timer = 0;
    };

    // Loop the icon animation only while motion is allowed and the tab is visible.
    const sync = () => {
      stop();
      if (media.matches || document.visibilityState !== "visible") {
        return;
      }
      const play = () => iconRef.current?.startAnimation();
      play();
      timer = window.setInterval(play, SPRAY_DURATION * 1000);
    };

    sync();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      stop();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, []);

  return (
    <button
      type="button"
      aria-label="Spray a new accessible colour palette"
      className={
        compact
          ? compactSprayClass
          : `${outlinedControlClass} btn-clip relative`
      }
      onClick={randomize}
    >
      <span className="relative z-10 inline-flex items-center gap-2">
        <SprayCanIcon
          ref={iconRef}
          size={16}
          color="currentColor"
          duration={SPRAY_DURATION}
          isAnimated
          className="pointer-events-none shrink-0"
        />
        {/* The button is named by its aria-label, so the visible or sr-only label is decorative. */}
        {compact ? (
          <span aria-hidden="true" className="sr-only">
            {label}
          </span>
        ) : (
          <span aria-hidden="true">{label}</span>
        )}
      </span>
      <span aria-hidden="true" className="spray-shine-wash" />
      <span aria-hidden="true" className="spray-shine-edge" />
    </button>
  );
}
