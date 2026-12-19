"use client";

import { useEffect, useState } from "react";
import Cal, { getCalApi } from "@calcom/embed-react";
import { CAL_BOOKING_PATH, CAL_BOOKING_URL } from "@/lib/site";

const CAL_NAMESPACE = "discovery";

const darkThemeVars = {
  "cal-brand": "#FFF9E6",
  "cal-brand-emphasis": "#E1DBC8",
  "cal-brand-text": "#0A0127",
  "cal-brand-subtle": "#A59F8A",
  "cal-brand-accent": "#0A0127",
  "cal-text": "#FFF9E6",
  "cal-text-emphasis": "#FFFFFF",
  "cal-text-subtle": "#E1DBC8",
  "cal-text-muted": "#A59F8A",
  "cal-text-inverted": "#0A0127",
  "cal-bg": "#0A0127",
  "cal-bg-emphasis": "#20086B",
  "cal-bg-subtle": "#13014C",
  "cal-bg-muted": "#0A0127",
  "cal-bg-inverted": "#FFF9E6",
  "cal-border": "rgba(255, 249, 230, 0.28)",
  "cal-border-emphasis": "rgba(255, 249, 230, 0.55)",
  "cal-border-subtle": "rgba(255, 249, 230, 0.18)",
  "cal-border-muted": "rgba(255, 249, 230, 0.1)",
  "cal-border-booker": "transparent",
  "cal-border-booker-width": "0px",
  radius: "0.25rem",
} as const;

export function AvailabilityEmbed() {
  const [failed, setFailed] = useState(false);

  useEffect(() => {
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
      } catch (error) {
        console.error("Cal.com booking embed failed to load", error);
        if (!cancelled) {
          setFailed(true);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (failed) {
    return (
      <div
        role="status"
        className="flex min-h-[640px] w-full flex-1 flex-col items-center justify-center gap-3 bg-[#0A0127] px-6 text-center"
      >
        <p className="font-sans text-base font-normal leading-6 text-cream-1">
          The booking calendar could not load.
        </p>
        <a
          href={CAL_BOOKING_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-11 items-center rounded-[4px] font-sans text-sm font-bold uppercase tracking-[0.08em] text-cream-1 underline decoration-cream-1/50 underline-offset-4 transition-opacity hover:opacity-80 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-cream-1 focus-visible:ring-offset-2 focus-visible:ring-offset-[#13014C]"
        >
          Book on Cal.com (opens in a new tab)
        </a>
      </div>
    );
  }

  return (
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
  );
}
