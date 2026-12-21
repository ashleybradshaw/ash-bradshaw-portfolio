import type { Metadata } from "next";
import Link from "next/link";
import { Fragment } from "react";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ExternalProjectCta } from "@/components/Buttons";
import { TextSeparator } from "@/components/TextSeparator";
import { JsonLd } from "@/components/JsonLd";
import { MaskedTitle } from "@/components/MaskedTitle";
import { MorphSlider } from "@/components/MorphSlider";
import { ScrollFocal } from "@/components/ScrollFocal";
import { ScrollWordReveal } from "@/components/ScrollWordReveal";
import { WaveInkTitle } from "@/components/WaveInkTitle";
import { PixelDivider } from "@/components/PixelDivider";
import { ProjectCard } from "@/components/ProjectCard";
import { RelatedCrossLinkCard } from "@/components/RelatedCrossLinkCard";
import { DottedRule } from "@/components/SectionHeader";
import { focusRingHero } from "@/components/field-notes/FieldNoteShared";
import { getFieldNote, getProject, getProjects } from "@/lib/content";
import { projectHeroAlt } from "@/lib/projectHeroAlt";
import { SITE_NAME, pageTitle } from "@/lib/site";
import { buildWork } from "@/lib/structuredData";
import { typeBody, typeDeck } from "@/lib/typography";

/** Project body copy: the Field Notes lead style (17 to 18px, regular), 65ch measure. */
const typeProjectBody =
  "max-w-[65ch] font-sans text-lead font-normal leading-[1.7] tracking-[-0.005em]";

/**
 * Inline project copy: **bold** renders as <strong>, ==figure== as a semibold ink highlight.
 * Plain text without markers renders unchanged, so other project pages are unaffected.
 */
function renderProjectInline(text: string) {
  const parts = text.split(/(\*\*[^*]+\*\*|==[^=]+==)/g).filter(Boolean);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return (
        <span key={index} className="font-semibold text-text-dark">
          {part.slice(2, -2)}
        </span>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}

const sectionShell =
  "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";

/**
 * Full <title> for a project, taken from seoTitle in its markdown frontmatter
 * (the single source of truth). Falls back to the page title if seoTitle is missing.
 */
function projectSeoTitle(project: { seoTitle?: string; title: string }) {
  const seoTitle = project.seoTitle?.trim();
  if (!seoTitle) return pageTitle(project.title);
  return seoTitle.endsWith(` | ${SITE_NAME}`) ? seoTitle : pageTitle(seoTitle);
}

type MetadataMarker = {
  label: "CLIENT" | "ROLE" | "SERVICE";
  value: string;
};

export async function generateStaticParams() {
  return getProjects().map((project) => ({ slug: project.slug }));
}

export async function generateMetadata(
  { params }: PageProps<"/works/[slug]">,
): Promise<Metadata> {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) {
    return { title: "Work" };
  }

  const title = projectSeoTitle(project);
  const description = project.metaDescription ?? project.hookSummary;

  return {
    title: { absolute: title },
    description,
    alternates: { canonical: `/works/${slug}` },
    openGraph: {
      type: "article",
      url: `/works/${slug}`,
      siteName: SITE_NAME,
      locale: "en_GB",
      title,
      description,
    },
    twitter: { card: "summary_large_image" },
  };
}

export default async function ProjectPage({
  params,
}: PageProps<"/works/[slug]">) {
  const { slug } = await params;
  const project = getProject(slug);

  if (!project) {
    notFound();
  }

  const metadataMarkers: readonly MetadataMarker[] = [
    {
      label: "CLIENT",
      value: project.year
        ? `${project.client} (${project.year})`
        : project.client,
    },
    { label: "ROLE", value: project.role },
    { label: "SERVICE", value: project.service },
  ];

  const projects = getProjects();
  const index = projects.findIndex((item) => item.slug === project.slug);
  const count = projects.length;
  // Walk forward from the current project so a card never repeats, even with 1 or 2 projects.
  const moreWork = [1, 2]
    .filter((step) => step < count)
    .map((step) => projects[(index + step) % count]);

  // Optional cross-link to a matching Field Note. Missing or draft notes render nothing.
  const relatedNote = project.relatedFieldNote
    ? getFieldNote(project.relatedFieldNote)
    : undefined;

  return (
    <article className="min-w-0 overflow-x-hidden bg-cream-1 text-text-dark">
      <JsonLd data={buildWork(project)} />
      <header className="hero-canvas w-full pt-[72px] md:pt-[88px]">
        <div className={`${sectionShell} pb-12 pt-10 md:pb-16 lg:pt-12`}>
          <nav aria-label="Breadcrumb" data-in-page-breadcrumb className="mb-6">
            <ol className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 font-sans text-[13px] font-bold uppercase leading-5 tracking-[0.04em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
              <li>
                <Link
                  href="/"
                  data-ui-sound=""
                  className={`rounded-[4px] underline-offset-4 hover:underline max-lg:-mx-2 max-lg:-my-3 max-lg:inline-flex max-lg:min-h-11 max-lg:min-w-11 max-lg:items-center max-lg:justify-center max-lg:px-2 max-lg:py-3 ${focusRingHero}`}
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="opacity-70">/</li>
              <li>
                <Link
                  href="/works"
                  data-ui-sound=""
                  className={`rounded-[4px] underline-offset-4 hover:underline max-lg:-mx-2 max-lg:-my-3 max-lg:inline-flex max-lg:min-h-11 max-lg:min-w-11 max-lg:items-center max-lg:justify-center max-lg:px-2 max-lg:py-3 ${focusRingHero}`}
                >
                  Works
                </Link>
              </li>
              <li aria-hidden="true" className="opacity-70">/</li>
              <li aria-current="page" className="min-w-0 max-w-full whitespace-normal break-words text-[var(--hero-muted)]">
                {project.title}
              </li>
            </ol>
          </nav>
          <WaveInkTitle
            text={project.title}
            className="max-w-[1320px] font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold uppercase leading-[1.2] tracking-[-0.01em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out"
          />
          <p
            className={`mt-4 ${typeBody} text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out`}
          >
            {project.headerSubtitle}
          </p>
          <dl className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
            {metadataMarkers.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <dt className="inline-flex w-fit items-center rounded-[4px] border border-[var(--hero-border)] bg-transparent px-2.5 py-1 font-sans text-[11px] max-lg:text-[12px] font-normal uppercase leading-4 tracking-[0.04em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
                  {item.label}
                </dt>
                <dd className="font-display text-[13px] font-bold uppercase leading-4 tracking-[-0.01em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          <div className="relative mt-8 aspect-[16/9] w-full overflow-hidden rounded-[4px] shadow-lg">
            <Image
              src={project.heroImage}
              alt={projectHeroAlt(project)}
              fill
              priority
              className="object-cover"
              style={{
                objectPosition: project.objectPosition ?? "center center",
              }}
              sizes="(max-width: 1440px) 100vw, 1340px"
            />
          </div>
        </div>
      </header>

      <PixelDivider />

      <div className="relative -mt-px w-full bg-cream-1">
        <div
          className={`${sectionShell} flex flex-col gap-16 py-16 lg:gap-[88px] lg:py-[88px]`}
        >
          {project.sections.map((section, sectionIndex) => (
            <section
              key={section.id}
              id={section.id}
              className="flex flex-col gap-6"
              aria-labelledby={`${section.id}-title`}
            >
              {sectionIndex === 0 && section.kind !== "list" && section.blocks.length > 0 ? (
              <>
              <ScrollFocal className="flex flex-col gap-6">
              <MaskedTitle
                as="h2"
                id={`${section.id}-title`}
                className={typeDeck}
                text={section.title}
              />
              </ScrollFocal>
              <div className="flex flex-col gap-5">
              {/* Opening paragraph: word-shade reveal, outside ScrollFocal so it is not double-dimmed. */}
              <ScrollWordReveal
                text={section.blocks[0]}
                className={typeProjectBody}
              />
              <ScrollFocal className="flex flex-col gap-6">
              {section.blocks.length > 1 ? (
                <div className="flex flex-col gap-5">
                  {section.blocks.slice(1).map((paragraph, index) => (
                    <p
                      key={`${section.id}-${index + 1}`}
                      className={typeProjectBody}
                    >
                      {renderProjectInline(paragraph)}
                    </p>
                  ))}
                </div>
              ) : null}
              {section.items && section.items.length > 0 ? (
                <ul
                  className={`flex max-w-[65ch] list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
                >
                  {section.items.map((item, index) => (
                    <li key={`${section.id}-item-${index}`} className="pl-1">
                      {renderProjectInline(item)}
                    </li>
                  ))}
                </ul>
              ) : null}
              {project.links.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {project.links.map((link, linkIndex) => (
                    <Fragment key={link.href}>
                      {linkIndex > 0 ? <TextSeparator /> : null}
                      <ExternalProjectCta href={link.href}>
                        {link.label}
                      </ExternalProjectCta>
                    </Fragment>
                  ))}
                </div>
              ) : null}
              </ScrollFocal>
              </div>
              </>
              ) : (
              <>
              <ScrollFocal className="flex flex-col gap-6">
              <MaskedTitle
                as="h2"
                id={`${section.id}-title`}
                className={typeDeck}
                text={section.title}
              />
              {section.kind === "list" ? (
                <ul
                  className={`flex max-w-[65ch] list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
                >
                  {section.blocks.map((item, index) => (
                    <li key={`${section.id}-${index}`} className="pl-1">
                      {renderProjectInline(item)}
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex flex-col gap-5">
                  {section.blocks.map((paragraph, index) => (
                    <p
                      key={`${section.id}-${index}`}
                      className={typeProjectBody}
                    >
                      {renderProjectInline(paragraph)}
                    </p>
                  ))}
                </div>
              )}
              {section.items && section.items.length > 0 ? (
                <ul
                  className={`flex max-w-[65ch] list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
                >
                  {section.items.map((item, index) => (
                    <li key={`${section.id}-item-${index}`} className="pl-1">
                      {renderProjectInline(item)}
                    </li>
                  ))}
                </ul>
              ) : null}
              {sectionIndex === 0 && project.links.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {project.links.map((link, linkIndex) => (
                    <Fragment key={link.href}>
                      {linkIndex > 0 ? <TextSeparator /> : null}
                      <ExternalProjectCta href={link.href}>
                        {link.label}
                      </ExternalProjectCta>
                    </Fragment>
                  ))}
                </div>
              ) : null}
              </ScrollFocal>
              </>
              )}
            </section>
          ))}
        </div>
      </div>

      <section
        aria-label={`${project.title} gallery`}
        className="w-full overflow-x-hidden bg-cream-1 py-12"
      >
        <MorphSlider images={project.images} title={project.title} />
      </section>

      {relatedNote ? (
        <section
          aria-label="Related Field Note"
          className="w-full bg-cream-1"
        >
          <div className={`${sectionShell} pb-12`}>
            <ScrollFocal>
              <RelatedCrossLinkCard
                href={`/field-notes/${relatedNote.slug}`}
                kicker="Related Field Note"
                title={relatedNote.title}
                summary={relatedNote.summary}
                cta="Read Field Note"
                image={relatedNote.coverImage}
                chips={[relatedNote.category]}
              />
            </ScrollFocal>
          </div>
        </section>
      ) : null}


      <section aria-labelledby="more-work-title" className="w-full bg-cream-1">
        <div className={`${sectionShell} pb-16 lg:pb-24`}>
          <h2 id="more-work-title" className="sr-only">
            More work
          </h2>
          <ScrollFocal>
            <DottedRule />
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              {moreWork.map((item) => (
                <ProjectCard key={item.slug} project={item} />
              ))}
            </div>
          </ScrollFocal>
        </div>
      </section>

      <PixelDivider direction="cream-to-hero" />
    </article>
  );
}
