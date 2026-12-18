import { ImageResponse } from "next/og";
import { loadOgFonts, OG_CONTENT_TYPE, OG_SIZE, SiteOgCard } from "@/lib/ogCard";

export const runtime = "nodejs";
export const alt = "Ashley Bradshaw, Senior Product Designer and Design Engineer";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;

export default async function OpengraphImage() {
  return new ImageResponse(<SiteOgCard />, {
    ...size,
    fonts: await loadOgFonts(),
  });
}
