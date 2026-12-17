"use client";

import { useEffect, useState } from "react";

function formatUkStamp(date: Date, location: string, timezone: string) {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Europe/London",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const hours = parts.find((part) => part.type === "hour")?.value ?? "00";
  const minutes = parts.find((part) => part.type === "minute")?.value ?? "00";

  return `${location} • ${timezone} • ${hours}:${minutes}`;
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

  const stamp = now
    ? formatUkStamp(now, location, timezone)
    : `${location} • ${timezone} • 00:00`;

  return (
    <time
      dateTime={now ? now.toISOString() : undefined}
      aria-label={`Current time in ${location} (${timezone})`}
      suppressHydrationWarning
    >
      {stamp}
    </time>
  );
}
