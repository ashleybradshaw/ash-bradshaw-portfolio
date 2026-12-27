import Link from "next/link";
import { TextSeparator } from "@/components/TextSeparator";
import { ArrowRight } from "lucide-react";
import {
  AuthorByline,
  CategoryChip,
  DemoChip,
  SubjectChip,
  FieldNoteCover,
  ReadTimeTile,
} from "@/components/field-notes/FieldNoteShared";
import type { FieldNoteSummary } from "@/lib/content/fieldNotes";

const plateClass =
  "group relative flex h-full flex-col overflow-hidden rounded-[4px] border border-cream-3 transition-[transform,border-color,box-shadow] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--hero-on-cream)] hover:shadow-[0_8px_30px_color-mix(in_srgb,var(--hero-on-cream)_14%,transparent)] focus-within:ring-[3px] focus-within:ring-[var(--hero-on-cream)] focus-within:ring-offset-2 focus-within:ring-offset-cream-1";

const titleLinkClass =
  "rounded-[4px] outline-none after:absolute after:inset-0 after:content-['']";

export function FieldNoteCard({
  note,
  index,
  matchedToMoreWork = false,
}: {
  note: FieldNoteSummary;
  index: number;
  /** Article "More Field Notes": frame the card like the Selected Works card in "More of the work" (inset cover at 547/271, same padding and surface). */
  matchedToMoreWork?: boolean;
}) {
  return (
    <article
      className={
        matchedToMoreWork
          ? `${plateClass} bg-cream-2 p-7 md:px-8 lg:px-10 lg:py-7 xl:px-14`
          : `${plateClass} bg-cream-1`
      }
      data-field-note-card={note.slug}
    >
      <FieldNoteCover
        note={note}
        index={index}
        sizes={
          matchedToMoreWork
            ? "(min-width: 1024px) 547px, 100vw"
            : "(max-width: 767px) 100vw, (max-width: 1279px) 50vw, 33vw"
        }
        className={matchedToMoreWork ? "aspect-[547/271]!" : "rounded-b-none"}
      />
      <div
        className={
          matchedToMoreWork
            ? "flex flex-1 flex-col gap-4 pt-4"
            : "flex flex-1 flex-col gap-4 p-5"
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <CategoryChip>{note.category}</CategoryChip>
          {note.subject ? (
            <>
              <TextSeparator />
              <SubjectChip>{note.subject}</SubjectChip>
            </>
          ) : null}
          {note.demo ? (
            <>
              <TextSeparator />
              <DemoChip />
            </>
          ) : null}
        </div>
        <h3 className="font-display text-deck-sm font-bold uppercase leading-[1.2] tracking-[-0.01em] text-text-dark transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)]">
          <Link
            href={`/field-notes/${note.slug}`}
            data-ui-sound=""
            data-field-note-title
            className={titleLinkClass}
          >
            {note.cardTitle ?? note.title}
          </Link>
        </h3>
        <p className="line-clamp-2 font-sans text-base font-normal leading-[1.6] tracking-[-0.01em] text-taupe-ink">
          {note.summary}
        </p>
        <div className="mt-auto flex items-center justify-between gap-4 pt-2">
          <AuthorByline author={note.author} publishedAt={note.publishedAt} size={32} />
          <ReadTimeTile minutes={note.readingTime} />
        </div>
      </div>
    </article>
  );
}

export function FieldNoteFeatured({
  note,
  index,
  besidePool = false,
}: {
  note: FieldNoteSummary;
  index: number;
  /** Stack image over text and, from md, use the compact grid-card scale so the card fits the one-third column beside the ball pool. */
  besidePool?: boolean;
}) {
  return (
    <article
      className={`${plateClass} ${besidePool ? "" : "xl:grid xl:grid-cols-[55%_1fr]"}`}
      data-field-note-featured={note.slug}
    >
      <FieldNoteCover
        note={note}
        index={index}
        priority
        sizes={
          besidePool
            ? "(max-width: 1023px) 100vw, (max-width: 1280px) 33vw, 430px"
            : "(max-width: 1280px) 100vw, 740px"
        }
        className={
          besidePool
            ? "rounded-b-none"
            : "rounded-b-none xl:h-full xl:rounded-b-[4px] xl:rounded-r-none xl:aspect-auto xl:min-h-[380px]"
        }
      />
      <div
        className={
          besidePool
            ? "flex flex-1 flex-col gap-5 p-5 sm:p-8 lg:gap-4 lg:p-5"
            : "flex flex-1 flex-col gap-5 p-5 sm:p-8 xl:justify-center xl:p-10"
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center rounded-[4px] bg-[var(--hero-on-cream)] px-2.5 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-[var(--hero-on-cream-ink)] transition-[background-color,color] duration-[400ms] ease-in-out">
            Featured
          </span>
          <TextSeparator />
          <CategoryChip>{note.category}</CategoryChip>
          {note.subject ? (
            <>
              <TextSeparator />
              <SubjectChip>{note.subject}</SubjectChip>
            </>
          ) : null}
          {note.demo ? (
            <>
              <TextSeparator />
              <DemoChip />
            </>
          ) : null}
        </div>
        <h2
          className={`font-display font-bold uppercase text-text-dark ${
            besidePool
              ? "text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.02em] lg:text-deck-sm lg:leading-[1.2] lg:tracking-[-0.01em]"
              : "text-[clamp(1.75rem,3vw,2.5rem)] leading-[1.1] tracking-[-0.02em]"
          } transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)]`}
        >
          <Link
            href={`/field-notes/${note.slug}`}
            data-ui-sound=""
            data-field-note-title
            className={titleLinkClass}
          >
            {note.cardTitle ?? note.title}
          </Link>
        </h2>
        <p
          className={`line-clamp-2 max-w-[52ch] font-sans font-normal leading-[1.6] tracking-[-0.01em] text-taupe-ink ${
            besidePool ? "text-lead lg:text-base" : "text-lead"
          }`}
        >
          {note.summary}
        </p>
        <div className="mt-auto flex flex-wrap items-center justify-between gap-4 pt-2">
          <AuthorByline author={note.author} publishedAt={note.publishedAt} size={40} />
          <div className="flex items-center gap-4">
            <ReadTimeTile minutes={note.readingTime} />
            <span
              aria-hidden="true"
              className="inline-flex items-center gap-1.5 font-sans text-sm font-bold uppercase leading-5 tracking-[0.04em] text-text-dark"
            >
              Read
              <ArrowRight className="h-4 w-4 transition-transform duration-[400ms] ease-in-out group-hover:translate-x-1" />
            </span>
          </div>
        </div>
      </div>
    </article>
  );
}
