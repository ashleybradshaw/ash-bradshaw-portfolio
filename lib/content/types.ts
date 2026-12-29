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
  contact?: NavLink;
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
};

export type Project = {
  slug: ProjectSlug;
  /** Display order across the homepage, /works and prev/next pairs (ascending). */
  order: number;
  /** Shown in the homepage Selected Works grid. */
  featured: boolean;
  /** Descriptive alt text for the hero image. */
  heroAlt?: string;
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
  /** Optional looping hero video (MP4). The WebP `heroImage` is the poster and reduced-motion fallback. */
  heroVideo?: string;
  /** Optional WebM hero source, listed before `heroVideo` when both exist. */
  heroVideoWebm?: string;
  /** Optional live hero treatment (WebGL overlay with static fallbacks). */
  heroEffect?: "carter-stone-aurora";
  objectPosition?: string;
  images: ProjectGalleryItem[];
  links: ProjectLink[];
  /** Optional Field Note slug linked from the end of this case study. */
  relatedFieldNote?: string;
};
