type LoopingVideoProps = {
  mp4?: string;
  webm?: string;
  poster: string;
  label: string;
  className?: string;
  objectPosition?: string;
  mediaZoom?: number;
  mediaZoomOrigin?: string;
  preload?: "none" | "metadata" | "auto";
  autoPlay?: boolean;
};

/** Silent looping clip. WebM is listed first when present, then MP4. */
export function LoopingVideo({
  mp4,
  webm,
  poster,
  label,
  className = "object-cover",
  objectPosition,
  mediaZoom,
  mediaZoomOrigin,
  preload = "metadata",
  autoPlay = true,
}: LoopingVideoProps) {
  const zoomed = typeof mediaZoom === "number" && mediaZoom !== 1;
  return (
    <video
      autoPlay={autoPlay}
      loop
      muted
      playsInline
      disablePictureInPicture
      preload={preload}
      poster={poster}
      aria-label={label}
      className={className}
      data-media-zoom={zoomed ? String(mediaZoom) : undefined}
      style={{
        ...(objectPosition ? { objectPosition } : {}),
        ...(zoomed
          ? {
              transform: `scale(${mediaZoom})`,
              transformOrigin: mediaZoomOrigin ?? "center center",
            }
          : {}),
      }}
    >
      {webm ? <source src={webm} type="video/webm" /> : null}
      {mp4 ? <source src={mp4} type="video/mp4" /> : null}
      Your browser does not support the video tag.
    </video>
  );
}
