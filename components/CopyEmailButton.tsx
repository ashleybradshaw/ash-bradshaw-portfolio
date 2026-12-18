"use client";

import { useEffect, useRef, useState, type MouseEvent } from "react";

const ADDRESS_CODES = [
  97, 115, 104, 108, 101, 121, 106, 111, 104, 110, 98, 114, 97, 100, 115, 104,
  97, 119, 64, 103, 109, 97, 105, 108, 46, 99, 111, 109,
] as const;

type CopyState = "idle" | "copied" | "failed";

const LABELS: Record<CopyState, string> = {
  idle: "Copy email",
  copied: "Email copied",
  failed: "Copy failed",
};

const LIVE: Record<CopyState, string> = {
  idle: "",
  copied: "Email address copied",
  failed: "Couldn't copy the email address",
};

const CREAM = "#FFF9E6";
const FALLBACK_COLORS = ["#FF0E00", "#13014C", CREAM] as const;

function randomInRange(min: number, max: number) {
  return Math.random() * (max - min) + min;
}

function readSprayColors(): string[] {
  const styles = getComputedStyle(document.documentElement);
  const colors = ["--hero-bg", "--hero-accent", "--hero-on-accent"]
    .map((name) => styles.getPropertyValue(name).trim())
    .filter(Boolean);
  colors.push(CREAM);
  return colors.length > 1 ? colors : [...FALLBACK_COLORS];
}

async function fireConfetti(origin: { x: number; y: number }) {
  const confetti = (await import("canvas-confetti")).default;
  const count = 200;
  const angle = randomInRange(55, 125);
  const colors = readSprayColors();

  const fire = (
    particleRatio: number,
    opts: {
      spread: number;
      startVelocity?: number;
      decay?: number;
      scalar?: number;
    },
  ) => {
    confetti({
      ...opts,
      particleCount: Math.floor(count * particleRatio),
      angle,
      origin,
      colors,
      disableForReducedMotion: true,
    });
  };

  fire(0.25, { spread: 26, startVelocity: 55 });
  fire(0.2, { spread: 60 });
  fire(0.35, { spread: 100, decay: 0.91, scalar: 0.8 });
  fire(0.1, { spread: 120, startVelocity: 25, decay: 0.92, scalar: 1.2 });
  fire(0.1, { spread: 120, startVelocity: 45 });
}

export function CopyEmailButton() {
  const [state, setState] = useState<CopyState>("idle");
  const timerRef = useRef<number | null>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current);
      }
    };
  }, []);

  function flash(next: Exclude<CopyState, "idle">) {
    setState(next);
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
    }
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null;
      setState("idle");
    }, 2000);
  }

  async function onCopy(event: MouseEvent<HTMLButtonElement>) {
    const clipboard = navigator.clipboard;
    if (!clipboard?.writeText) {
      flash("failed");
      return;
    }

    try {
      const address = String.fromCharCode(...ADDRESS_CODES);
      await clipboard.writeText(address);
      flash("copied");

      const button = buttonRef.current ?? event.currentTarget;
      const rect = button.getBoundingClientRect();
      const origin = {
        x: (rect.left + rect.width / 2) / window.innerWidth,
        y: (rect.top + rect.height / 2) / window.innerHeight,
      };
      void fireConfetti(origin);
    } catch {
      flash("failed");
    }
  }

  return (
    <button
      ref={buttonRef}
      type="button"
      data-ui-sound="copy-email"
      aria-label="Copy email address"
      onClick={onCopy}
      className="inline-flex items-center justify-center rounded-[4px] border border-[var(--hero-on-cream)] bg-cream-1 px-5 py-2.5 font-sans text-base font-bold uppercase leading-6 tracking-[-0.01em] text-[var(--hero-on-cream)] shadow-[0_4px_30px_color-mix(in_srgb,var(--hero-on-cream)_20%,transparent)] transition-[background-color,color,border-color,box-shadow,transform,opacity] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:bg-[var(--hero-on-cream)] hover:text-[var(--hero-on-cream-ink)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
    >
      <span className="grid">
        {(Object.keys(LABELS) as CopyState[]).map((key) => (
          <span
            key={key}
            aria-hidden="true"
            className={`col-start-1 row-start-1 ${state === key ? "" : "invisible"}`}
          >
            {LABELS[key]}
          </span>
        ))}
      </span>
      <span className="sr-only" aria-live="polite">
        {LIVE[state]}
      </span>
    </button>
  );
}
