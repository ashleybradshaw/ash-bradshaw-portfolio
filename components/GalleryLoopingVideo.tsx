"use client";

import { SettledMedia } from "@/components/SettledMedia";
import { MEDIA_GROUND } from "@/lib/media";

type GalleryLoopingVideoProps = {
  mp4?: string;
  webm?: string;
  webmCodec?: "av1" | "vp9";
  poster: string;
  label: string;
  className?: string;
  sizes: string;
  blurDataURL?: string;
  ground?: string;
};

/**
 * Gallery clip: blur and poster first, then play only the clip most in view.
 * Reduced motion keeps the poster and never starts playback.
 */
export function GalleryLoopingVideo({
  mp4,
  webm,
  webmCodec,
  poster,
  label,
  className = "object-cover",
  sizes,
  blurDataURL,
  ground = MEDIA_GROUND,
}: GalleryLoopingVideoProps) {
  return (
    <SettledMedia
      poster={poster}
      alt={label}
      blurDataURL={blurDataURL}
      ground={ground}
      mp4={mp4}
      webm={webm}
      webmCodec={webmCodec}
      sizes={sizes}
      className={`${className} absolute inset-0 h-full w-full`}
      play="gallery"
    />
  );
}
