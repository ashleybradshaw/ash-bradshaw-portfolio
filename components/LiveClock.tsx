"use client";

import { useEffect, useState } from "react";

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
    const tick = () => setNow(new Date());
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const stamp = now ? formatUkTime(now) : "00:00";

  return (
    <time
      dateTime={now ? now.toISOString() : undefined}
      aria-label={`Current time in ${location} (${timezone})`}
      suppressHydrationWarning
    >
      <span className="inline-flex items-center">
        <span>{location}</span>
        <Dot />
        <span suppressHydrationWarning>{stamp}</span>
      </span>
    </time>
  );
}
