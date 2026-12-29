import Image from "next/image";

type ArticleFigureProps = {
  src: string;
  alt: string;
  caption?: string;
  width: number;
  height: number;
};

/**
 * Plain, static article figure, always the width of the 688px text column.
 * Keeps the native ratio, with width and height reserved so nothing shifts.
 */
export function ArticleFigure({
  src,
  alt,
  caption,
  width,
  height,
}: ArticleFigureProps) {
  return (
    <figure data-article-figure className="mt-8 w-full">
      <Image
        src={src}
        alt={alt}
        width={width}
        height={height}
        sizes="(max-width: 768px) 90vw, 688px"
        className="block h-auto w-full rounded-[4px] border border-cream-3 bg-cream-2"
      />
      {caption ? (
        <figcaption className="type-small-compact mt-3 text-taupe-ink md:type-small">
          {caption}
        </figcaption>
      ) : null}
    </figure>
  );
}
