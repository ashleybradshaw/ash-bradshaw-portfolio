import { ImageResponse } from "next/og";
import { getFieldNote, getFieldNoteSlugs } from "@/lib/content";
import {
  ArticleOgCard,
  coverDataUrl,
  loadOgFonts,
  OG_CONTENT_TYPE,
  OG_SIZE,
  SiteOgCard,
} from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "Field Notes article by Ashley Bradshaw";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamicParams = false;

export function generateStaticParams() {
  return getFieldNoteSlugs().map((slug) => ({ slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const note = getFieldNote(slug);
  const fonts = await loadOgFonts();

  if (!note) {
    return new ImageResponse(<SiteOgCard />, { ...size, fonts });
  }

  const cover = note.coverImage ? await coverDataUrl(note.coverImage) : null;

  return new ImageResponse(
    <ArticleOgCard title={note.title} category={note.category} cover={cover} />,
    { ...size, fonts },
  );
}
