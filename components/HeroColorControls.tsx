"use client";

import { useEffect, useRef } from "react";
import {
  SprayCanIcon,
  type SprayCanIconHandle,
} from "@animateicons/react/lucide";
import { outlinedControlClass } from "@/components/Buttons";
import { useHeroTokens } from "@/components/HeroTokensProvider";

const SPRAY_DURATION = 1.15;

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
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }

    const play = () => iconRef.current?.startAnimation();
    play();
    const timer = window.setInterval(play, SPRAY_DURATION * 1000);
    return () => window.clearInterval(timer);
  }, []);

  return (
    <button
      type="button"
      aria-label="Spray a new accessible colour palette"
      className={`${outlinedControlClass} relative overflow-hidden ${compact ? "px-2" : ""}`}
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
        {label}
      </span>
      <span aria-hidden="true" className="spray-shine-wash" />
      <span aria-hidden="true" className="spray-shine-edge" />
    </button>
  );
}
