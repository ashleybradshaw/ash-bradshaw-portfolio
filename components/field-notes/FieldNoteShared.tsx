import Image from "next/image";
import { AuthorAvatar, type AuthorAvatarSize } from "@/components/field-notes/AuthorAvatar";
import { formatFieldNoteDate } from "@/lib/content/fieldNoteDates";
import type {
  FieldNoteAuthor,
  FieldNoteSummary,
} from "@/lib/content/fieldNotes";

export const focusRingCream =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1";

export const focusRingHero =
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-[var(--hero-bg)]";

const chipBase =
  "inline-flex w-fit items-center rounded-[4px] px-2.5 py-1 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.04em] transition-[background-color,color,border-color] duration-[400ms] ease-in-out";

export function CategoryChip({
  children,
  tone = "cream",
}: {
  children: string;
  tone?: "cream" | "hero";
}) {
  const toneClass =
    tone === "hero"
      ? "bg-[var(--hero-accent)] text-[var(--hero-on-accent)]"
      : "border border-cream-3 bg-cream-2 text-text-dark";
  return (
    <span data-field-note-category className={`${chipBase} ${toneClass}`}>
      {children}
    </span>
  );
}

export function SubjectChip({
  children,
  tone = "cream",
}: {
  children: string;
  tone?: "cream" | "hero";
}) {
  const toneClass =
    tone === "hero"
      ? "border border-[var(--hero-text)] text-[var(--hero-text)]"
      : "bg-text-dark text-cream-1";
  return (
    <span data-field-note-subject className={`${chipBase} ${toneClass}`}>
      {children}
    </span>
  );
}

export function DemoChip({ tone = "cream" }: { tone?: "cream" | "hero" }) {
  const toneClass =
    tone === "hero"
      ? "border border-[var(--hero-text)] text-[var(--hero-text)]"
      : "border border-dashed border-taupe-ink text-taupe-ink";
  return (
    <span data-demo-chip className={`${chipBase} ${toneClass}`} title="Demo article for layout testing">
      Demo
    </span>
  );
}

export function ReadTimeTile({ minutes }: { minutes: number }) {
  return (
    <span
      data-read-time
      className="inline-flex shrink-0 items-center whitespace-nowrap rounded-full border border-cream-3 px-2.5 py-1 font-sans text-[11px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-taupe-ink"
    >
      {minutes} min read
    </span>
  );
}

export function AuthorByline({
  author,
  publishedAt,
  updatedAt,
  readingTime,
  size = 32,
  tone = "cream",
  showRole = false,
  layout = "stacked",
}: {
  author: FieldNoteAuthor;
  publishedAt: string;
  updatedAt?: string;
  readingTime?: number;
  size?: AuthorAvatarSize;
  tone?: "cream" | "hero";
  showRole?: boolean;
  /** "pills" is the article intro: name and role on one line, dates and read time as small outline pills. */
  layout?: "stacked" | "pills";
}) {
  const ink = tone === "hero" ? "text-[var(--hero-text)]" : "text-text-dark";
  const muted = tone === "hero" ? "text-[var(--hero-muted)]" : "text-taupe-ink";
  const showUpdated = Boolean(updatedAt && updatedAt !== publishedAt);

  if (layout === "pills") {
    const pill =
      "inline-flex w-fit items-center whitespace-nowrap rounded-[4px] border border-[color-mix(in_srgb,var(--hero-text)_55%,transparent)] px-2 py-0.5 font-sans text-[11px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.04em] text-[var(--hero-text)] transition-[border-color,color] duration-[400ms] ease-in-out";
    return (
      <div className="flex items-center gap-3" data-author-byline data-byline-layout="pills">
        <AuthorAvatar
          name={author.name}
          initials={author.initials}
          isGuest={author.isGuest}
          size={size}
        />
        <div className="flex min-w-0 flex-col gap-1.5">
          <p className={`font-sans text-[13px] leading-[18px] tracking-[-0.01em] ${ink}`}>
            <span className="font-bold">{author.name}</span>
            {showRole ? (
              <span className={`block font-normal sm:inline ${muted}`}>
                <span className="hidden sm:inline"> | </span>
                {author.role}
              </span>
            ) : null}
          </p>
          <ul className="flex flex-wrap items-center gap-1.5" data-meta-pills>
            <li className={pill} data-meta-pill>
              <time dateTime={publishedAt}>Published {formatFieldNoteDate(publishedAt)}</time>
            </li>
            {showUpdated && updatedAt ? (
              <li className={pill} data-meta-pill>
                <time dateTime={updatedAt}>Updated {formatFieldNoteDate(updatedAt)}</time>
              </li>
            ) : null}
            {readingTime ? (
              <li className={pill} data-meta-pill>
                {readingTime} min read
              </li>
            ) : null}
          </ul>
        </div>
      </div>
    );
  }

  const items: { label: string; value: string; dateTime?: string }[] = [
    { label: "Published", value: formatFieldNoteDate(publishedAt), dateTime: publishedAt },
  ];
  if (updatedAt) {
    items.push({ label: "Updated", value: formatFieldNoteDate(updatedAt), dateTime: updatedAt });
  }
  if (readingTime) {
    items.push({ label: "Read time", value: `${readingTime} min read` });
  }

  return (
    <div className="flex items-center gap-3" data-author-byline>
      <AuthorAvatar name={author.name} initials={author.initials} isGuest={author.isGuest} size={size} />
      <div className="flex min-w-0 flex-col gap-0.5">
        <p className={`font-sans text-sm font-bold leading-5 tracking-[-0.01em] ${ink}`}>
          {author.name}
          {showRole ? (
            <span className={`font-normal ${muted}`}> | {author.role}</span>
          ) : null}
        </p>
        <p className={`flex flex-wrap items-center gap-x-2 font-sans text-[13px] font-normal leading-5 ${muted}`}>
          {items.map((item, index) => (
            <span key={item.label} className="inline-flex items-center gap-x-2">
              {index > 0 ? <span aria-hidden="true">/</span> : null}
              {item.dateTime ? (
                <time dateTime={item.dateTime}>
                  <span className="sr-only">{item.label}: </span>
                  {item.value}
                </time>
              ) : (
                item.value
              )}
            </span>
          ))}
        </p>
      </div>
    </div>
  );
}

/**
 * Cover visual. Uses the WebP cover when one is set, otherwise a typographic
 * plate synced to Spray so demos need no invented imagery.
 */
export function FieldNoteCover({
  note,
  index,
  priority = false,
  sizes = "(max-width: 834px) 100vw, 50vw",
  className = "",
}: {
  note: Pick<FieldNoteSummary, "coverImage" | "coverAlt" | "category" | "title">;
  index: number;
  priority?: boolean;
  sizes?: string;
  className?: string;
}) {
  const number = String(index + 1).padStart(2, "0");

  if (note.coverImage) {
    return (
      <div className={`relative aspect-[16/9] w-full overflow-hidden rounded-[4px] ${className}`}>
        <Image
          src={note.coverImage}
          alt={note.coverAlt ?? note.title}
          fill
          priority={priority}
          sizes={sizes}
          className="object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-hidden="true"
      data-field-note-plate
      className={`relative flex aspect-[16/9] w-full flex-col justify-between overflow-hidden rounded-[4px] bg-[var(--hero-bg)] p-5 text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out sm:p-6 ${className}`}
    >
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.14]"
        style={{
          backgroundImage:
            "linear-gradient(to right, currentColor 1px, transparent 1px), linear-gradient(to bottom, currentColor 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      />
      <div
        className="pointer-events-none absolute -right-[12%] -top-[30%] aspect-square w-[55%] rounded-full border-[10px] border-[var(--hero-accent)] opacity-80 transition-colors duration-[400ms] ease-in-out"
      />
      <div className="pointer-events-none absolute bottom-[14%] right-[10%] h-3 w-3 rounded-full bg-[var(--hero-accent)] transition-colors duration-[400ms] ease-in-out" />
      <p className="relative font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em]">
        Field Notes / {number}
      </p>
      <p className="relative max-w-[80%] font-display text-[clamp(1.5rem,3.2vw,2.5rem)] font-bold uppercase leading-[1.05] tracking-[-0.02em]">
        {note.category}
      </p>
    </div>
  );
}
