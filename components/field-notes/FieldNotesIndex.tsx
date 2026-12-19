"use client";

import { Fragment, useMemo, useRef, useState, type KeyboardEvent } from "react";
import { TextSeparator } from "@/components/TextSeparator";
import { FieldNoteCard, FieldNoteFeatured } from "@/components/field-notes/FieldNoteCards";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";
import { BallPoolSandbox } from "@/components/field-notes/BallPoolSandbox";
import { ScrollFocal } from "@/components/ScrollFocal";
import {
  type FieldNoteCategory,
  type FieldNoteSummary,
} from "@/lib/content/fieldNotes";
import { pickFeaturedFieldNote } from "@/lib/content/fieldNotePick";

type Filter = "All" | FieldNoteCategory;

export function FieldNotesIndex({
  notes,
  categories,
}: {
  notes: FieldNoteSummary[];
  categories: FieldNoteCategory[];
}) {
  const [filter, setFilter] = useState<Filter>("All");
  const filterRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const order = useMemo(() => new Map(notes.map((note, i) => [note.slug, i])), [notes]);

  const visible = useMemo(
    () => (filter === "All" ? notes : notes.filter((note) => note.category === filter)),
    [filter, notes],
  );
  const featured = pickFeaturedFieldNote(visible);
  const rest = visible.filter((note) => note.slug !== featured?.slug);
  const filters: Filter[] = ["All", ...categories];

  // Focus stays on the chosen filter; the aria-live count announces the result.
  const choose = (next: Filter) => {
    setFilter(next);
  };

  // Radiogroup pattern: arrow keys move between filters and select, Home/End jump to the ends.
  const onFilterKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = filters.length - 1;
    let next: number;
    switch (event.key) {
      case "ArrowRight":
      case "ArrowDown":
        next = index === last ? 0 : index + 1;
        break;
      case "ArrowLeft":
      case "ArrowUp":
        next = index === 0 ? last : index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }
    event.preventDefault();
    choose(filters[next]);
    filterRefs.current[next]?.focus();
  };

  const countLabel = `${visible.length} ${visible.length === 1 ? "note" : "notes"}`;

  return (
    <div className="flex flex-col gap-10 md:gap-12">
      <div className="flex flex-col gap-4 min-[834px]:flex-row min-[834px]:items-center min-[834px]:justify-between">
        <div
          role="radiogroup"
          aria-label="Filter Field Notes by category"
          className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:-mx-8 sm:px-8 min-[834px]:mx-0 min-[834px]:flex-wrap min-[834px]:overflow-visible min-[834px]:px-0 lg:-mx-0"
        >
          {filters.map((item, index) => {
            const active = item === filter;
            return (
              <Fragment key={item}>
              {index > 0 ? <TextSeparator /> : null}
              <button
                type="button"
                role="radio"
                aria-checked={active}
                tabIndex={active ? 0 : -1}
                ref={(node) => {
                  filterRefs.current[index] = node;
                }}
                onKeyDown={(event) => onFilterKeyDown(event, index)}
                data-ui-sound=""
                data-field-note-filter={item}
                onClick={() => choose(item)}
                className={`inline-flex shrink-0 cursor-pointer items-center rounded-[4px] border px-3.5 py-2 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] transition-[background-color,color,border-color,opacity] duration-[400ms] ease-in-out ${focusRingCream} ${
                  active
                    ? "border-[var(--hero-accent)] bg-[var(--hero-accent)] text-[var(--hero-on-accent)]"
                    : "border-cream-3 bg-cream-1 text-taupe-ink hover:border-[var(--hero-accent)] hover:text-text-dark"
                }`}
              >
                {item}
              </button>
              </Fragment>
            );
          })}
        </div>
        <p
          data-field-note-count
          className="shrink-0 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-taupe-ink"
        >
          {countLabel}
        </p>
        <p className="sr-only" aria-live="polite">
          Showing {visible.length} of {notes.length} notes
        </p>
      </div>

      <div className="flex flex-col gap-8 md:gap-10">
        {/* Featured note (1/3) left, ball pool (2/3) right from lg; stacked below lg. */}
        <div
          data-field-notes-featured-row
          className="grid grid-cols-1 gap-6 lg:grid-cols-3 lg:items-stretch"
        >
          <div className="min-w-0 lg:col-span-1">
            {featured ? (
              <ScrollFocal key={`featured-${featured.slug}`} className="h-full [&>article]:h-full">
                <FieldNoteFeatured
                  note={featured}
                  index={order.get(featured.slug) ?? 0}
                  besidePool
                />
              </ScrollFocal>
            ) : (
              <p className="font-sans text-base font-normal leading-6 text-taupe-ink">
                No notes in this category yet.
              </p>
            )}
          </div>
          <div className="min-w-0 lg:col-span-2 lg:h-full">
            <BallPoolSandbox />
          </div>
        </div>

        {rest.length > 0 ? (
          <ul className="grid grid-cols-1 gap-6 min-[834px]:grid-cols-2 xl:grid-cols-3">
            {rest.map((note) => (
              <li key={note.slug} className="min-w-0">
                <ScrollFocal className="h-full" entryEnd="start 80%">
                  <FieldNoteCard note={note} index={order.get(note.slug) ?? 0} />
                </ScrollFocal>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </div>
  );
}
