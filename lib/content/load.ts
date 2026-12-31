import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { applyContentTokens } from "@/lib/site";
import { cache } from "react";
import { asCopy, asString, slugifyHeading, typographQuotes } from "@/lib/content/strings";
import type {
  AboutContent,
  CareerArcContent,
  ExperienceContent,
  EarlyCareer,
  ExperienceRole,
  FooterContent,
  HeroCard,
  HeroContent,
  NavContent,
  NavLink,
  Project,
  ProjectGalleryItem,
  ProjectLink,
  ProjectSection,
  Referral,
  ReferralsContent,
  RoleBadge,
  SectionHeading,
  ServiceItem,
  ServicesContent,
} from "@/lib/content/types";

const CONTENT_DIR = path.join(process.cwd(), "content");

const PROJECTS_DIR = "projects";

function readMarkdown(relativePath: string) {
  const filePath = path.join(CONTENT_DIR, relativePath);
  const raw = applyContentTokens(fs.readFileSync(filePath, "utf8"));
  const parsed = matter(raw);

  return {
    data: parsed.data as Record<string, unknown>,
    body: parsed.content.trim(),
  };
}

function asOptionalString(value: unknown) {
  const next = asString(value);
  return next || undefined;
}

function asOptionalCopy(value: unknown) {
  const next = asCopy(value);
  return next || undefined;
}

function asStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => asString(item)).filter(Boolean);
}

function asMediaFit(value: unknown): "cover" | "contain" | undefined {
  const next = asString(value);
  return next === "cover" || next === "contain" ? next : undefined;
}

function asHexColor(value: unknown) {
  const next = asString(value);
  if (next === "media-ground" || next === "var(--media-ground)") {
    return "var(--media-ground)";
  }
  if (next === "cream-2" || next === "var(--color-cream-2)") {
    return "var(--color-cream-2)";
  }
  return /^#[0-9a-fA-F]{6}$/.test(next) ? next : undefined;
}

function asAspectRatio(value: unknown) {
  const next = asString(value);
  return /^\d+(?:\.\d+)?\s*\/\s*\d+(?:\.\d+)?$/.test(next) ? next : undefined;
}

function asMediaZoom(value: unknown) {
  const next = typeof value === "number" ? value : Number(asString(value));
  return Number.isFinite(next) && next > 0 ? next : undefined;
}

function asZoomOrigin(value: unknown) {
  const next = asString(value);
  return /^\d+(?:\.\d+)?%\s+\d+(?:\.\d+)?%$/.test(next) ? next : undefined;
}

/** Gallery entries are a WebP path, or an object with poster, optional videos and alt. */
function asGalleryItems(value: unknown): ProjectGalleryItem[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      if (typeof item === "string") {
        const src = asString(item);
        return src ? ({ src } satisfies ProjectGalleryItem) : null;
      }

      const record = (item ?? {}) as Record<string, unknown>;
      const src =
        asString(record.src) || asString(record.poster) || asString(record.image);
      if (!src) {
        return null;
      }

      const alt = asOptionalCopy(record.alt);
      const video = asOptionalString(record.video);
      const videoWebm = asOptionalString(record.videoWebm);
      const videoWebmCodecRaw = asOptionalString(record.videoWebmCodec);
      const videoWebmCodec =
        videoWebmCodecRaw === "av1" || videoWebmCodecRaw === "vp9"
          ? videoWebmCodecRaw
          : undefined;
      const aspectRatio = asAspectRatio(record.aspectRatio);
      const fit = asMediaFit(record.fit);
      const background = asHexColor(record.background);
      const mobilePair = asOptionalString(record.mobilePair);

      return {
        src,
        ...(alt ? { alt } : {}),
        ...(video ? { video } : {}),
        ...(videoWebm ? { videoWebm } : {}),
        ...(videoWebmCodec ? { videoWebmCodec } : {}),
        ...(aspectRatio ? { aspectRatio } : {}),
        ...(fit ? { fit } : {}),
        ...(background ? { background } : {}),
        ...(mobilePair ? { mobilePair } : {}),
      } satisfies ProjectGalleryItem;
    })
    .filter((item): item is ProjectGalleryItem => item !== null);
}

function stripComments(value: string) {
  return value.replace(/<!--[\s\S]*?-->/g, "").trim();
}

function splitParagraphs(value: string): string[] {
  return stripComments(value)
    .split(/\n\s*\n/)
    .map((paragraph) => typographQuotes(paragraph.replace(/\s*\n\s*/g, " ").trim()))
    .filter(Boolean);
}

function splitBullets(value: string): string[] {
  return stripComments(value)
    .split("\n")
    .map((line) => typographQuotes(line.replace(/^[-*]\s+/, "").trim()))
    .filter((line) => Boolean(line) && line !== "-");
}

function isBulletBody(value: string) {
  const lines = stripComments(value)
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length === 0) {
    return false;
  }

  const bullets = lines.filter((line) => /^[-*]\s/.test(line));
  return bullets.length >= Math.ceil(lines.length / 2);
}

function parseProjectSections(markdown: string): ProjectSection[] {
  return stripComments(markdown)
    .split(/^##\s+/m)
    .slice(1)
    .map((part) => {
      const newlineIndex = part.indexOf("\n");
      const title =
        newlineIndex === -1 ? part.trim() : part.slice(0, newlineIndex).trim();
      const displayTitle = typographQuotes(title);
      const body = newlineIndex === -1 ? "" : part.slice(newlineIndex + 1);
      const kind = isBulletBody(body) ? "list" : "prose";
      // Mixed section: intro paragraphs followed by a bullet list.
      const lines = stripComments(body).split("\n");
      const firstBullet = lines.findIndex((line) => /^[-*]\s/.test(line.trim()));
      const mixed =
        kind === "list" &&
        firstBullet > 0 &&
        lines.slice(0, firstBullet).some((line) => line.trim()) &&
        lines.slice(firstBullet).filter((line) => line.trim()).every((line) => /^[-*]\s/.test(line.trim()));

      return {
        id: slugifyHeading(title),
        title: displayTitle,
        kind: mixed ? "prose" : kind,
        blocks: mixed
          ? splitParagraphs(lines.slice(0, firstBullet).join("\n"))
          : kind === "list"
            ? splitBullets(body)
            : splitParagraphs(body),
        ...(mixed ? { items: splitBullets(lines.slice(firstBullet).join("\n")) } : {}),
      } satisfies ProjectSection;
    })
    .filter((section) => section.title.length > 0);
}

function asProjectLayout(value: unknown): "split" | undefined {
  return asString(value) === "split" ? "split" : undefined;
}

function asSectionMedia(value: unknown): Record<string, string[]> {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return {};
  }

  const groups: Record<string, string[]> = {};
  for (const [sectionId, list] of Object.entries(value as Record<string, unknown>)) {
    if (!Array.isArray(list)) {
      continue;
    }
    const srcs = list.map((item) => asString(item)).filter(Boolean);
    if (srcs.length > 0) {
      groups[sectionId] = srcs;
    }
  }
  return groups;
}

function asProjectLinks(value: unknown): ProjectLink[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        label: asCopy(record.label),
        href: asString(record.href),
      } satisfies ProjectLink;
    })
    .filter((link) => Boolean(link.label) && Boolean(link.href));
}

function asLinks(value: unknown): NavLink[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value.map((item) => {
    const record = (item ?? {}) as Record<string, unknown>;
    return {
      href: asString(record.href),
      label: asCopy(record.label),
      ...(record.external === true ? { external: true } : {}),
    };
  });
}

function asBadges(value: unknown): RoleBadge[] {
  return asStringArray(value).filter(
    (badge): badge is RoleBadge => badge === "contract" || badge === "current",
  );
}

export const getNav = cache((): NavContent => {
  const { data } = readMarkdown("nav.md");

  return {
    sprayLabel: asCopy(data.sprayLabel, "Spray"),
    primary: asLinks(data.primary),
    secondary: asLinks(data.secondary),
  };
});

export const getHero = cache((): HeroContent => {
  const { data } = readMarkdown("homepage/hero.md");
  const cards = Array.isArray(data.cards) ? data.cards : [];

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
    cards: cards.map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        id: asString(record.id),
        title: asCopy(record.title),
        lead: asCopy(record.lead),
        cta: asCopy(record.cta),
        href: asString(record.href),
        body: asCopy(record.body),
      } satisfies HeroCard;
    }),
  };
});

export const getCareerArc = cache((): CareerArcContent => {
  const { data, body } = readMarkdown("homepage/career-arc.md");
  const kicker = asOptionalCopy(data.kicker);
  const heading = asOptionalCopy(data.heading);

  return {
    title: asCopy(data.title),
    paragraphs: splitParagraphs(asString(data.body) || body),
    ...(kicker ? { kicker } : {}),
    ...(heading ? { heading } : {}),
  };
});

export const getServices = cache((): ServicesContent => {
  const { data } = readMarkdown("homepage/services.md");
  const items = Array.isArray(data.items) ? data.items : [];

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
    items: items.map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        number: asString(record.number),
        title: asCopy(record.title),
        subtitle: asCopy(record.subtitle),
        body: asCopy(record.body),
        image: asString(record.image),
        imageAlt: asCopy(record.imageAlt),
      } satisfies ServiceItem;
    }),
  };
});

export const getSelectedWorks = cache((): SectionHeading => {
  const { data } = readMarkdown("homepage/selected-works.md");

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
  };
});

export const getReferrals = cache((): ReferralsContent => {
  const { data } = readMarkdown("homepage/referrals.md");
  const items = Array.isArray(data.items) ? data.items : [];

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
    items: items.map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        quote: asCopy(record.quote),
        name: asCopy(record.name),
        role: asCopy(record.role),
        avatar: asString(record.avatar),
      } satisfies Referral;
    }),
  };
});

export const getAbout = cache((): AboutContent => {
  const { data, body } = readMarkdown("about/about.md");
  const stripped = stripComments(body);
  const originSection = parseProjectSections(body)[0];

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
    headline: asCopy(data.headline),
    availabilityCta: asCopy(data.availabilityCta, "Check Availability"),
    sell: splitParagraphs(stripped.split(/^##\s+/m)[0] ?? ""),
    originsTitle:
      originSection?.title ??
      asCopy(data.originsTitle, "Foundations & Origins"),
    origins: originSection?.blocks ?? [],
  };
});

export const getExperience = cache((): ExperienceContent => {
  const { data } = readMarkdown("about/experience.md");
  const roles = Array.isArray(data.roles) ? data.roles : [];

  return {
    subtitle: asCopy(data.subtitle),
    title: asCopy(data.title),
    roles: roles.map((item) => {
      const record = (item ?? {}) as Record<string, unknown>;
      return {
        id: asString(record.id),
        title: asCopy(record.title),
        company: asCopy(record.company),
        dates: asCopy(record.dates),
        badges: asBadges(record.badges),
        bulletPoints: asStringArray(record.bullets).map((item) => typographQuotes(item)),
      } satisfies ExperienceRole;
    }),
    ...earlyCareerFrom(data.earlyCareer),
  };
});

function earlyCareerFrom(value: unknown): { earlyCareer?: EarlyCareer } {
  if (!value || typeof value !== "object") return {};
  const record = value as Record<string, unknown>;
  return {
    earlyCareer: {
      label: asCopy(record.label),
      dates: asCopy(record.dates),
      copy: asCopy(record.copy),
    },
  };
}

export const getFooter = cache((): FooterContent => {
  const { data } = readMarkdown("footer.md");
  const fieldNotesRecord = (data.fieldNotes ?? {}) as Record<string, unknown>;
  const fieldNotesHref = asString(fieldNotesRecord.href);
  const fieldNotesLabel = asCopy(fieldNotesRecord.label);

  return {
    brand: asCopy(data.brand),
    copyright: asCopy(data.copyright),
    location: asCopy(data.location),
    timezone: asString(data.timezone, "GMT"),
    availabilityCta: asCopy(data.availabilityCta, "Check Availability"),
    ...(fieldNotesHref && fieldNotesLabel
      ? {
          fieldNotes: {
            href: fieldNotesHref,
            label: fieldNotesLabel,
          },
        }
      : {}),
    social: asLinks(data.social),
  };
});

/** Every markdown file in content/projects. */
function listProjectFiles(): string[] {
  return fs
    .readdirSync(path.join(CONTENT_DIR, PROJECTS_DIR))
    .filter((filename) => filename.endsWith(".md"));
}

function asOrder(value: unknown) {
  const order = typeof value === "number" ? value : Number(asString(value));
  return Number.isFinite(order) && asString(value) !== "" ? order : Number.MAX_SAFE_INTEGER;
}

/** Featured only when the frontmatter says `featured: true`. */
function asFeatured(value: unknown) {
  if (typeof value === "boolean") return value;
  return asString(value).toLowerCase() === "true";
}

function loadProject(filename: string): Project {
  const { data, body } = readMarkdown(`${PROJECTS_DIR}/${filename}`);
  const slugValue = asString(data.slug) || filename.replace(/\.md$/, "");

  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slugValue)) {
    throw new Error(`Invalid project slug in ${filename}: ${slugValue}`);
  }

  const headerSubtitle =
    asOptionalCopy(data.headerSubtitle) ?? asCopy(data.hookSummary);
  const links = asProjectLinks(data.links);
  const images = asGalleryItems(data.images);
  const sliderImages = asGalleryItems(data.sliderImages);
  const layout = asProjectLayout(data.layout);
  const sectionMedia = asSectionMedia(data.sectionMedia);
  const imageSrcs = new Set(images.map((item) => item.src));
  const sections = parseProjectSections(body).map((section) => {
    const media = sectionMedia[section.id];
    if (!media) {
      return section;
    }
    for (const src of media) {
      if (!imageSrcs.has(src)) {
        throw new Error(
          `Unknown section media in ${filename}: ${section.id} -> ${src}`,
        );
      }
    }
    return { ...section, media };
  });

  return {
    slug: slugValue,
    order: asOrder(data.order),
    featured: asFeatured(data.featured),
    heroAlt: asOptionalCopy(data.heroAlt),
    ogAlt: asOptionalCopy(data.ogAlt),
    jsonLdName: asOptionalCopy(data.jsonLdName),
    jsonLdHeadline: asOptionalCopy(data.jsonLdHeadline),
    client: asCopy(data.client),
    year: asString(data.year),
    role: asCopy(data.role),
    service: asCopy(data.service),
    title: asCopy(data.title),
    hookSummary: asCopy(data.hookSummary),
    headerSubtitle,
    seoTitle: asOptionalCopy(data.seoTitle),
    metaDescription: asOptionalCopy(data.metaDescription),
    heroImage: asString(data.heroImage),
    heroVideo: asOptionalString(data.heroVideo),
    heroVideoWebm: asOptionalString(data.heroVideoWebm),
    mediaZoom: asMediaZoom(data.mediaZoom),
    mediaZoomOrigin: asZoomOrigin(data.mediaZoomOrigin),
    cardImage: asOptionalString(data.cardImage),
    cardVideo: asOptionalString(data.cardVideo),
    cardVideoWebm: asOptionalString(data.cardVideoWebm),
    cardAlt: asOptionalCopy(data.cardAlt),
    cardFit: asMediaFit(data.cardFit),
    cardBackground: asHexColor(data.cardBackground),
    cardMediaZoom: asMediaZoom(data.cardMediaZoom),
    cardMediaZoomOrigin: asZoomOrigin(data.cardMediaZoomOrigin),
    cardObjectPosition: asOptionalString(data.cardObjectPosition),
    heroEffect:
      asOptionalString(data.heroEffect) === "carter-stone-aurora"
        ? "carter-stone-aurora"
        : undefined,
    objectPosition: asOptionalString(data.objectPosition),
    ...(layout ? { layout } : {}),
    images,
    ...(sliderImages.length > 0 ? { sliderImages } : {}),
    ...(asOptionalString(data.updated) ? { updated: asOptionalString(data.updated) } : {}),
    links,
    sections,
    ...(asOptionalString(data.relatedFieldNote)
      ? { relatedFieldNote: asOptionalString(data.relatedFieldNote) }
      : {}),
  };
}

/** All projects, sorted by `order`, then by slug. */
export const getProjects = cache((): Project[] => {
  const projects = listProjectFiles().map((filename) => loadProject(filename));
  const seen = new Set<string>();
  for (const project of projects) {
    if (seen.has(project.slug)) {
      throw new Error(`Duplicate project slug: ${project.slug}`);
    }
    seen.add(project.slug);
  }
  return projects.sort(
    (a, b) => a.order - b.order || a.slug.localeCompare(b.slug),
  );
});

/** Projects marked `featured: true`, for the homepage Selected Works grid. */
export const getFeaturedProjects = cache((): Project[] => {
  return getProjects().filter((project) => project.featured);
});

export const getProjectSlugs = cache((): string[] => {
  return getProjects().map((project) => project.slug);
});

export const getProjectBySlug = cache((slug: string): Project | undefined => {
  return getProjects().find((project) => project.slug === slug);
});

export const getProject = getProjectBySlug;
