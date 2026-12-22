import Image from "next/image";
import { CarterStoneHeroEffect } from "@/components/CarterStoneHeroEffect";
import type { Project } from "@/lib/content/types";
import { projectHeroAlt } from "@/lib/projectHeroAlt";

type ProjectHeroMediaProps = {
  project: Pick<
    Project,
    | "heroImage"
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

  return (
    <Image
      src={project.heroImage}
      alt={projectHeroAlt(project)}
      fill
      priority={priority}
      className={className}
      style={{
        objectPosition: project.objectPosition ?? "center center",
      }}
      sizes={sizes}
    />
  );
}