import Image from "next/image";
import { CarterStoneHeroEffect } from "@/components/CarterStoneHeroEffect";
import { LoopingVideo } from "@/components/LoopingVideo";
import type { Project } from "@/lib/content/types";
import { projectHeroAlt } from "@/lib/projectHeroAlt";

type ProjectHeroMediaProps = {
  project: Pick<
    Project,
    | "heroImage"
    | "heroVideo"
    | "heroVideoWebm"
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
  const heroVideo = project.heroVideo;
  const heroVideoWebm = project.heroVideoWebm;

  if (heroVideo || heroVideoWebm) {
    return (
      <>
        <LoopingVideo
          mp4={heroVideo}
          webm={heroVideoWebm}
          poster={project.heroImage}
          label={projectHeroAlt(project)}
          preload="metadata"
          className={`${className} motion-reduce:hidden absolute inset-0 h-full w-full`}
          objectPosition={objectPosition}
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
