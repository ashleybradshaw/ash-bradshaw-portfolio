/**
 * GitHub contribution calendar, read at build time from the public, no-key
 * contributions page and refreshed daily (ISR). Returns null on any failure so
 * the Activity section can fall back to an empty state.
 */

export type ContributionDay = {
  date: string;
  count: number;
  level: number;
};

export type GithubContributions = {
  /** Total stated by GitHub for the last year. */
  total: number;
  days: ContributionDay[];
};

const DAY_MS = 86_400_000;

function decode(text: string) {
  return text
    .replace(/&amp;/g, "&")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

export function parseContributions(html: string): GithubContributions | null {
  const tips = new Map<string, string>();
  for (const m of html.matchAll(/<tool-tip\b([^>]*)>([\s\S]*?)<\/tool-tip>/g)) {
    const target = /\bfor="([^"]+)"/.exec(m[1]);
    if (target) {
      tips.set(target[1], decode(m[2].trim()));
    }
  }

  const days: ContributionDay[] = [];
  let matchedTips = 0;
  for (const m of html.matchAll(/<td\b([^>]*)>/g)) {
    const attrs = m[1];
    if (!attrs.includes("ContributionCalendar-day")) {
      continue;
    }
    const date = /data-date="(\d{4}-\d{2}-\d{2})"/.exec(attrs)?.[1];
    const id = /\bid="([^"]+)"/.exec(attrs)?.[1];
    const level = Number(/data-level="(\d)"/.exec(attrs)?.[1] ?? "0");
    if (!date || !id) {
      continue;
    }
    const tip = tips.get(id) ?? "";
    // GitHub tooltips read "3 contributions on ..." or "No contributions on ...".
    const countMatch = /^(\d[\d,]*) contributions?\b/.exec(tip);
    const noContributions = /^No contributions?\b/i.test(tip);
    if (countMatch || noContributions) {
      matchedTips += 1;
    }
    const count = countMatch ? Number(countMatch[1].replace(/,/g, "")) : 0;
    days.push({ date, count, level });
  }

  if (days.length < 7) {
    return null;
  }

  // If the tooltip markup drifts, most days would silently read as 0. Treat
  // that as a failure so the Activity section shows its unavailable fallback.
  if (matchedTips < days.length * 0.9) {
    console.error(
      "GitHub contributions: only " + matchedTips + " of " + days.length +
        " day tooltips parsed, markup may have changed",
    );
    return null;
  }

  days.sort((a, b) => a.date.localeCompare(b.date));

  const heading = /([\d,]+)\s+contributions?\s+in the last year/.exec(html);
  const summed = days.reduce((sum, day) => sum + day.count, 0);
  const total = heading ? Number(heading[1].replace(/,/g, "")) : summed;

  return { total, days };
}

export async function getGithubContributions(
  user: string,
): Promise<GithubContributions | null> {
  try {
    const response = await fetch(
      "https://github.com/users/" + encodeURIComponent(user) + "/contributions",
      {
        headers: { Accept: "text/html", "X-Requested-With": "XMLHttpRequest" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) {
      console.error("GitHub contributions request failed with status " + response.status);
      return null;
    }
    return parseContributions(await response.text());
  } catch (error) {
    console.error("GitHub contributions request failed", error);
    return null;
  }
}

export type ContributionWeek = {
  /** Sunday that starts the week, YYYY-MM-DD. */
  start: string;
  count: number;
};

/** Groups days into Sunday-start weeks, oldest first. */
export function toWeeks(days: readonly ContributionDay[]): ContributionWeek[] {
  const weeks: ContributionWeek[] = [];
  for (const day of days) {
    const d = new Date(day.date + "T00:00:00Z");
    const start = new Date(d.getTime() - d.getUTCDay() * DAY_MS)
      .toISOString()
      .slice(0, 10);
    const last = weeks[weeks.length - 1];
    if (last && last.start === start) {
      last.count += day.count;
    } else {
      weeks.push({ start, count: day.count });
    }
  }
  return weeks;
}

export type GithubYear = GithubContributions & { year: number };

/**
 * Contributions for one calendar year, from the public contributions page with
 * from/to dates. Days outside the year (the calendar pads to full weeks) are
 * dropped. Returns null on failure.
 */
export async function getGithubContributionsForYear(
  user: string,
  year: number,
): Promise<GithubYear | null> {
  try {
    const response = await fetch(
      "https://github.com/users/" +
        encodeURIComponent(user) +
        "/contributions?from=" + year + "-01-01&to=" + year + "-12-31",
      {
        headers: { Accept: "text/html", "X-Requested-With": "XMLHttpRequest" },
        next: { revalidate: 86400 },
        signal: AbortSignal.timeout(8000),
      },
    );
    if (!response.ok) {
      console.error(
        "GitHub contributions for " + year + " request failed with status " + response.status,
      );
      return null;
    }
    const parsed = parseContributions(await response.text());
    if (!parsed) {
      return null;
    }
    const days = parsed.days.filter((d) => d.date.startsWith(year + "-"));
    if (days.length === 0) {
      return null;
    }
    const total = days.reduce((sum, d) => sum + d.count, 0);
    return { year, total, days };
  } catch (error) {
    console.error("GitHub contributions for " + year + " request failed", error);
    return null;
  }
}
