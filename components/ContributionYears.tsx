"use client";

import { useState, type ReactNode } from "react";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";

export type ContributionYearItem = {
  year: number;
  total: number;
  /** Server-rendered heatmap for this year. */
  graph: ReactNode;
  longestStreak: number;
  currentStreak: number;
  busiest: { count: number; label: string } | null;
  activeDays: number;
  totalDays: number;
};

const chipClass =
  "inline-flex w-fit items-center rounded-[4px] border border-cream-3 bg-cream-2";

const chipLabelClass =
  "font-sans text-[11px] font-normal uppercase leading-4 tracking-[0.04em] text-taupe-ink";

function dayWord(n: number) {
  return n === 1 ? "day" : "days";
}

function StatPill({ label, value }: { label: string; value: string }) {
  return (
    <div className={chipClass + " gap-1.5 px-2.5 py-1"}>
      <dt className={chipLabelClass}>{label}</dt>
      <dd className="font-sans text-[13px] font-bold leading-4 text-text-dark">{value}</dd>
    </div>
  );
}

/**
 * Desktop contributions card body: compact header (identity left, total and
 * year right), full-width heatmap, and a pill stats row with the legend and
 * profile link. The year switcher only appears when more than one year has data.
 */
export function ContributionYears({
  items,
  identity,
  legend,
  link,
}: {
  items: ContributionYearItem[];
  identity: ReactNode;
  legend: ReactNode;
  link: ReactNode;
}) {
  const [active, setActive] = useState(0);
  const item = items[active] ?? items[0];
  if (!item) {
    return null;
  }
  const multiYear = items.length > 1;

  const stats: { label: string; value: string }[] = [
    { label: "Longest streak", value: item.longestStreak + " " + dayWord(item.longestStreak) },
    { label: "Current streak", value: item.currentStreak + " " + dayWord(item.currentStreak) },
    {
      label: "Busiest day",
      value: item.busiest ? item.busiest.count + " on " + item.busiest.label : "None yet",
    },
    { label: "Active days", value: item.activeDays + " of " + item.totalDays },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-4">
        {identity}
        <div className="flex shrink-0 items-center gap-3">
          {multiYear ? (
            <div className={chipClass + " gap-0.5 p-0.5"} role="group" aria-label="Contribution year">
              {items.map((entry, index) => {
                const selected = index === active;
                return (
                  <button
                    key={entry.year}
                    type="button"
                    aria-pressed={selected}
                    data-ui-sound="toggle"
                    onClick={() => setActive(index)}
                    className={
                      "inline-flex min-h-11 min-w-11 items-center justify-center rounded-[4px] px-2.5 font-sans text-[12px] font-bold leading-4 tracking-[0.02em] transition-colors duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] " +
                      (selected ? "bg-text-dark text-cream-1" : "text-taupe-ink hover:bg-cream-3/60") +
                      " " +
                      focusRingCream
                    }
                  >
                    {entry.year}
                  </button>
                );
              })}
            </div>
          ) : null}
          <p className="flex items-baseline gap-1.5" aria-live="polite">
            <span className="font-display text-[22px] font-bold leading-none tracking-[-0.02em] text-text-dark">
              {item.total}
            </span>
            <span className={chipLabelClass}>
              {item.total === 1 ? "contribution" : "contributions"} in
            </span>
            {multiYear ? (
              <span className={chipLabelClass + " !text-text-dark"}>{item.year}</span>
            ) : (
              <span
                className={
                  chipClass +
                  " px-2 py-0.5 font-sans text-[11px] font-bold leading-4 tracking-[0.04em] text-text-dark"
                }
              >
                {item.year}
              </span>
            )}
          </p>
        </div>
      </div>

      <div className="rounded-[4px] border border-cream-3 bg-cream-1 px-3 pb-1 pt-2.5">
        {items.map((entry, index) => (
          <div key={entry.year} hidden={index !== active}>
            {entry.graph}
          </div>
        ))}
      </div>

      <div className="-my-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <dl className="flex flex-wrap items-center gap-2">
          {stats.map((stat) => (
            <StatPill key={stat.label} label={stat.label} value={stat.value} />
          ))}
        </dl>
        <div className="ml-auto flex items-center gap-4">
          {legend}
          {link}
        </div>
      </div>
    </div>
  );
}
