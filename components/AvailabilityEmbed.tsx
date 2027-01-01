"use client";

import { useEffect, useRef, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { copySiteEmail } from "@/components/CopyEmailButton";
import { CAL_BOOKING_PATH, CAL_BOOKING_URL } from "@/lib/site";
import { FAIL_CAL_FLAG, useFailFlag } from "@/lib/failFlags";

const CAL_NAMESPACE = "discovery";
const CAL_READY_MS = 6000;

// 12% warm cream #FFF9E6 mixed over navy #13014C. Available day cells use
// cal-bg-emphasis and cal-bg-subtle, so both stay on this mix.
const creamOnNavy12 = "color-mix(in srgb, #FFF9E6 12%, #13014C)";

const darkThemeVars = {
  "cal-brand": "#FFF9E6",
  "cal-brand-emphasis": "#FFF9E6",
  "cal-brand-text": "#13014C",
  "cal-brand-subtle": "#E1DBC8",
  "cal-brand-accent": "#13014C",
  "cal-text": "#FFF9E6",
  "cal-text-emphasis": "#FFF9E6",
  "cal-text-subtle": "rgb(255 249 230 / 0.4)",
  "cal-text-muted": "rgb(255 249 230 / 0.4)",
  "cal-text-inverted": "#13014C",
  "cal-bg": "#13014C",
  "cal-bg-emphasis": creamOnNavy12,
  "cal-bg-subtle": creamOnNavy12,
  "cal-bg-muted": "#13014C",
  "cal-bg-inverted": "#FFF9E6",
  "cal-border": "rgb(255 249 230 / 0.12)",
  "cal-border-emphasis": "rgb(255 249 230 / 0.12)",
  "cal-border-subtle": "rgb(255 249 230 / 0.12)",
  "cal-border-muted": "rgb(255 249 230 / 0.12)",
  "cal-border-booker": "transparent",
  "cal-border-booker-width": "0px",
  radius: "0.25rem",
} as const;

function CalendarFallback() {
  const [emailState, setEmailState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  return (
    <div
      role="status"
      data-cal-fallback=""
      className="flex min-h-[640px] w-full flex-1 flex-col items-center justify-center gap-5 bg-brand-blue px-6 text-center"
    >
      <p className="type-body text-cream-1">The calendar is taking a moment.</p>
      <a
        href={CAL_BOOKING_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-[4px] bg-cream-1 px-5 type-link text-brand-blue transition-opacity duration-[400ms] ease-in-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-brand-blue"
      >
        Book on Cal.com
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button
        type="button"
        className="type-link text-cream-1 underline decoration-cream-1/50 underline-offset-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-brand-blue"
        onClick={() => {
          void copySiteEmail().then((ok) => {
            setEmailState(ok ? "copied" : "failed");
          });
        }}
      >
        {emailState === "copied"
          ? "Email copied"
          : emailState === "failed"
            ? "Copy failed"
            : "Email instead"}
      </button>
    </div>
  );
}

export function AvailabilityEmbed() {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const blockCal = useFailFlag(FAIL_CAL_FLAG);

  useEffect(() => {
    if (blockCal) {
      return;
    }

    let cancelled = false;

    void (async () => {
      try {
        const cal = await getCalApi({ namespace: CAL_NAMESPACE });
        if (cancelled) {
          return;
        }

        cal("ui", {
          theme: "dark",
          hideEventTypeDetails: false,
          cssVarsPerTheme: {
            dark: darkThemeVars,
            light: darkThemeVars,
          },
        });
      } catch {
        if (!cancelled) {
          setFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [blockCal]);

  useEffect(() => {
    const started = window.setTimeout(() => {
      if (!ready) {
        setFailed(true);
      }
    }, CAL_READY_MS);

    return () => window.clearTimeout(started);
  }, [ready]);

  useEffect(() => {
    if (blockCal || failed) {
      return;
    }

    const root = rootRef.current;
    if (!root) {
      return;
    }

    const markReady = () => {
      if (root.querySelector("iframe, cal-inline")) {
        setReady(true);
      }
    };

    markReady();
    const observer = new MutationObserver(markReady);
    observer.observe(root, { childList: true, subtree: true });

    const onScriptError = (event: Event) => {
      const target = event.target;
      if (
        target instanceof HTMLScriptElement &&
        target.src.includes("cal.com")
      ) {
        setFailed(true);
      }
    };
    window.addEventListener("error", onScriptError, true);

    return () => {
      observer.disconnect();
      window.removeEventListener("error", onScriptError, true);
    };
  }, [blockCal, failed]);

  if (failed) {
    return <CalendarFallback />;
  }

  return (
    <div
      ref={rootRef}
      className="h-full min-h-[640px] w-full bg-brand-blue [&_iframe]:outline-none"
      data-cal-embed=""
      data-cal-bg="#13014C"
      data-cal-day-bg={creamOnNavy12}
    >
      {blockCal ? null : (
        <Cal
          namespace={CAL_NAMESPACE}
          calLink={CAL_BOOKING_PATH}
          className="h-full min-h-[640px] w-full"
          style={{
            width: "100%",
            height: "100%",
            minHeight: "640px",
            overflow: "auto",
          }}
          config={{
            layout: "month_view",
            theme: "dark",
            useSlotsViewOnSmallScreen: "true",
          }}
        />
      )}
    </div>
  );
}
