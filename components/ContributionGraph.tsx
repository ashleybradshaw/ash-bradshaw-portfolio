import type { CSSProperties } from "react";
import type { ContributionDay } from "@/lib/githubContributions";

/**
 * GitHub-style contribution heatmap in the site's cream and taupe palette.
 * Server rendered, no chart library. Each day cell carries its own tooltip
 * (shown on hover) and a visually hidden label; the grid as a whole is exposed
 * to assistive tech as an image with a summary, and a visually hidden table
 * lists every day for screen reader users.
 */

/** Level 0 is cream-3; 1 to 4 step towards the dark ink of the headings. */
const LEVEL_MIX = [0, 30, 52, 76, 100];

export function levelColor(level: number) {
  const mix = LEVEL_MIX[Math.max(0, Math.min(4, level))];
  return mix === 0
    ? "var(--color-cream-3)"
    : "color-mix(in srgb, var(--color-text-dark) " + mix + "%, var(--color-cream-3))";
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function utc(date: string) {
  return new Date(date + "T00:00:00Z");
}

function tooltipDate(date: string) {
  const d = utc(date);
  return WEEKDAYS[d.getUTCDay()] + " " + d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

function longDate(date: string) {
  const d = utc(date);
  return d.getUTCDate() + " " + MONTHS[d.getUTCMonth()] + " " + d.getUTCFullYear();
}

type Week = (ContributionDay | null)[];

/** Splits days into Sunday-start weeks of 7 slots, padding missing days with null. */
function toWeekColumns(days: readonly ContributionDay[]): Week[] {
  const weeks: Week[] = [];
  for (const day of days) {
    const weekday = utc(day.date).getUTCDay();
    if (weeks.length === 0 || weekday === 0) {
      weeks.push(Array<ContributionDay | null>(7).fill(null));
    }
    weeks[weeks.length - 1][weekday] = day;
  }
  return weeks;
}

export function ContributionGraph({
  days,
  size,
  weeks: weekLimit,
  idPrefix,
}: {
  days: readonly ContributionDay[];
  /** full: full-year grid with month labels. mini: last 30 days, one month label. Both have Mon/Wed/Fri labels and tooltips. */
  size: "full" | "mini";
  /** Keep only the last N weeks. */
  weeks?: number;
  idPrefix: string;
}) {
  let columns = toWeekColumns(days);
  if (weekLimit && columns.length > weekLimit) {
    columns = columns.slice(-weekLimit);
  }
  const shown = columns.flat().filter((d): d is ContributionDay => d !== null);
  if (shown.length === 0) {
    return null;
  }

  const full = size === "full";
  const mini = size === "mini";
  const total = shown.reduce((sum, d) => sum + d.count, 0);
  const summary =
    total + " GitHub contributions from " + longDate(shown[0].date) + " to " + longDate(shown[shown.length - 1].date);

  // Month label on the first column whose week contains the 1st of a month,
  // skipping a label that would collide with the previous one.
  const monthLabels: (string | null)[] = columns.map((week) => {
    const first = week.find((d) => d && utc(d.date).getUTCDate() === 1);
    return first ? MONTHS[utc(first.date).getUTCMonth()] : null;
  });
  if (mini && columns.length > 0 && !monthLabels[0]) {
    const firstDay = columns[0].find((d) => d);
    if (firstDay) monthLabels[0] = MONTHS[utc(firstDay.date).getUTCMonth()];
  }
  let lastLabel = -10;
  monthLabels.forEach((label, i) => {
    if (!label) return;
    if (i - lastLabel < 3) {
      monthLabels[i] = null;
    } else {
      lastLabel = i;
    }
  });

  const vars = {
    "--cg-cols": columns.length,
    "--cg-gap": "3px",
  } as CSSProperties;

  const labelCol = "grid-cols-[auto_minmax(0,1fr)]";
  const dayLabelClass =
    "flex items-center pr-2 font-sans text-[11px] font-normal leading-none text-taupe-ink";

  return (
    <div className="flex min-w-0 flex-col gap-1" style={vars}>
      <div
        tabIndex={0}
        role="region"
        aria-label={full ? "GitHub contributions heatmap, scroll sideways to see the full year" : "GitHub contributions for the last 30 days"}
        className={
          (full
            ? "-mx-1 overflow-x-auto overscroll-x-contain px-1 pb-1 [scrollbar-width:thin]"
            : "max-w-full overflow-x-auto") +
          " rounded-[4px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1"
        }
        data-contribution-scroll={full ? "" : undefined}
        style={mini ? { maxWidth: "100%" } : undefined}
      >
        <div
          role="img"
          aria-label={summary}
          className={"grid gap-y-1.5 " + labelCol + (full ? " min-w-[720px] md:min-w-0" : " w-max")}
        >
          {
            <>
              <span aria-hidden="true" />
              <div
                aria-hidden="true"
                className="grid font-sans text-[11px] font-normal leading-4 text-taupe-ink"
                style={{
                  gridTemplateColumns: mini ? "repeat(var(--cg-cols), 14px)" : "repeat(var(--cg-cols), minmax(0, 1fr))",
                  columnGap: "var(--cg-gap)",
                }}
              >
                {monthLabels.map((label, i) => (
                  <span key={i} className="block whitespace-nowrap">
                    {label}
                  </span>
                ))}
              </div>
            </>
          }

          {
            <div
              aria-hidden="true"
              className="grid"
              style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))", rowGap: "var(--cg-gap)" }}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((row) => (
                <span key={row} className={dayLabelClass}>
                  {row === 1 ? "Mon" : row === 3 ? "Wed" : row === 5 ? "Fri" : ""}
                </span>
              ))}
            </div>
          }

          <div
            className="grid"
            style={{
              gridTemplateColumns: mini ? "repeat(var(--cg-cols), 14px)" : "repeat(var(--cg-cols), minmax(0, 1fr))",
              gap: "var(--cg-gap)",
            }}
          >
            {columns.map((week, wi) => (
              <div
                key={wi}
                className="grid"
                style={{ gridTemplateRows: "repeat(7, minmax(0, 1fr))", gap: "var(--cg-gap)" }}
              >
                {week.map((day, di) =>
                  day ? (
                    <span
                      key={day.date}
                      data-contribution-day={day.date}
                      data-level={day.level}
                      className={
                        "contribution-cell relative block aspect-square w-full " +
                        "rounded-[3px]"
                      }
                      style={{ backgroundColor: levelColor(day.level) }}
                    >
                      {
                        <span
                          className={
                            "contribution-tip pointer-events-none absolute top-[calc(100%+6px)] z-20 hidden w-max flex-col gap-1 rounded-[4px] bg-text-dark px-2.5 py-2 text-left font-sans text-[12px] leading-4 text-cream-1 shadow-[0_6px_20px_rgb(10_1_39/0.18)] " +
                            (wi < 4 ? "left-0" : wi > columns.length - 5 ? "right-0" : "left-1/2 -translate-x-1/2")
                          }
                        >
                          <span className="font-bold">{tooltipDate(day.date)}</span>
                          <span className="flex items-center justify-between gap-4">
                            <span>Contributions</span>
                            <span className="font-bold">{day.count}</span>
                          </span>
                        </span>
                      }
                    </span>
                  ) : (
                    <span key={"empty-" + di} className="block aspect-square w-full" />
                  ),
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {full ? (
        <p className="font-sans text-[11px] font-normal leading-4 text-taupe-ink md:hidden" aria-hidden="true">
          Scroll sideways to see the full year
        </p>
      ) : null}

      {
        // sr-only on a table does not shrink it (tables ignore height: 1px), so an
        // absolute full-year table stayed thousands of px tall and made body a
        // second scroll container. Hash jumps then scrolled body, not the window.
        // The clipping wrapper keeps it 1px while screen readers still read it.
      }
      <div className="sr-only">
      <table className="w-px max-w-px" id={idPrefix + "-contribution-table"}>
        <caption>{summary}</caption>
        <thead>
          <tr>
            <th scope="col">Date</th>
            <th scope="col">Contributions</th>
          </tr>
        </thead>
        <tbody>
          {shown.map((day) => (
            <tr key={day.date}>
              <th scope="row">{tooltipDate(day.date)}</th>
              <td>{day.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </div>
  );
}
