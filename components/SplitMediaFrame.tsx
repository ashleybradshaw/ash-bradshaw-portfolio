import { GalleryLoopingVideo } from "@/components/GalleryLoopingVideo";
import { SettledMedia } from "@/components/SettledMedia";
import type { ProjectGalleryItem } from "@/lib/content/types";

type SplitMediaFrameProps = {
  item: ProjectGalleryItem;
  title: string;
  sizes: string;
  pairSlot?: "start" | "end" | "full";
  pairRow?: number;
};

function frameRatio(item: ProjectGalleryItem) {
  if (item.aspectRatio) {
    return item.aspectRatio;
  }
  if (item.nativeAspectRatio) {
    return item.nativeAspectRatio;
  }
  if (item.width && item.height) {
    return `${item.width} / ${item.height}`;
  }
  return "1 / 1";
}

function ratioNumber(ratio: string) {
  const [width, height] = ratio.split("/").map((part) => Number(part.trim()));
  if (!width || !height) {
    return 1;
  }
  return width / height;
}

/**
 * Case-study frame at the item’s native ratio. Contain keeps the whole picture
 * visible. Cover items keep the oversized parallax lag; contain items skip that
 * oversize so the lag cannot crop the frame.
 */
export function SplitMediaFrame({
  item,
  title,
  sizes,
  pairSlot = "full",
  pairRow,
}: SplitMediaFrameProps) {
  const label = item.alt ?? title;
  const contain = item.fit !== "cover";
  const mediaClass =
    "pointer-events-none select-none " +
    (contain ? "object-contain" : "object-cover") +
    " object-center";
  const ratio = frameRatio(item);
  const ground = item.background ?? "transparent";

  return (
    <figure
      className="split-media-frame"
      data-split-media={item.src}
      data-pair-slot={pairSlot}
      data-fit={contain ? "contain" : "cover"}
      style={{
        aspectRatio: ratio,
        backgroundColor: ground,
        ["--split-frame-ratio" as string]: String(ratioNumber(ratio)),
        ...(pairRow ? { ["--split-pair-row" as string]: String(pairRow) } : {}),
      }}
    >
      <div className="split-media-parallax">
        {item.video || item.videoWebm ? (
          <GalleryLoopingVideo
            mp4={item.video}
            webm={item.videoWebm}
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
