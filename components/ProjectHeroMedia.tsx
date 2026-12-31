import { CarterStoneHeroEffect } from "@/components/CarterStoneHeroEffect";
import { SettledMedia } from "@/components/SettledMedia";
import type { Project } from "@/lib/content/types";
import { MEDIA_GROUND } from "@/lib/media";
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
    | "heroBlurDataURL"
    | "cardBackground"
  >;
  priority?: boolean;
  sizes: string;
  className?: string;
  /** Optional scale applied to the video and its poster. */
  mediaZoom?: number;
  mediaZoomOrigin?: string;
  play?: "hero" | "card";
};

export function ProjectHeroMedia({
  project,
  priority,
  sizes,
  className = "object-cover",
  mediaZoom,
  mediaZoomOrigin,
  play = "hero",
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
  const zoomed = typeof mediaZoom === "number" && mediaZoom !== 1;
  const mediaClass = zoomed ? `${className} object-cover` : className;
  const ground = project.cardBackground ?? MEDIA_GROUND;

  return (
    <SettledMedia
      poster={project.heroImage}
      alt={projectHeroAlt(project)}
      blurDataURL={project.heroBlurDataURL}
      ground={ground}
      mp4={project.heroVideo}
      webm={project.heroVideoWebm}
      priority={priority}
      sizes={sizes}
      className={`${mediaClass} absolute inset-0 h-full w-full`}
      objectPosition={objectPosition}
      mediaZoom={mediaZoom}
      mediaZoomOrigin={mediaZoomOrigin}
      play={project.heroVideo || project.heroVideoWebm ? play : "none"}
    />
  );
}
