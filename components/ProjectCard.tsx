import Image from "next/image";
import Link from "next/link";
import type { Project } from "@/lib/content/types";
import { outlinedControlClass } from "@/components/Buttons";
import { projectHeroAlt } from "@/lib/projectHeroAlt";
import { typeBodyFlush, typeDeck } from "@/lib/typography";

type ProjectCardProps = {
  project: Project;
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

export function ProjectCard({ project }: ProjectCardProps) {
  return (
    <article className="h-full">
      <Link
        href={"/works/" + project.slug}
        data-ui-sound=""
        aria-label={"Open project: " + project.title}
        className="group relative flex h-full cursor-pointer flex-col items-start gap-2.5 rounded-[4px] bg-cream-2 p-7 text-text-dark outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-on-cream)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1 lg:px-14 lg:py-7"
      >
        <div className="relative aspect-[547/271] w-full overflow-hidden rounded-[4px]">
          <Image
            src={project.heroImage}
            alt={projectHeroAlt(project)}
            fill
            className="object-cover object-center"
            style={{
              objectPosition: project.objectPosition ?? "center center",
            }}
            sizes="(min-width: 1024px) 547px, 100vw"
          />
        </div>
        <div className="flex w-full flex-col gap-3">
          <h3 className={typeDeck}>{project.title}</h3>
          <p className={typeBodyFlush}>{project.hookSummary}</p>
        </div>
        <span aria-hidden="true" className={openProjectClass}>
          <span className="btn-label">Open Project</span>
        </span>
      </Link>
    </article>
  );
}
