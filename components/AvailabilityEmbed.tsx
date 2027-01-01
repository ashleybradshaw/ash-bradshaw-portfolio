"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { copySiteEmail } from "@/components/CopyEmailButton";
import {
  BOOKING_CREAM,
  BOOKING_DAY_BG,
  bookingCalThemeVars,
} from "@/lib/bookingDialogTheme";
import { CAL_BOOKING_PATH, CAL_BOOKING_URL } from "@/lib/site";
import { FAIL_CAL_FLAG, useFailFlag } from "@/lib/failFlags";

const CAL_NAMESPACE = "discovery";
const CAL_READY_MS = 6000;

function CalendarFallback() {
  const [emailState, setEmailState] = useState<"idle" | "copied" | "failed">(
    "idle",
  );

  return (
    <div
      role="status"
      data-cal-fallback=""
      className="flex min-h-[640px] w-full flex-1 flex-col items-center justify-center gap-5 bg-cream-1 px-6 text-center"
    >
      <p className="type-body text-text-dark">The calendar is taking a moment.</p>
      <a
        href={CAL_BOOKING_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex min-h-11 items-center rounded-[4px] bg-text-dark px-5 type-link text-cream-1 transition-opacity duration-[400ms] ease-in-out hover:opacity-90 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
      >
        Book on Cal.com
        <span className="sr-only"> (opens in a new tab)</span>
      </a>
      <button
        type="button"
        className="type-link text-text-dark underline decoration-taupe-ink/50 underline-offset-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-brand-red focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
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

export function AvailabilityEmbed({
  accent,
  heroBg,
}: {
  accent: string;
  heroBg: string;
}) {
  const [failed, setFailed] = useState(false);
  const [ready, setReady] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const blockCal = useFailFlag(FAIL_CAL_FLAG);
  const themeVars = useMemo(() => bookingCalThemeVars(accent), [accent]);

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
          theme: "light",
          hideEventTypeDetails: false,
          cssVarsPerTheme: {
            light: themeVars,
            dark: themeVars,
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
  }, [blockCal, themeVars]);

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
      className="h-full min-h-[640px] w-full bg-cream-1 [&_iframe]:outline-none"
      data-cal-embed=""
      data-cal-bg={BOOKING_CREAM}
      data-cal-day-bg={BOOKING_DAY_BG}
      data-cal-accent={accent}
      data-cal-hero={heroBg}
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
            theme: "light",
            useSlotsViewOnSmallScreen: "true",
          }}
        />
      )}
    </div>
  );
}
