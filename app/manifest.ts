import type { MetadataRoute } from "next";
import { SITE_NAME } from "@/lib/site";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: SITE_NAME,
    short_name: SITE_NAME,
    description:
      "Senior Product Designer and Design Engineer in Manchester. Over 11 years owning design end to end, from discovery to working code.",
    start_url: "/",
    display: "browser",
    background_color: "#FFF9E6",
    theme_color: "#FFF9E6",
    lang: "en-GB",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "64x64",
        type: "image/x-icon",
      },
      {
        src: "/icon.png",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/apple-icon.png",
        sizes: "64x64",
        type: "image/png",
      },
    ],
  };
}
