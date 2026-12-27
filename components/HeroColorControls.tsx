"use client";

import { useEffect, useRef, type MouseEvent } from "react";
import {
  SprayCanIcon,
  type SprayCanIconHandle,
} from "@animateicons/react/lucide";
import { outlinedControlClass } from "@/components/Buttons";
import { useHeroTokens } from "@/components/HeroTokensProvider";
import { LiquidMetalSurface } from "@/components/LiquidMetalSurface";

const SPRAY_DURATION = 1.15;

const compactSprayClass =
  "spray-metal relative inline-flex size-8 cursor-pointer items-center justify-center overflow-hidden rounded-[4px] before:absolute before:-inset-2 before:content-[''] p-0 font-sans text-xs font-bold uppercase leading-4 tracking-wider text-[#171512] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[#171512]";

function sprayOrigin(event: MouseEvent<HTMLButtonElement>) {
  if (event.detail === 0) {
    const rect = event.currentTarget.getBoundingClientRect();
    return {
      x: rect.left + rect.width / 2,
      y: rect.top + rect.height / 2,
    };
  }
  return { x: event.clientX, y: event.clientY };
}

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
          : `${outlinedControlClass} spray-metal btn-clip relative overflow-hidden`
      }
      onClick={(event) => randomize(sprayOrigin(event))}
    >
      <LiquidMetalSurface />
      <span className="relative z-10 inline-flex items-center gap-2 text-[#171512]">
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
    </button>
  );
}
