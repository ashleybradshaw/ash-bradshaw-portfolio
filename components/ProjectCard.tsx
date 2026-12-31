import Link from "next/link";
import type { Project } from "@/lib/content/types";
import { outlinedControlClass } from "@/components/Buttons";
import { ProjectHeroMedia } from "@/components/ProjectHeroMedia";
import { MEDIA_GROUND } from "@/lib/media";
import { typeBodyFlush, typeDeck } from "@/lib/typography";

type ProjectCardProps = {
  project: Project;
  /** Works index sits under the page h1, so those cards use h2. Nested lists keep h3. */
  headingLevel?: "h2" | "h3";
};

/**
 * Whole-card link, like the Field Notes cards: one anchor wraps the card, and the
 * "Open Project" control is a styled span inside it (no nested links). Hovering
 * anywhere on the card plays the cream-card CTA hover.
 */
const openProjectClass = [
  outlinedControlClass,
  "btn-tone-cream-card mt-auto",
  "group-hover:bg-[var(--hero-on-cream)] group-hover:text-[var(--hero-on-cream-ink)] group-hover:border-[var(--hero-on-cream)] group-hover:opacity-100",
  "[@media(hover:hover)]:group-hover:-translate-y-0.5 motion-reduce:group-hover:translate-y-0",
].join(" ");

export function ProjectCard({ project, headingLevel = "h3" }: ProjectCardProps) {
  const Heading = headingLevel;
  const usesCardMedia = Boolean(project.cardImage);
  const mediaProject = usesCardMedia
    ? {
        ...project,
        heroImage: project.cardImage ?? project.heroImage,
        heroVideo: project.cardVideo,
        heroVideoWebm: project.cardVideoWebm,
        heroAlt: project.cardAlt ?? project.heroAlt,
        objectPosition: project.cardObjectPosition ?? project.objectPosition,
        heroBlurDataURL: project.cardBlurDataURL ?? project.heroBlurDataURL,
        cardBackground: project.cardBackground ?? MEDIA_GROUND,
      }
    : project;
  const mediaZoom = usesCardMedia ? project.cardMediaZoom : undefined;
  const mediaFit =
    typeof mediaZoom === "number" && mediaZoom !== 1
      ? "cover"
      : usesCardMedia
        ? (project.cardFit ?? "cover")
        : "cover";

  return (
    <article className="h-full">
      <Link
        href={"/works/" + project.slug}
        data-ui-sound=""
        aria-label={"Open project: " + project.title}
        className="group relative flex h-full cursor-pointer flex-col items-start gap-2.5 rounded-[4px] bg-cream-2 p-7 text-text-dark outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1 md:px-8 lg:px-10 lg:py-7 xl:px-14"
      >
        <div
          className="relative aspect-[547/271] w-full overflow-hidden rounded-[4px]"
          style={{
            backgroundColor: project.cardBackground ?? MEDIA_GROUND,
          }}
        >
          <ProjectHeroMedia
            project={mediaProject}
            play="card"
            className={
              mediaFit === "contain"
                ? "object-contain object-center"
                : "object-cover object-center"
            }
            mediaZoom={mediaZoom}
            mediaZoomOrigin={
              usesCardMedia ? project.cardMediaZoomOrigin : undefined
            }
            sizes="(min-width: 1280px) 547px, (min-width: 768px) 50vw, 100vw"
          />
        </div>
        <div className="flex w-full flex-col gap-3">
          <Heading className={typeDeck}>{project.title}</Heading>
          <p className={typeBodyFlush}>{project.hookSummary}</p>
        </div>
        <span aria-hidden="true" className={openProjectClass}>
          <span className="btn-label">Open Project</span>
        </span>
      </Link>
    </article>
  );
}
