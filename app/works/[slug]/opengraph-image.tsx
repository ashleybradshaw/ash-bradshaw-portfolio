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
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamicParams = true;

export function generateStaticParams() {
  // Include the metadata id. A slug-only list replaces Next's image ids and
  // leaves /opengraph-image/card unmatched.
  return getProjects().map((project) => ({
    slug: project.slug,
    __metadata_id__: "card",
  }));
}

function projectOgAlt(project: {
  ogAlt?: string;
  heroAlt?: string;
  title: string;
}) {
  return project.ogAlt ?? project.heroAlt ?? `${project.title} case study`;
}

export async function generateImageMetadata({
  params,
}: {
  params: { slug: string };
}) {
  const project = getProject(params.slug);
  return [
    {
      id: "card",
      alt: project ? projectOgAlt(project) : "Case study by Ashley Bradshaw",
      size: OG_SIZE,
      contentType: OG_CONTENT_TYPE,
    },
  ];
}

export default async function OpengraphImage({
  params,
}: {
  params: Promise<{ slug: string }>;
  id: Promise<string>;
}) {
  const { slug } = await params;
  const project = getProject(slug);
  const fonts = await loadOgFonts();

  if (!project) {
    return new ImageResponse(<SiteOgCard />, { ...size, fonts });
  }

  const coverSrc = project.ogImage ?? project.heroImage;
  const cover = coverSrc ? await coverDataUrl(coverSrc) : null;
  return new ImageResponse(
    <ArticleOgCard
      title={project.title}
      cover={cover}
    />,
    { ...size, fonts },
  );
}
