"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";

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

export function CopyEmailButton() {
  const [state, setState] = useState<CopyState>("idle");
  const timerRef = useRef<number | null>(null);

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

  async function onCopy() {
    const clipboard = navigator.clipboard;
    if (!clipboard?.writeText) {
      flash("failed");
      return;
    }

    try {
      const address = String.fromCharCode(...ADDRESS_CODES);
      await clipboard.writeText(address);
      flash("copied");
    } catch {
      flash("failed");
    }
  }

  return (
    <button
      type="button"
      aria-label="Copy email address"
      onClick={onCopy}
      className="inline-flex items-center justify-center gap-2 rounded-[4px] border border-brand-blue bg-transparent px-5 py-2.5 font-sans text-base font-bold uppercase leading-6 tracking-[-0.01em] text-brand-blue transition-[background-color,color,transform] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:bg-brand-blue hover:text-cream-1 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-blue focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
    >
      {state === "copied" ? (
        <Check size={16} aria-hidden="true" />
      ) : (
        <Copy size={16} aria-hidden="true" />
      )}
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
