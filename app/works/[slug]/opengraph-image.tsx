import { ImageResponse } from "next/og";
import { getProject, getProjects } from "@/lib/content";
import {
  ArticleOgCard,
  coverDataUrl,
  loadOgFonts,
  OG_CONTENT_TYPE,
  OG_SIZE,
  SiteOgCard,
} from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "Case study by Ashley Bradshaw";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamicParams = false;

export function generateStaticParams() {
  return getProjects().map((project) => ({ slug: project.slug }));
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  const fonts = await loadOgFonts();

  if (!project) {
    return new ImageResponse(<SiteOgCard />, { ...size, fonts });
  }

  const cover = project.heroImage ? await coverDataUrl(project.heroImage) : null;
  return new ImageResponse(
    <ArticleOgCard
      title={project.title}
      cover={cover}
    />,
    { ...size, fonts },
  );
}
