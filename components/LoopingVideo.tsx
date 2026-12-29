type LoopingVideoProps = {
  mp4?: string;
  webm?: string;
  poster: string;
  label: string;
  className?: string;
  objectPosition?: string;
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
  preload = "metadata",
  autoPlay = true,
}: LoopingVideoProps) {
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
      style={objectPosition ? { objectPosition } : undefined}
    >
      {webm ? <source src={webm} type="video/webm" /> : null}
      {mp4 ? <source src={mp4} type="video/mp4" /> : null}
      Your browser does not support the video tag.
    </video>
  );
}
