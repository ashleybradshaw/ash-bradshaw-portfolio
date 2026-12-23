import { OG_CONTENT_TYPE, OG_SIZE } from "@/lib/ogCard";

// Same card as the Open Graph image. Next.js needs the route config declared
// here directly, so only the image function and static params are shared.
export {
  default,
  generateStaticParams,
  generateImageMetadata,
} from "./opengraph-image";

export const runtime = "nodejs";
export const alt = "Field Notes article by Ashley Bradshaw";
export const size = OG_SIZE;
export const contentType = OG_CONTENT_TYPE;
export const dynamicParams = false;
