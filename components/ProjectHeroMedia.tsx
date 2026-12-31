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
  /** Optional scale applied to the video and its poster. */
  mediaZoom?: number;
  mediaZoomOrigin?: string;
};

export function ProjectHeroMedia({
  project,
  priority,
  sizes,
  className = "object-cover",
  mediaZoom,
  mediaZoomOrigin,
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
  const zoomed = typeof mediaZoom === "number" && mediaZoom !== 1;
  const mediaClass = zoomed ? `${className} object-cover` : className;
  const zoomStyle = zoomed
    ? {
        objectPosition,
        transform: `scale(${mediaZoom})`,
        transformOrigin: mediaZoomOrigin ?? "center center",
      }
    : { objectPosition };

  if (heroVideo || heroVideoWebm) {
    return (
      <>
        <LoopingVideo
          mp4={heroVideo}
          webm={heroVideoWebm}
          poster={project.heroImage}
          label={projectHeroAlt(project)}
          preload="metadata"
          className={`${mediaClass} motion-reduce:hidden absolute inset-0 h-full w-full`}
          objectPosition={objectPosition}
          mediaZoom={mediaZoom}
          mediaZoomOrigin={mediaZoomOrigin}
        />
        <Image
          src={project.heroImage}
          alt={projectHeroAlt(project)}
          fill
          priority={priority}
          className={`${mediaClass} hidden motion-reduce:block`}
          data-media-zoom={zoomed ? String(mediaZoom) : undefined}
          style={zoomStyle}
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
