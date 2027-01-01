export type NavLink = {
  href: string;
  label: string;
  external?: boolean;
};

export type NavContent = {
  sprayLabel: string;
  primary: NavLink[];
  secondary: NavLink[];
};

export type HeroCard = {
  id: string;
  title: string;
  lead: string;
  cta: string;
  href: string;
  body: string;
};

export type HeroContent = {
  subtitle: string;
  title: string;
  cards: HeroCard[];
};

export type CareerArcContent = {
  title: string;
  kicker?: string;
  heading?: string;
  paragraphs: string[];
};

export type ServiceItem = {
  number: string;
  title: string;
  subtitle: string;
  body: string;
  image: string;
  imageAlt: string;
};

export type ServicesContent = {
  subtitle: string;
  title: string;
  items: ServiceItem[];
};

export type SectionHeading = {
  subtitle: string;
  title: string;
};

export type AboutContent = {
  subtitle: string;
  title: string;
  headline: string;
  availabilityCta: string;
  sell: string[];
  originsTitle: string;
  origins: string[];
};

export type RoleBadge = "contract" | "current";

export type ExperienceRole = {
  id: string;
  title: string;
  company: string;
  dates: string;
  badges: RoleBadge[];
  bulletPoints: string[];
};

export type EarlyCareer = {
  label: string;
  dates: string;
  copy: string;
};

export type ExperienceContent = {
  subtitle: string;
  title: string;
  roles: ExperienceRole[];
  earlyCareer?: EarlyCareer;
};

export type Referral = {
  quote: string;
  name: string;
  role: string;
  avatar: string;
};

export type ReferralsContent = {
  subtitle: string;
  title: string;
  items: Referral[];
};

export type FooterContent = {
  brand: string;
  copyright: string;
  location: string;
  timezone: string;
  availabilityCta: string;
  fieldNotes?: NavLink;
  social: NavLink[];
};

/** Any project slug. Projects are discovered from content/projects/*.md, so new slugs need no code change. */
export type ProjectSlug = string;

export type ProjectSection = {
  id: string;
  title: string;
  kind: "prose" | "list";
  blocks: string[];
  /** Bullet items that follow the intro paragraphs in a mixed section. */
  items?: string[];
  /** Gallery `src` values that belong with this section when `layout` is `split`. */
  media?: string[];
};

export type ProjectLink = {
  label: string;
  href: string;
};

/** Gallery still, or a looping clip whose WebP `src` is the poster and reduced-motion fallback. */
export type ProjectGalleryItem = {
  src: string;
  alt?: string;
  /** Optional MP4 source for a silent looping gallery clip. */
  video?: string;
  /** Optional WebM source, listed before the MP4 when both exist. */
  videoWebm?: string;
  /** WebM codec. AV1 sources need a codec-qualified type so browsers can fall back to MP4. */
  videoWebmCodec?: "av1" | "vp9";
  /** Optional slide ratio override, e.g. "1 / 1". Split frames otherwise use the poster’s native ratio. */
  aspectRatio?: string;
  /** How the media fills the slide. Contain keeps the full frame visible. */
  fit?: "cover" | "contain";
  /** Optional slide ground, used behind contained media. */
  background?: string;
  /** Shared id so two stills can sit side by side on a split-layout phone view. */
  mobilePair?: string;
  /** Build-time blur placeholder for the poster. */
  blurDataURL?: string;
  /** Poster pixel width, read at build time. */
  width?: number;
  /** Poster pixel height, read at build time. */
  height?: number;
  /** Native poster ratio, e.g. "1920 / 1080", read at build time. */
  nativeAspectRatio?: string;
};

export type Project = {
  slug: ProjectSlug;
  /** Display order across the homepage, /works and prev/next pairs (ascending). */
  order: number;
  /** Shown in the homepage Selected Works grid. */
  featured: boolean;
  /** Descriptive alt text for the hero image. */
  heroAlt?: string;
  /** Optional Open Graph and Twitter image alt. Falls back to heroAlt, then title. */
  ogAlt?: string;
  /** Optional share-image cover. Falls back to `heroImage` when omitted. */
  ogImage?: string;
  /** Optional JSON-LD name. Falls back to the display title. */
  jsonLdName?: string;
  /** Optional JSON-LD headline. Falls back to the display title. */
  jsonLdHeadline?: string;
  client: string;
  year: string;
  role: string;
  service: string;
  title: string;
  hookSummary: string;
  headerSubtitle: string;
  seoTitle?: string;
  metaDescription?: string;
  sections: ProjectSection[];
  heroImage: string;
  heroBlurDataURL?: string;
  cardBlurDataURL?: string;
  /** Optional looping hero video (MP4). The WebP `heroImage` is the poster and reduced-motion fallback. */
  heroVideo?: string;
  /** Optional WebM hero source, listed before `heroVideo` when both exist. */
  heroVideoWebm?: string;
  /** Optional scale on the hero video and poster, e.g. 1.15. */
  mediaZoom?: number;
  /** Optional transform-origin for `mediaZoom`, e.g. "45% 50%". */
  mediaZoomOrigin?: string;
  /** Optional project-card still. Falls back to `heroImage` when omitted. */
  cardImage?: string;
  /** Optional looping project-card video (MP4). The WebP `cardImage` is the poster. */
  cardVideo?: string;
  /** Optional WebM card source, listed before `cardVideo` when both exist. */
  cardVideoWebm?: string;
  /** Descriptive alt text for the project card media. */
  cardAlt?: string;
  /** How card media fills the card frame. */
  cardFit?: "cover" | "contain";
  /** Optional card media ground, used behind contained media. */
  cardBackground?: string;
  /** Optional scale on the card video and poster, e.g. 1.2. */
  cardMediaZoom?: number;
  /** Optional transform-origin for `cardMediaZoom`, e.g. "47% 50%". */
  cardMediaZoomOrigin?: string;
  /** Optional object-position for card media, e.g. "46% 50%". */
  cardObjectPosition?: string;
  /** Optional live hero treatment (WebGL overlay with static fallbacks). */
  heroEffect?: "carter-stone-aurora";
  objectPosition?: string;
  /** Opt-in case study layout. `split` is the 50/50 copy and media treatment. */
  layout?: "split";
  images: ProjectGalleryItem[];
  /** Optional sitemap lastmod date, YYYY-MM-DD. */
  updated?: string;
  links: ProjectLink[];
  /** Optional Field Note slug linked from the end of this case study. */
  relatedFieldNote?: string;
};
