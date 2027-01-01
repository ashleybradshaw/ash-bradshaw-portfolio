import { NextResponse } from "next/server";
import { getGithubContributions } from "@/lib/githubContributions";
import { socialProfiles } from "@/content/activity";
import type { ContributionDay } from "@/lib/githubContributions";

function longestStreak(days: readonly { count: number }[]) {
  let best = 0;
  let run = 0;
  for (const day of days) {
    run = day.count > 0 ? run + 1 : 0;
    if (run > best) best = run;
  }
  return best;
}

function currentStreak(days: readonly ContributionDay[]) {
  let i = days.length - 1;
  if (i >= 0 && days[i].count === 0) i -= 1;
  let run = 0;
  while (i >= 0 && days[i].count > 0) {
    run += 1;
    i -= 1;
  }
  return run;
}

function shortDate(iso: string) {
  const d = new Date(iso + "T00:00:00Z");
  const months = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "May",
    "Jun",
    "Jul",
    "Aug",
    "Sep",
    "Oct",
    "Nov",
    "Dec",
  ];
  return d.getUTCDate() + " " + months[d.getUTCMonth()];
}

export async function GET() {
  const data = await getGithubContributions(socialProfiles.github.handle);
  if (!data || data.days.length === 0) {
    return NextResponse.json(null, { status: 503 });
  }

  const days = data.days;
  let busiest: ContributionDay | null = null;
  for (const day of days) {
    if (day.count > 0 && (!busiest || day.count > busiest.count)) {
      busiest = day;
    }
  }

  return NextResponse.json({
    days,
    total: data.total,
    stats: {
      longestStreak: longestStreak(days),
      currentStreak: currentStreak(days),
      busiest: busiest
        ? { count: busiest.count, label: shortDate(busiest.date) }
        : null,
      activeDays: days.filter((day) => day.count > 0).length,
    },
  });
}
