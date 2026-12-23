import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { focusRingCream } from "@/components/field-notes/FieldNoteShared";

type RelatedCrossLinkCardProps = {
  href: string;
  /** Small uppercase label, e.g. "Related Field Note" or "Related Case Study". */
  kicker: string;
  title: string;
  summary: string;
  /** Uppercase CTA label, e.g. "Read Field Note" or "View Case Study". */
  cta: string;
  /** Left visual, full bleed edge to edge. Decorative, so alt stays empty. */
  image?: string;
  /** Optional live visual. When set, this replaces the static image. */
  media?: ReactNode;
  /** Small chips shown before the kicker, e.g. the Field Note category and subject. */
  chips?: string[];
  className?: string;
};

/**
 * RelatedCrossLinkCard: slim horizontal split card linking a Works case study and a Field Note.
 * Image bleeds edge to edge on the left (on top on mobile), compact copy and CTA on the right.
 * The whole card is one link, so there are no nested anchors.
 */
export function RelatedCrossLinkCard({
  href,
  kicker,
  title,
  summary,
  cta,
  image,
  media,
  chips = [],
  className = "",
}: RelatedCrossLinkCardProps) {
  return (
    <Link
      href={href}
      data-ui-sound=""
      data-related-cross-link=""
      className={"group grid grid-cols-1 overflow-hidden rounded-[4px] border border-cream-3 bg-cream-2 transition-[border-color,box-shadow] duration-[400ms] ease-in-out hover:border-[var(--hero-on-cream)] hover:shadow-[0_8px_30px_color-mix(in_srgb,var(--hero-on-cream)_14%,transparent)] sm:grid-cols-[38%_1fr] " + focusRingCream + " " + className}
    >
      {media || image ? (
        <span
          aria-hidden="true"
          className="relative block aspect-[16/10] w-full overflow-hidden border-b border-cream-3 bg-cream-3 sm:aspect-auto sm:h-full sm:min-h-[200px] sm:border-b-0 sm:border-r"
        >
          {media ??
            (image ? (
              <Image
                src={image}
                alt=""
                fill
                sizes="(max-width: 640px) 100vw, 320px"
                className="object-cover object-center transition-transform duration-[400ms] ease-in-out group-hover:scale-[1.02] motion-reduce:transition-none"
              />
            ) : null)}
        </span>
      ) : null}
      <span className="flex min-w-0 flex-col justify-center gap-2 p-5 sm:p-6">
        <span className="flex flex-wrap items-center gap-2">
          {chips.map((chip) => (
            <span
              key={chip}
              className="inline-flex w-fit items-center rounded-[4px] border border-cream-3 px-2 py-0.5 font-sans text-[11px] font-bold uppercase leading-4 tracking-[0.04em] text-taupe-ink"
            >
              {chip}
            </span>
          ))}
          <span className="font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-taupe-ink">
            {kicker}
          </span>
        </span>
        <span className="font-display text-[1.25rem] font-bold uppercase leading-[1.15] tracking-[-0.01em] text-text-dark transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)] sm:text-[1.5rem]">
          {title}
        </span>
        <span className="line-clamp-2 max-w-[60ch] font-sans text-base font-normal leading-[1.55] text-taupe-ink">
          {summary}
        </span>
        <span className="mt-1 inline-flex w-fit items-center gap-1.5 font-sans text-sm font-bold uppercase leading-5 tracking-[0.04em] text-text-dark">
          <span className="underline decoration-1 underline-offset-4">{cta}</span>
          <ArrowRight
            aria-hidden="true"
            className="h-4 w-4 transition-transform duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] group-hover:translate-x-1 group-focus-visible:translate-x-1 motion-reduce:transition-none"
          />
        </span>
      </span>
    </Link>
  );
}
