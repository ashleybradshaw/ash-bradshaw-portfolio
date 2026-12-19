"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePrefersReducedMotion } from "@/lib/usePrefersReducedMotion";
import type { BallPoolHandle } from "@/lib/ballPool/startBallPool";

type Status = "standby" | "loading" | "live" | "paused";

const STATUS_LABEL: Record<Status, string> = {
  standby: "Standby",
  loading: "Loading",
  live: "Live",
  paused: "Paused",
};

const controlClass =
  "inline-flex h-9 items-center whitespace-nowrap rounded-[4px] border border-[var(--hero-text)] px-2.5 sm:px-3.5 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.06em] text-[var(--hero-text)] transition-[background-color,color,transform] duration-200 ease-out hover:bg-[var(--hero-text)] hover:text-[var(--hero-bg)] active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)] motion-reduce:active:scale-100";

/** Decorative preview balls shown before play and while paused. Pure CSS, no physics. */
const PREVIEW_BALLS = [
  { left: "8%", size: 72, outline: false },
  { left: "22%", size: 44, outline: true },
  { left: "34%", size: 96, outline: true },
  { left: "49%", size: 56, outline: false },
  { left: "61%", size: 84, outline: false },
  { left: "74%", size: 40, outline: true },
  { left: "84%", size: 66, outline: true },
];

function PreviewBalls() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      {PREVIEW_BALLS.map((ball) => (
        <span
          key={ball.left}
          className="absolute bottom-0 rounded-full transition-[background-color,border-color] duration-[400ms] ease-in-out [--ball-pool-preview-scale:0.6] md:[--ball-pool-preview-scale:1]"
          style={{
            left: ball.left,
            width: `calc(${ball.size}px * var(--ball-pool-preview-scale, 1))`,
            height: `calc(${ball.size}px * var(--ball-pool-preview-scale, 1))`,
            marginBottom: ball.outline ? 10 : 0,
            backgroundColor: ball.outline ? "var(--hero-bg)" : "var(--hero-text)",
            border: ball.outline ? "3px solid var(--hero-text)" : "none",
          }}
        />
      ))}
    </div>
  );
}

/**
 * Ball pool playground beside the featured note on /field-notes.
 * matter-js is only dynamically imported after "Click to play".
 */
export function BallPoolSandbox() {
  const reduceMotion = usePrefersReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const handleRef = useRef<BallPoolHandle | null>(null);
  const [status, setStatus] = useState<Status>("standby");
  const mountedRef = useRef(true);
  const reduceRef = useRef(reduceMotion);

  useEffect(() => {
    reduceRef.current = reduceMotion;
  }, [reduceMotion]);

  const stop = useCallback(() => {
    handleRef.current?.destroy();
    handleRef.current = null;
  }, []);

  const play = async () => {
    if (status !== "standby" || !stageRef.current) return;
    setStatus("loading");
    try {
      const { startBallPool } = await import("@/lib/ballPool/startBallPool");
      if (!mountedRef.current || !stageRef.current || reduceRef.current) {
        setStatus("standby");
        return;
      }
      handleRef.current = startBallPool(stageRef.current);
      setStatus("live");
    } catch {
      setStatus("standby");
    }
  };

  // Reduced motion: tear down any running pool and show the calm paused frame.
  // Reset to standby so turning reduced motion back off shows "Click to play"
  // instead of a stale "live" state with no canvas.
  const [prevReduceMotion, setPrevReduceMotion] = useState(reduceMotion);
  if (reduceMotion !== prevReduceMotion) {
    setPrevReduceMotion(reduceMotion);
    if (reduceMotion) {
      setStatus("standby");
    }
  }

  useEffect(() => {
    if (reduceMotion) {
      stop();
    }
  }, [reduceMotion, stop]);

  // Full cleanup on unmount.
  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      stop();
    };
  }, [stop]);

  const shown: Status = reduceMotion ? "paused" : status;
  const live = shown === "live";

  return (
    <section
      aria-label="Ball pool playground"
      data-ball-pool=""
      data-ball-pool-status={shown}
      className="flex h-full w-full flex-col"
    >
        <div className="flex h-full flex-col overflow-hidden rounded-[4px] border border-cream-3 bg-[var(--hero-bg)] text-[var(--hero-text)] transition-[background-color,color] duration-[400ms] ease-in-out">
          <div className="flex min-h-[61px] flex-nowrap items-center justify-between gap-2 border-b border-[var(--hero-border)] px-4 py-2 transition-colors duration-[400ms] ease-in-out md:px-5">
            <p className="flex shrink-0 items-center gap-2 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] sm:gap-3">
              <span>Ball pool</span>
              <span
                aria-hidden="true"
                className="inline-block size-1.5 rounded-full bg-[var(--hero-text)]"
                style={{ opacity: live ? 1 : 0.4 }}
              />
              <span data-ball-pool-status-label className="text-[var(--hero-muted)]">
                {STATUS_LABEL[shown]}
              </span>
            </p>
            <div className="flex items-center gap-2">
              {live ? (
                <>
                  <button
                    type="button"
                    data-ui-sound=""
                    data-ball-pool-add=""
                    className={`${controlClass} max-md:hidden`}
                    onClick={() => handleRef.current?.addBalls(6)}
                  >
                    Add balls
                  </button>
                  <button
                    type="button"
                    data-ui-sound=""
                    className={`${controlClass} max-md:h-11 max-md:min-w-11 max-md:justify-center`}
                    onClick={() => handleRef.current?.reset()}
                  >
                    Reset
                  </button>
                </>
              ) : null}
            </div>
          </div>

          <div
            ref={stageRef}
            className="relative h-[280px] w-full md:h-[360px] lg:h-auto lg:min-h-0 lg:flex-1 [&_canvas]:[touch-action:pan-y]"
          >
            {!live ? <PreviewBalls /> : null}

            {!live ? (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 px-5 text-center">
                {shown === "paused" ? (
                  <p className="rounded-[4px] bg-[var(--hero-bg)] px-4 py-2 font-display text-[22px] font-bold uppercase leading-7 tracking-[-0.01em] md:text-[28px]">
                    Playground paused
                  </p>
                ) : (
                  <>
                    <button
                      type="button"
                      data-ui-sound=""
                      data-ball-pool-play=""
                      disabled={shown === "loading"}
                      onClick={play}
                      className="inline-flex h-12 items-center rounded-[4px] bg-[var(--hero-text)] px-6 font-sans text-[13px] font-bold uppercase leading-4 tracking-[0.08em] text-[var(--hero-bg)] transition-[transform,opacity] duration-200 ease-out hover:opacity-90 active:scale-[0.99] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)] disabled:opacity-70"
                    >
                      {shown === "loading" ? "Loading" : "Click to play"}
                    </button>
                    <p className="rounded-[4px] bg-[var(--hero-bg)] px-3 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.06em] text-[var(--hero-muted)]">
                      Drag the balls around
                    </p>
                  </>
                )}
              </div>
            ) : null}
          </div>
        </div>
    </section>
  );
}
