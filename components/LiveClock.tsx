"use client";

import { useEffect, useState } from "react";

/** GMT in winter, BST in summer. Some browsers label winter as "GMT+0" rather than "GMT". */
function formatLondonZone(date: Date) {
  const offset = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    timeZoneName: "shortOffset",
  })
    .formatToParts(date)
    .find((part) => part.type === "timeZoneName")?.value;

  if (offset === "GMT" || offset === "GMT+0") return "GMT";
  if (offset === "GMT+1") return "BST";
  return "UK time";
}

function formatUkTime(date: Date) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hours = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minutes = parts.find((part) => part.type === "minute")?.value ?? "00";

  return `${hours}:${minutes}`;
}

/** Small round separator, optically centred on the cap height of the uppercase text. */
function Dot() {
  return (
    <span
      aria-hidden="true"
      data-footer-dot
      className="mx-[0.5em] inline-block size-[3px] shrink-0 rounded-full bg-current"
    />
  );
}

export function LiveClock({
  location,
  timezone,
}: {
  location: string;
  timezone: string;
}) {
  const [now, setNow] = useState<Date | null>(null);

  useEffect(() => {
    let timer = 0;
    // The clock shows HH:MM, so update on each minute boundary instead of every second.
    const schedule = () => {
      window.clearTimeout(timer);
      const current = new Date();
      setNow(current);
      const delay = (60 - current.getSeconds()) * 1000 - current.getMilliseconds() + 20;
      timer = window.setTimeout(schedule, delay);
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        schedule();
      }
    };
    schedule();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  const stamp = now ? formatUkTime(now) : "";
  const zone = now ? formatLondonZone(now) : timezone;

  return (
    <time
      dateTime={now ? now.toISOString() : undefined}
      aria-label={now ? `Current time in ${location} (${zone})` : `Local time in ${location}`}
      aria-hidden={now ? undefined : true}
      suppressHydrationWarning
    >
      <span className="inline-flex items-center">
        <span>{location}</span>
        <Dot />
        {/* Empty until mounted, so the server HTML never shows a placeholder 00:00.
            The 5ch minimum keeps the footer from shifting when the time appears. */}
        <span
          suppressHydrationWarning
          className="inline-block min-w-[5ch] tabular-nums"
        >
          {stamp}
        </span>
      </span>
    </time>
  );
}
