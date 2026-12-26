import Image from "next/image";
import { CarterStoneHeroEffect } from "@/components/CarterStoneHeroEffect";
import type { Project } from "@/lib/content/types";
import { projectHeroAlt } from "@/lib/projectHeroAlt";

type ProjectHeroMediaProps = {
  project: Pick<
    Project,
    | "heroImage"
    | "heroVideo"
    | "heroEffect"
    | "heroAlt"
    | "title"
    | "objectPosition"
  >;
  priority?: boolean;
  sizes: string;
  className?: string;
};

export function ProjectHeroMedia({
  project,
  priority,
  sizes,
  className = "object-cover",
}: ProjectHeroMediaProps) {
  if (project.heroEffect === "carter-stone-aurora") {
    return (
      <CarterStoneHeroEffect
        project={project}
        priority={priority}
        sizes={sizes}
        imageClassName={className}
      />
    );
  }

  const objectPosition = project.objectPosition ?? "center center";

  if (project.heroVideo) {
    return (
      <>
        <video
          autoPlay
          loop
          muted
          playsInline
          preload="metadata"
          poster={project.heroImage}
          aria-label={projectHeroAlt(project)}
          className={`${className} motion-reduce:hidden absolute inset-0 h-full w-full`}
          style={{ objectPosition }}
          src={project.heroVideo}
        />
        <Image
          src={project.heroImage}
          alt={projectHeroAlt(project)}
          fill
          priority={priority}
          className={`${className} hidden motion-reduce:block`}
          style={{ objectPosition }}
          sizes={sizes}
        />
      </>
    );
  }

  return (
    <Image
      src={project.heroImage}
      alt={projectHeroAlt(project)}
      fill
      priority={priority}
      className={className}
      style={{ objectPosition }}
      sizes={sizes}
    />
  );
}