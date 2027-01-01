"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  buildSprayPuff,
  markSprayUsed,
  readPlayCount,
  SPRAY_HAND_DISPLAY_H,
  SPRAY_HAND_EASE,
  SPRAY_HAND_MAX_PLAYS,
  SPRAY_HAND_MEDIA,
  SPRAY_HAND_SRC,
  SPRAY_HAND_SRCSET,
  SPRAY_HAND_TIMING,
  SPRAY_HAND_TIP,
  SPRAY_HAND_TOP_SCROLL,
  sprayAlreadyUsed,
  writePlayCount,
  type SprayPuffParticle,
} from "@/lib/sprayHand";
import { HOME_INTRO_CLASS, HOME_INTRO_DONE_CLASS } from "@/lib/homeIntro";

type HandState = "idle" | "prep" | "in" | "rest" | "tap" | "hold" | "out";

const SPRAY_SELECTOR =
  'header.site-nav button[aria-label="Spray a new accessible colour palette"]';

function prefersReducedMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function desktopPointer() {
  return window.matchMedia(SPRAY_HAND_MEDIA).matches;
}

function navAtTop() {
  return window.scrollY <= SPRAY_HAND_TOP_SCROLL;
}

function visibleSprayButton() {
  const buttons = [
    ...document.querySelectorAll<HTMLButtonElement>(SPRAY_SELECTOR),
  ];
  return (
    buttons.find((button) => {
      if (typeof button.checkVisibility === "function") {
        return button.checkVisibility({ visibilityProperty: true });
      }
      return button.getClientRects().length > 0;
    }) ?? null
  );
}

function introFinished() {
  const root = document.documentElement;
  if (!root.classList.contains(HOME_INTRO_CLASS)) {
    return true;
  }
  return root.classList.contains(HOME_INTRO_DONE_CLASS);
}

function firstPaintElapsed() {
  const paint = performance
    .getEntriesByType("paint")
    .find((entry) => entry.name === "first-paint");
  if (paint) {
    return performance.now() - paint.startTime;
  }
  return performance.now();
}

export function SprayHandNudge() {
  const pathname = usePathname();
  const [eligible, setEligible] = useState(false);
  const [state, setState] = useState<HandState>("idle");
  const [plays, setPlays] = useState(0);
  const [box, setBox] = useState({ left: 0, top: 0, width: 65, tipX: 5, tipY: 0 });
  const [puff, setPuff] = useState<SprayPuffParticle[]>([]);
  const playsRef = useRef(0);
  const usedRef = useRef(false);
  const stateRef = useRef<HandState>("idle");
  const timers = useRef<number[]>([]);
  const playingRef = useRef(false);
  const resumeTimer = useRef<number | null>(null);
  const placeRef = useRef<(() => boolean) | null>(null);

  useEffect(() => {
    stateRef.current = state;
  }, [state]);

  useEffect(() => {
    const syncEligible = () => {
      const ok =
        pathname === "/" &&
        desktopPointer() &&
        !prefersReducedMotion() &&
        !sprayAlreadyUsed() &&
        !usedRef.current;
      setEligible(ok);
    };

    syncEligible();
    const media = window.matchMedia(SPRAY_HAND_MEDIA);
    const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
    media.addEventListener("change", syncEligible);
    motion.addEventListener("change", syncEligible);
    return () => {
      media.removeEventListener("change", syncEligible);
      motion.removeEventListener("change", syncEligible);
    };
  }, [pathname]);

  useEffect(() => {
    if (!eligible) {
      return;
    }

    const clearTimers = () => {
      timers.current.forEach((id) => window.clearTimeout(id));
      timers.current = [];
    };

    const later = (fn: () => void, ms: number) => {
      const id = window.setTimeout(fn, ms);
      timers.current.push(id);
      return id;
    };

    const sprayButton = () => visibleSprayButton();

    const place = () => {
      const button = sprayButton();
      if (!button) {
        return false;
      }
      const rect = button.getBoundingClientRect();
      const img = document.querySelector<HTMLImageElement>("[data-spray-hand-img]");
      const height = SPRAY_HAND_DISPLAY_H;
      const width =
        img && img.naturalHeight
          ? (img.naturalWidth / img.naturalHeight) * height
          : height * (130 / 192);
      const tipX = width * SPRAY_HAND_TIP.x;
      const tipY = height * SPRAY_HAND_TIP.y;
      // Rest with the fingertip on the button's lower-left / centre.
      let targetX = rect.left + rect.width * 0.38;
      const targetY = rect.bottom - 1;
      let left = targetX - tipX;

      // Keep the resting box clear of the hero title glyphs.
      const title = document.getElementById("hero-title");
      if (title) {
        const range = document.createRange();
        range.selectNodeContents(title);
        const titleRight = Math.max(
          0,
          ...[...range.getClientRects()].map((box) => box.right),
        );
        const minLeft = titleRight + 8;
        if (left < minLeft) {
          left = minLeft;
          targetX = left + tipX;
        }
      }

      const maxLeft = window.innerWidth - width - 8;
      if (left > maxLeft) {
        left = Math.max(8, maxLeft);
      }

      setBox({
        left,
        top: targetY - tipY,
        width,
        tipX,
        tipY,
      });
      return true;
    };

    const hideAway = (next: HandState = "idle") => {
      setPuff([]);
      setState(next);
      sprayButton()?.classList.remove("is-spray-hand-tap");
    };

    placeRef.current = place;

    const finishSessionIfNeeded = () => {
      if (playsRef.current >= SPRAY_HAND_MAX_PLAYS || usedRef.current) {
        hideAway("idle");
      }
    };

    const runPlay = () => {
      if (
        usedRef.current ||
        sprayAlreadyUsed() ||
        playsRef.current >= SPRAY_HAND_MAX_PLAYS ||
        !navAtTop() ||
        !desktopPointer() ||
        prefersReducedMotion() ||
        pathname !== "/"
      ) {
        hideAway("idle");
        return;
      }

      if (!place()) {
        later(runPlay, 120);
        return;
      }

      playsRef.current += 1;
      setPlays(playsRef.current);
      writePlayCount(playsRef.current);
      playingRef.current = true;

      // Paint the offstage pose first, then slide in on the next frames.
      setState("prep");
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (!playingRef.current || usedRef.current || !navAtTop()) {
            return;
          }
          setState("in");
        });
      });
      later(() => {
        if (!navAtTop() || usedRef.current) {
          hideAway("out");
          playingRef.current = false;
          return;
        }
        setState("rest");
        later(() => {
          if (!navAtTop() || usedRef.current) {
            hideAway("out");
            return;
          }
          setPuff(buildSprayPuff());
          setState("tap");
          sprayButton()?.classList.add("is-spray-hand-tap");
          later(() => {
            sprayButton()?.classList.remove("is-spray-hand-tap");
            setState("hold");
            later(() => {
              setPuff([]);
              setState("out");
              later(() => {
                hideAway("idle");
                playingRef.current = false;
                if (
                  playsRef.current < SPRAY_HAND_MAX_PLAYS &&
                  !usedRef.current &&
                  navAtTop()
                ) {
                  later(runPlay, SPRAY_HAND_TIMING.gapMs);
                } else {
                  finishSessionIfNeeded();
                }
              }, SPRAY_HAND_TIMING.exitMs);
            }, SPRAY_HAND_TIMING.holdMs);
          }, SPRAY_HAND_TIMING.tapMs);
        }, 80);
      }, SPRAY_HAND_TIMING.slideMs);
    };

    const scheduleFirst = () => {
      const waitPaint = Math.max(
        0,
        SPRAY_HAND_TIMING.afterPaintMs - firstPaintElapsed(),
      );
      const waitIntro = introFinished() ? 0 : 80;
      later(() => {
        if (!introFinished()) {
          scheduleFirst();
          return;
        }
        if (playsRef.current >= SPRAY_HAND_MAX_PLAYS || usedRef.current) {
          return;
        }
        if (!navAtTop()) {
          return;
        }
        runPlay();
      }, Math.max(waitPaint, waitIntro));
    };

    playsRef.current = Math.min(readPlayCount(), SPRAY_HAND_MAX_PLAYS);
    setPlays(playsRef.current);
    usedRef.current = sprayAlreadyUsed();

    const onSpray = (event: Event) => {
      const target = event.target;
      if (!(target instanceof Element)) {
        return;
      }
      if (!target.closest(SPRAY_SELECTOR)) {
        return;
      }
      usedRef.current = true;
      markSprayUsed();
      clearTimers();
      playingRef.current = false;
      hideAway("idle");
      setEligible(false);
    };

    const onScroll = () => {
      if (navAtTop()) {
        if (
          !playingRef.current &&
          stateRef.current === "idle" &&
          playsRef.current < SPRAY_HAND_MAX_PLAYS &&
          !usedRef.current &&
          introFinished() &&
          firstPaintElapsed() >= SPRAY_HAND_TIMING.afterPaintMs
        ) {
          if (resumeTimer.current !== null) {
            window.clearTimeout(resumeTimer.current);
          }
          resumeTimer.current = window.setTimeout(() => {
            resumeTimer.current = null;
            if (navAtTop() && !playingRef.current) {
              runPlay();
            }
          }, 240);
        }
        return;
      }

      if (resumeTimer.current !== null) {
        window.clearTimeout(resumeTimer.current);
        resumeTimer.current = null;
      }

      if (stateRef.current !== "idle" || playingRef.current) {
        clearTimers();
        playingRef.current = false;
        hideAway("out");
        later(() => hideAway("idle"), SPRAY_HAND_TIMING.exitMs);
      }
    };

    const onResize = () => {
      if (stateRef.current !== "idle") {
        place();
      }
    };

    document.addEventListener("click", onSpray, true);
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);

    if (playsRef.current < SPRAY_HAND_MAX_PLAYS && !usedRef.current) {
      scheduleFirst();
    }

    return () => {
      clearTimers();
      if (resumeTimer.current !== null) {
        window.clearTimeout(resumeTimer.current);
      }
      document.removeEventListener("click", onSpray, true);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      sprayButton()?.classList.remove("is-spray-hand-tap");
    };
  }, [eligible, pathname]);

  if (!eligible || pathname !== "/") {
    return null;
  }

  const visible = state !== "idle";
  const onStage =
    state === "in" || state === "rest" || state === "tap" || state === "hold";
  const transform =
    state === "tap"
      ? `translate3d(-${SPRAY_HAND_TIMING.pressPx}px, -${SPRAY_HAND_TIMING.pressPx}px, 0)`
      : onStage
        ? "translate3d(0, 0, 0)"
        : "translate3d(72px, 88px, 0)";

  return (
    <div
      className="spray-hand-nudge"
      data-spray-hand=""
      data-spray-hand-state={state}
      data-spray-hand-plays={plays}
      aria-hidden="true"
      style={{
        left: box.left,
        top: box.top,
        width: box.width,
        height: SPRAY_HAND_DISPLAY_H,
        opacity: onStage ? 1 : 0,
        visibility: visible ? "visible" : "hidden",
        transform,
        transition:
          state === "prep"
            ? "none"
            : state === "tap"
              ? `transform ${SPRAY_HAND_TIMING.tapMs}ms ${SPRAY_HAND_EASE}, opacity ${SPRAY_HAND_TIMING.exitMs}ms ${SPRAY_HAND_EASE}`
              : `transform ${state === "out" ? SPRAY_HAND_TIMING.exitMs : SPRAY_HAND_TIMING.slideMs}ms ${SPRAY_HAND_EASE}, opacity ${state === "out" ? SPRAY_HAND_TIMING.exitMs : SPRAY_HAND_TIMING.slideMs}ms ${SPRAY_HAND_EASE}`,
      }}
    >
      {/* Decorative overlay: empty alt, no tab stop. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        data-spray-hand-img=""
        src={SPRAY_HAND_SRC}
        srcSet={SPRAY_HAND_SRCSET}
        sizes="65px"
        width={Math.round(box.width)}
        height={SPRAY_HAND_DISPLAY_H}
        alt=""
        draggable={false}
        onLoad={() => {
          placeRef.current?.();
        }}
      />
      {puff.length > 0 ? (
        <span
          className="spray-hand-puff"
          style={{ left: box.tipX, top: box.tipY }}
        >
          {puff.map((particle, index) => (
            <span
              key={`${particle.soft ? "soft" : "crisp"}-${index}`}
              className={
                particle.soft
                  ? "spray-hand-puff-dot is-soft"
                  : "spray-hand-puff-dot"
              }
              style={{
                width: particle.size,
                height: particle.size,
                backgroundColor: particle.colour,
                outline: particle.edged
                  ? "1px solid var(--hero-text)"
                  : undefined,
                ["--puff-dx" as string]: `${particle.dx}px`,
                ["--puff-dy" as string]: `${particle.dy}px`,
                animationDelay: `${particle.delayMs}ms`,
                animationDuration: `${particle.durationMs}ms`,
              }}
            />
          ))}
        </span>
      ) : null}
    </div>
  );
}
