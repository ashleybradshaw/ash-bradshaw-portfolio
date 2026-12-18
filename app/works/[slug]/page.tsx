import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { notFound } from "next/navigation";
import { ExternalProjectCta } from "@/components/Buttons";
import { JsonLd } from "@/components/JsonLd";
import { MorphSlider } from "@/components/MorphSlider";
import { PixelDivider } from "@/components/PixelDivider";
import { ProjectCard } from "@/components/ProjectCard";
import { DottedRule } from "@/components/SectionHeader";
import { focusRingHero } from "@/components/field-notes/FieldNoteShared";
import { getProject, getProjects } from "@/lib/content";
import { SITE_NAME } from "@/lib/site";
import { buildWork } from "@/lib/structuredData";
import { typeBody, typeDeck } from "@/lib/typography";

/** Project body copy: the Field Notes lead style (17 to 18px, regular), 65ch measure. */
const typeProjectBody =
  "max-w-[65ch] font-sans text-lead font-normal leading-[1.7] tracking-[-0.005em]";

const sectionShell =
  "mx-auto w-full max-w-[1440px] px-5 sm:px-8 lg:px-[50px]";

/** Descriptive hero alt text per project, written from the hero image itself. */
const heroAltBySlug: Record<string, string> = {
  credability:
    "Five phones showing CredAbility app screens, including a credit score of 409 marked Needs attention, on a purple background with colourful 3D shapes",
  "emma-finance":
    "Emma Acorns concept artwork: a blue squirrel mascot beside the Emma Acorns logo on a pink, blue and purple gradient",
  "gamer-wager":
    "Gamer Wager logo, a gold game controller wearing a crown, on a dark purple background with orange arcs",
  readygo:
    "A cyclist adjusting his bike shoe and a runner tying her laces in black kit, getting ready in a bright studio",
  "reebok-zoku-runner":
    "Reebok Classic and ZOKU Runner branding over a framed image of a dark Reebok trainer on pink marble",
  repdaily:
    "A phone showing the RepDaily dashboard with a Reptier Progression card and weekly stats, resting on a black dumbbell against a lime background",
};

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

  const title = project.seoTitle ?? project.title + " | Ashley Bradshaw";
  const description = project.metaDescription ?? project.hookSummary;

  return {
    title,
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
  const moreWork = [
    projects[(index + 1) % count],
    projects[(index - 1 + count) % count],
  ];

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
                  className={`rounded-[4px] underline-offset-4 hover:underline ${focusRingHero}`}
                >
                  Home
                </Link>
              </li>
              <li aria-hidden="true" className="opacity-70">/</li>
              <li aria-current="page" className="min-w-0 max-w-full truncate opacity-80 sm:whitespace-normal">
                {project.title}
              </li>
            </ol>
          </nav>
          <h1 className="max-w-[1320px] font-display text-[clamp(2.5rem,6vw,4.25rem)] font-bold uppercase leading-[1.2] tracking-[-0.01em] text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out">
            {project.title}
          </h1>
          <p
            className={`mt-4 ${typeBody} text-[var(--hero-text)] transition-colors duration-[400ms] ease-in-out`}
          >
            {project.headerSubtitle}
          </p>
          <dl className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2">
            {metadataMarkers.map((item) => (
              <div key={item.label} className="flex items-center gap-2">
                <dt className="inline-flex w-fit items-center rounded-[4px] border border-cream-3 bg-cream-2 px-2.5 py-1 font-sans text-[11px] font-normal uppercase leading-4 tracking-[0.04em] text-taupe-ink">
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
              alt={heroAltBySlug[project.slug] ?? `${project.title} project image`}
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
              <h2 id={`${section.id}-title`} className={typeDeck}>
                {section.title}
              </h2>
              {section.kind === "list" ? (
                <ul
                  className={`flex max-w-[65ch] list-disc flex-col gap-4 pl-6 marker:text-[var(--hero-on-cream)] ${typeProjectBody}`}
                >
                  {section.blocks.map((item, index) => (
                    <li key={`${section.id}-${index}`} className="pl-1">
                      {item}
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
                      {paragraph}
                    </p>
                  ))}
                </div>
              )}
              {sectionIndex === 0 && project.links.length > 0 ? (
                <div className="mt-2 flex flex-wrap items-center gap-3">
                  {project.links.map((link) => (
                    <ExternalProjectCta key={link.href} href={link.href}>
                      {link.label}
                    </ExternalProjectCta>
                  ))}
                </div>
              ) : null}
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

      <section aria-labelledby="more-work-title" className="w-full bg-cream-1">
        <div className={`${sectionShell} pb-16 lg:pb-24`}>
          <h2 id="more-work-title" className="sr-only">
            More work
          </h2>
          <DottedRule />
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
            {moreWork.map((item) => (
              <ProjectCard key={item.slug} project={item} />
            ))}
          </div>
        </div>
      </section>

      <PixelDivider direction="cream-to-hero" />
    </article>
  );
}
