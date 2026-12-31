import { GalleryLoopingVideo } from "@/components/GalleryLoopingVideo";
import { SettledMedia } from "@/components/SettledMedia";
import type { ProjectGalleryItem } from "@/lib/content/types";
import { MEDIA_GROUND } from "@/lib/media";

type SplitMediaFrameProps = {
  item: ProjectGalleryItem;
  title: string;
  sizes: string;
  pairSlot?: "start" | "end" | "full";
  pairRow?: number;
};

/**
 * Square case-study frame. The picture inside is oversized and lags the frame
 * on scroll. The frame itself keeps its size and place in the stack.
 */
export function SplitMediaFrame({
  item,
  title,
  sizes,
  pairSlot = "full",
  pairRow,
}: SplitMediaFrameProps) {
  const label = item.alt ?? title;
  const contain = item.fit === "contain" || Boolean(item.video || item.videoWebm);
  const mediaClass =
    "pointer-events-none select-none " +
    (contain ? "object-contain" : "object-cover") +
    " object-center";
  const ratio = item.aspectRatio ?? "1 / 1";
  const ground = item.background ?? MEDIA_GROUND;

  return (
    <figure
      className="split-media-frame"
      data-split-media={item.src}
      data-pair-slot={pairSlot}
      style={{
        aspectRatio: ratio,
        backgroundColor: ground,
        ...(pairRow ? { ["--split-pair-row" as string]: String(pairRow) } : {}),
      }}
    >
      <div className="split-media-parallax">
        {item.video || item.videoWebm ? (
          <GalleryLoopingVideo
            mp4={item.video}
            webm={item.videoWebm}
            webmCodec={item.videoWebmCodec}
            poster={item.src}
            label={label}
            className={mediaClass}
            sizes={sizes}
            blurDataURL={item.blurDataURL}
            ground={ground}
          />
        ) : (
          <SettledMedia
            poster={item.src}
            alt={label}
            blurDataURL={item.blurDataURL}
            ground={ground}
            sizes={sizes}
            className={`${mediaClass} absolute inset-0 h-full w-full`}
            play="none"
          />
        )}
      </div>
    </figure>
  );
}
