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
