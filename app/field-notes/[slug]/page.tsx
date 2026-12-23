import type { Metadata } from "next";
import Link from "next/link";
import { NavTrail } from "@/components/nav/NavTrail";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { CheckAvailabilityButton } from "@/components/Buttons";
import { CopyEmailButton } from "@/components/CopyEmailButton";
import { RetractUnderlineLink } from "@/components/RetractUnderlineLink";
import { ArticleBody } from "@/components/field-notes/ArticleBody";
import { ProjectHeroMedia } from "@/components/ProjectHeroMedia";
import { RelatedCrossLinkCard } from "@/components/RelatedCrossLinkCard";
import { AuthorAvatar } from "@/components/field-notes/AuthorAvatar";
import { FieldNoteCard } from "@/components/field-notes/FieldNoteCards";
import { ShareButtons } from "@/components/field-notes/ShareButtons";
import { TextSeparator } from "@/components/TextSeparator";
import {
  AuthorByline,
  CategoryChip,
  SubjectChip,
  DemoChip,
  FieldNoteCover,
  focusRingCream,
  focusRingHero,
} from "@/components/field-notes/FieldNoteShared";
import { JsonLd } from "@/components/JsonLd";
import { InkDivider } from "@/components/InkDivider";
import { ScrollFocal } from "@/components/ScrollFocal";
import {
  getAdjacentFieldNotes,
  getFieldNote,
  getFieldNoteSlugs,
  getFieldNoteSummaries,
  getProject,
  type FieldNote,
  type FieldNoteSummary,
} from "@/lib/content";
import { SITE_NAME, SITE_URL, pageTitle } from "@/lib/site";

const sectionShell = "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";
const PERSON_ID = `${SITE_URL}/#person`;

export const dynamicParams = false;

export function generateStaticParams() {
  return getFieldNoteSlugs().map((slug) => ({ slug }));
}

export async function generateMetadata(
  { params }: PageProps<"/field-notes/[slug]">,
): Promise<Metadata> {
  const { slug } = await params;
  const note = getFieldNote(slug);
  if (!note) return { title: "Field Notes" };

  const socialTitle = pageTitle(note.seoTitle ?? note.title);

  return {
    title: note.seoTitle ?? note.title,
    description: note.summary,
    alternates: { canonical: `/field-notes/${slug}` },
    ...(note.demo ? { robots: { index: false, follow: true } } : {}),
    authors: [{ name: note.author.name }],
    twitter: { card: "summary_large_image" },
    openGraph: {
      type: "article",
      url: `/field-notes/${slug}`,
      siteName: SITE_NAME,
      locale: "en_GB",
      title: socialTitle,
      description: note.summary,
      publishedTime: note.publishedAt,
      modifiedTime: note.updatedAt ?? note.publishedAt,
      authors: [note.author.name],
    },
  };
}

function buildArticleJsonLd(note: FieldNote) {
  const url = `${SITE_URL}/field-notes/${note.slug}`;
  const breadcrumb = {
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Field Notes", item: `${SITE_URL}/field-notes` },
      { "@type": "ListItem", position: 3, name: note.title, item: url },
    ],
  };

  // Demo articles are noindex, so they carry the breadcrumb only.
  if (note.demo) {
    return { "@context": "https://schema.org", ...breadcrumb };
  }

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BlogPosting",
        "@id": `${url}#article`,
        headline: note.title,
        description: note.summary,
        image: `${SITE_URL}${note.coverImage ?? "/opengraph-image.png"}`,
        datePublished: note.publishedAt,
        dateModified: note.updatedAt ?? note.publishedAt,
        author: note.author.isGuest
          ? {
              "@type": "Person",
              name: note.author.name,
              ...(note.author.url ? { url: note.author.url } : {}),
            }
          : { "@id": PERSON_ID },
        publisher: { "@id": PERSON_ID },
        mainEntityOfPage: url,
        inLanguage: "en-GB",
        articleSection: note.category,
        ...(note.tags.length ? { keywords: note.tags.join(", ") } : {}),
      },
      breadcrumb,
    ],
  };
}

/** Arrow nudge timing, matching RetractUnderlineLink. Instant under reduced motion. */
const adjacentArrowMotion =
  "duration-[400ms] ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none";

/** Split "Project: Hook" at the first ": " so the hook can sit a size down. */
function splitFieldNoteTitle(title: string) {
  const index = title.indexOf(": ");
  if (index === -1) return null;
  return { main: title.slice(0, index + 1), hook: title.slice(index + 2) };
}

function AdjacentCell({
  note,
  direction,
}: {
  note?: FieldNoteSummary;
  direction: "previous" | "next";
}) {
  const isNext = direction === "next";
  const label = isNext ? "Next" : "Previous";
  const titleParts = note ? splitFieldNoteTitle(note.title) : null;
  if (!note) {
    return (
      <div
        className={`flex min-h-[120px] flex-col justify-center gap-2 rounded-[4px] border border-dashed border-cream-3 p-5 ${
          isNext ? "md:items-end md:text-right" : ""
        }`}
      >
        <span className="font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-taupe-ink">
          {label}
        </span>
        <span className="font-sans text-base font-normal leading-6 text-taupe-ink">
          <Link href="/field-notes" data-ui-sound="" className={`rounded-[4px] underline underline-offset-4 ${focusRingCream}`}>
            Back to all Field Notes
          </Link>
        </span>
      </div>
    );
  }
  return (
    <Link
      href={`/field-notes/${note.slug}`}
      rel={direction === "previous" ? "prev" : "next"}
      data-ui-sound=""
      data-adjacent={direction}
      className={`group flex min-h-[120px] flex-col justify-center gap-2 rounded-[4px] border border-cream-3 bg-cream-1 p-5 transition-[border-color,transform] duration-[400ms] ease-in-out hover:-translate-y-0.5 hover:border-[var(--hero-accent)] ${focusRingCream} ${
        isNext ? "md:items-end md:text-right" : ""
      }`}
    >
      <span className="inline-flex items-center gap-1.5 font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-taupe-ink">
        {!isNext ? <ArrowLeft
          aria-hidden="true"
          data-adjacent-arrow=""
          className={"h-3.5 w-3.5 transition-transform group-hover:-translate-x-1 group-focus-visible:-translate-x-1 " + adjacentArrowMotion}
        /> : null}
        {label}
        {isNext ? <ArrowRight
          aria-hidden="true"
          data-adjacent-arrow=""
          className={"h-3.5 w-3.5 transition-transform group-hover:translate-x-1 group-focus-visible:translate-x-1 " + adjacentArrowMotion}
        /> : null}
      </span>
      <span className="font-display text-[22px] font-bold uppercase leading-[1.15] tracking-[-0.01em] text-text-dark transition-colors duration-[400ms] ease-in-out group-hover:text-[var(--hero-on-cream)]">
        {titleParts ? (
          <>
            <span className="block" data-adjacent-title-main="">
              {titleParts.main}
            </span>{" "}
            <span
              className="mt-0.5 block text-[1.125rem] leading-[1.2] text-taupe-ink"
              data-adjacent-title-hook=""
            >
              {titleParts.hook}
            </span>
          </>
        ) : (
          note.title
        )}
      </span>
    </Link>
  );
}

export default async function FieldNoteArticlePage({
  params,
}: PageProps<"/field-notes/[slug]">) {
  const { slug } = await params;
  const note = getFieldNote(slug);
  if (!note) notFound();
  const titleParts = splitFieldNoteTitle(note.title);

  const all = getFieldNoteSummaries();
  const order = new Map(all.map((item, i) => [item.slug, i]));
  const { previous, next } = getAdjacentFieldNotes(slug);
  const more = all.filter((item) => item.slug !== slug).slice(0, 2);
  // Optional cross-link to the matching Works case study.
  const relatedProject = note.relatedWork ? getProject(note.relatedWork) : undefined;

  return (
    <article data-field-note-article className="min-w-0 overflow-x-clip bg-cream-1 text-text-dark">
      <JsonLd data={buildArticleJsonLd(note)} />
      <NavTrail
        parentHref="/field-notes"
        parentLabel="Field Notes"
        current={note.navTitle ?? note.title}
        progressId="field-note-body"
      />

      <header className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} pb-12 pt-8 md:pb-16`}>
          <div className="mx-auto flex w-full max-w-[960px] flex-col items-start">
            <nav aria-label="Breadcrumb" data-in-page-breadcrumb>
              <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[13px] font-bold uppercase leading-5 tracking-[0.04em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
                <li>
                  <Link
                    href="/field-notes"
                    data-ui-sound=""
                    className={`rounded-[4px] underline-offset-4 hover:underline ${focusRingHero}`}
                  >
                    Field Notes
                  </Link>
                </li>
                <li aria-hidden="true" className="opacity-70">/</li>
                <li aria-current="page" className="min-w-0 max-w-full whitespace-normal break-words text-[var(--hero-muted)]">
                  {note.title}
                </li>
              </ol>
            </nav>

            <div className="mt-6 flex flex-wrap items-center gap-2">
              <CategoryChip tone="hero">{note.category}</CategoryChip>
              {note.subject ? (
                <>
                  <TextSeparator />
                  <SubjectChip tone="hero">{note.subject}</SubjectChip>
                </>
              ) : null}
              {note.demo ? (
                <>
                  <TextSeparator />
                  <DemoChip tone="hero" />
                </>
              ) : null}
            </div>

            <h1 className="mt-4 font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold uppercase leading-[1.05] tracking-[-0.02em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
              {titleParts ? (
                <>
                  <span className="block text-balance" data-title-main>
                    {titleParts.main}
                  </span>{" "}
                  <span
                    className="mt-1 block text-balance text-[clamp(1.75rem,4.4vw,3.25rem)] leading-[1.08] md:mt-1.5"
                    data-title-hook
                  >
                    {titleParts.hook}
                  </span>
                </>
              ) : (
                note.title
              )}
            </h1>

            <div className="mt-6">
              <AuthorByline
                author={note.author}
                publishedAt={note.publishedAt}
                updatedAt={note.updatedAt}
                readingTime={note.readingTime}
                size={32}
                tone="hero"
                showRole
                layout="pills"
              />
            </div>

            <div className="mt-8 w-full">
              <FieldNoteCover
                note={note}
                index={order.get(slug) ?? 0}
                priority
                sizes="(max-width: 1024px) 100vw, 960px"
              />
            </div>
          </div>
        </div>
      </header>

      <InkDivider />

      <div className="relative -mt-px w-full bg-cream-1">
        <div className={`${sectionShell} pb-16 pt-1 lg:pb-24 lg:pt-3`}>
          <ShareButtons slug={note.slug} title={note.title} placement="top" />
          <p className="mx-auto w-full max-w-[688px] pt-8 font-sans text-[1.125rem] font-normal leading-[1.6] tracking-[-0.005em] text-text-dark md:text-deck-sm lg:pt-10">
            {note.summary}
          </p>

          <ArticleBody blocks={note.blocks} />

          <ShareButtons
            slug={note.slug}
            title={note.title}
            placement="bottom"
            className="mt-12"
          />

          <div className="mx-auto mt-12 flex w-full max-w-[688px] flex-col gap-10">
            {relatedProject ? (
              <ScrollFocal entryEnd="start 85%">
                <div data-related-case-study="">
                  <RelatedCrossLinkCard
                    href={`/works/${relatedProject.slug}`}
                    kicker="Related Case Study"
                    title={relatedProject.title}
                    summary={relatedProject.hookSummary}
                    cta="View Case Study"
                    media={
                      <ProjectHeroMedia
                        project={relatedProject}
                        sizes="(max-width: 640px) 100vw, 320px"
                        className="object-cover transition-transform duration-[400ms] ease-in-out group-hover:scale-[1.02] motion-reduce:transition-none"
                      />
                    }
                    chips={[relatedProject.client, relatedProject.year].filter(Boolean)}
                  />
                </div>
              </ScrollFocal>
            ) : null}

            <ScrollFocal entryEnd="start 85%">
              <section
                aria-labelledby="author-band-title"
                data-author-band
                className="flex flex-col gap-5 rounded-[4px] border border-cream-3 bg-cream-2 p-6 sm:flex-row sm:items-start"
              >
                <AuthorAvatar name={note.author.name} initials={note.author.initials} isGuest={note.author.isGuest} size={64} />
                <div className="flex min-w-0 flex-col gap-2">
                  <p className="font-sans text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-taupe-ink">
                    {note.author.isGuest ? "Guest author" : "Written by"}
                  </p>
                  <h2
                    id="author-band-title"
                    className="font-display text-[1.75rem] font-bold uppercase leading-7 tracking-[-0.01em] text-text-dark"
                  >
                    {note.author.url ? (
                      <a href={note.author.url} target="_blank" rel="noopener noreferrer" data-ui-sound="" className={`rounded-[4px] ${focusRingCream}`}>
                        {note.author.name}
                      </a>
                    ) : (
                      note.author.name
                    )}
                  </h2>
                  <p className="font-sans text-base font-normal leading-[1.6] text-taupe-ink">
                    {note.author.isGuest
                      ? note.author.role
                      : "Senior Product Designer and Design Engineer in Manchester, owning design end to end across enterprise systems and consumer products."}
                  </p>
                  <RetractUnderlineLink
                    href="/field-notes"
                    className={`mt-1 font-sans text-sm font-bold uppercase leading-5 tracking-[0.04em] text-text-dark ${focusRingCream}`}
                  >
                    More Field Notes
                  </RetractUnderlineLink>
                </div>
              </section>
            </ScrollFocal>

            <ScrollFocal entryEnd="start 88%">
              <nav aria-label="Previous and next Field Notes" className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <AdjacentCell note={previous} direction="previous" />
                <AdjacentCell note={next} direction="next" />
              </nav>
            </ScrollFocal>

            <ScrollFocal entryEnd="start 90%">
              <section
                aria-labelledby="article-cta-title"
                className="flex flex-col gap-5 rounded-[4px] border border-cream-3 p-6 sm:p-8"
              >
                <h2
                  id="article-cta-title"
                  className="font-display text-[28px] font-bold uppercase leading-9 tracking-[-0.01em] text-text-dark"
                >
                  Working on something similar?
                </h2>
                <p className="max-w-[52ch] font-sans text-base font-normal leading-[1.6] text-taupe-ink">
                  I am available from January 2027 for senior and lead product
                  design, design engineering and UX contracts.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <CheckAvailabilityButton />
                  <CopyEmailButton />
                </div>
              </section>
            </ScrollFocal>
          </div>
        </div>
      </div>

      {more.length > 0 ? (
        <section aria-labelledby="more-field-notes-title" className="w-full bg-cream-1 pb-20 lg:pb-28">
          <div className={sectionShell}>
            <h2
              id="more-field-notes-title"
              className="mb-8 font-display text-[28px] font-bold uppercase leading-9 tracking-[-0.01em] text-text-dark md:mb-10 md:text-[36px] md:leading-[1.1]"
            >
              More Field Notes
            </h2>
            <ul className="grid grid-cols-1 gap-5 md:grid-cols-2">
              {more.map((item) => (
                <li key={item.slug} className="min-w-0">
                  <ScrollFocal className="h-full" entryEnd="start 88%">
                    <FieldNoteCard note={item} index={order.get(item.slug) ?? 0} matchedToMoreWork />
                  </ScrollFocal>
                </li>
              ))}
            </ul>
          </div>
        </section>
      ) : null}

      <InkDivider direction="cream-to-hero" />
    </article>
  );
}
