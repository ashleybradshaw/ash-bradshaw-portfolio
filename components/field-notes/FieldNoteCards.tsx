import Link from "next/link";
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
  "group relative flex h-full flex-col overflow-hidden rounded-[4px] border border-cream-3 bg-cream-1 transition-[transform,border-color,box-shadow] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--hero-accent)] hover:shadow-[0_8px_30px_color-mix(in_srgb,var(--hero-accent)_14%,transparent)] focus-within:ring-[3px] focus-within:ring-[var(--hero-accent)] focus-within:ring-offset-2 focus-within:ring-offset-cream-1";

const titleLinkClass =
  "rounded-[4px] outline-none after:absolute after:inset-0 after:content-['']";

export function FieldNoteCard({
  note,
  index,
}: {
  note: FieldNoteSummary;
  index: number;
}) {
  return (
    <article className={plateClass} data-field-note-card={note.slug}>
      <FieldNoteCover note={note} index={index} sizes="(max-width: 834px) 100vw, (max-width: 1280px) 50vw, 33vw" className="rounded-b-none" />
      <div className="flex flex-1 flex-col gap-4 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <CategoryChip>{note.category}</CategoryChip>
          {note.subject ? <SubjectChip>{note.subject}</SubjectChip> : null}
          {note.demo ? <DemoChip /> : null}
        </div>
        <h3 className="font-display text-[20px] font-bold uppercase leading-[1.2] tracking-[-0.01em] text-text-dark transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)]">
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
}: {
  note: FieldNoteSummary;
  index: number;
}) {
  return (
    <article
      className={`${plateClass} xl:grid xl:grid-cols-[55%_1fr]`}
      data-field-note-featured={note.slug}
    >
      <FieldNoteCover
        note={note}
        index={index}
        priority
        sizes="(max-width: 1280px) 100vw, 740px"
        className="rounded-b-none xl:h-full xl:rounded-b-[4px] xl:rounded-r-none xl:aspect-auto xl:min-h-[380px]"
      />
      <div className="flex flex-1 flex-col gap-5 p-5 sm:p-8 xl:justify-center xl:p-10">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex w-fit items-center rounded-[4px] bg-[var(--hero-on-cream)] px-2.5 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-[var(--hero-on-cream-ink)] transition-[background-color,color] duration-[400ms] ease-in-out">
            Featured
          </span>
          <CategoryChip>{note.category}</CategoryChip>
          {note.subject ? <SubjectChip>{note.subject}</SubjectChip> : null}
          {note.demo ? <DemoChip /> : null}
        </div>
        <h2 className="font-display text-[clamp(1.75rem,3vw,2.5rem)] font-bold uppercase leading-[1.1] tracking-[-0.02em] text-text-dark transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)]">
          <Link
            href={`/field-notes/${note.slug}`}
            data-ui-sound=""
            data-field-note-title
            className={titleLinkClass}
          >
            {note.cardTitle ?? note.title}
          </Link>
        </h2>
        <p className="line-clamp-2 max-w-[52ch] font-sans text-[17px] font-normal leading-[1.6] tracking-[-0.01em] text-taupe-ink">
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
