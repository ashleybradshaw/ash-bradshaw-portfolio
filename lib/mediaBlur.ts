import "server-only";
import path from "node:path";
import sharp from "sharp";
import type { Project } from "@/lib/content/types";

const cache = new Map<string, Promise<string>>();

function publicFile(src: string) {
  const relative = src.replace(/^\//, "");
  return path.join(process.cwd(), "public", relative);
}

async function encodeBlur(src: string) {
  const file = publicFile(src);
  let quality = 42;
  let buffer = await sharp(file)
    .resize(16, 16, { fit: "inside" })
    .webp({ quality, effort: 4 })
    .toBuffer();

  while (buffer.length > 500 && quality > 12) {
    quality -= 8;
    buffer = await sharp(file)
      .resize(16, 16, { fit: "inside" })
      .webp({ quality, effort: 4 })
      .toBuffer();
  }

  return `data:image/webp;base64,${buffer.toString("base64")}`;
}

/** Tiny inlined blur placeholder, about 16px wide and 500 bytes or less. */
export function getBlurDataUrl(src: string) {
  const cached = cache.get(src);
  if (cached) {
    return cached;
  }

  const pending = encodeBlur(src).catch(() => "");
  cache.set(src, pending);
  return pending;
}

/** Attach build-time blur placeholders to a project's hero, card and gallery posters. */
export async function withProjectMediaBlur(project: Project): Promise<Project> {
  const heroBlurDataURL = project.heroImage
    ? await getBlurDataUrl(project.heroImage)
    : undefined;
  const cardBlurDataURL = project.cardImage
    ? await getBlurDataUrl(project.cardImage)
    : heroBlurDataURL;
  const withBlur = async (items: Project["images"]) =>
    Promise.all(
      items.map(async (item) => ({
        ...item,
        blurDataURL: await getBlurDataUrl(item.src),
      })),
    );
  const images = await withBlur(project.images);
  const sliderImages = project.sliderImages
    ? await withBlur(project.sliderImages)
    : undefined;

  return {
    ...project,
    ...(heroBlurDataURL ? { heroBlurDataURL } : {}),
    ...(cardBlurDataURL ? { cardBlurDataURL } : {}),
    images,
    ...(sliderImages ? { sliderImages } : {}),
  };
}
