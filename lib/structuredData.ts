import type { Project } from "@/lib/content/types";
import { CONTENT_UPDATED, SITE_NAME, SITE_URL } from "@/lib/site";

const PERSON_ID = `${SITE_URL}/#person`;
const WEBSITE_ID = `${SITE_URL}/#website`;

const knowsAbout = [
  "Product design",
  "UX design",
  "Design engineering",
  "Discovery and user research",
  "Information architecture",
  "Service design",
  "Design systems",
  "Accessibility (WCAG)",
  "Prototyping",
  "React",
  "Fintech",
  "Health tech",
  "AI-assisted product design",
];

function personNode() {
  return {
    "@type": "Person",
    "@id": PERSON_ID,
    name: SITE_NAME,
    jobTitle: "Senior Product Designer and Design Engineer",
    description:
      "Senior Product Designer and Design Engineer in Manchester with over 11 years owning design end to end across large enterprise systems and consumer products, from discovery to working code.",
    url: SITE_URL,
    image: `${SITE_URL}/opengraph-image.png`,
    address: {
      "@type": "PostalAddress",
      addressLocality: "Manchester",
      addressCountry: "GB",
    },
    alumniOf: {
      "@type": "CollegeOrUniversity",
      name: "University of Leeds",
    },
    hasCredential: {
      "@type": "EducationalOccupationalCredential",
      name: "BSc (1st Class) Marketing and Brand Management",
      recognizedBy: {
        "@type": "CollegeOrUniversity",
        name: "University of Leeds",
      },
    },
    knowsAbout,
    worksFor: {
      "@type": "Organization",
      name: "ASHLEYBRADSHAW LIMITED",
    },
    sameAs: [
      "https://www.linkedin.com/in/ashleyjohnbradshaw",
      "https://github.com/ashleybradshaw",
      "https://x.com/ashjonbradshaw",
      "https://www.instagram.com/ashleyjohnbradshaw/",
    ],
  };
}

export function buildSiteGraph(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        "@id": WEBSITE_ID,
        name: SITE_NAME,
        url: SITE_URL,
        inLanguage: "en-GB",
        publisher: { "@id": PERSON_ID },
      },
      personNode(),
    ],
  };
}

export function buildProfilePage(): Record<string, unknown> {
  return {
    "@context": "https://schema.org",
    "@type": "ProfilePage",
    mainEntity: { "@id": PERSON_ID },
    dateModified: CONTENT_UPDATED,
  };
}

function absoluteUrl(path: string) {
  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }

  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

function dateCreatedFromYear(year: string) {
  const match = /(\d{4})/.exec(year.trim());
  return match?.[1];
}

export function buildWork(project: Project): Record<string, unknown> {
  const description = project.metaDescription ?? project.hookSummary;
  const dateCreated = dateCreatedFromYear(project.year);
  const name = project.jsonLdName ?? project.title;
  const headline = project.jsonLdHeadline ?? name;
  const shared = {
    "@id": `${SITE_URL}/works/${project.slug}#work`,
    name,
    headline,
    description,
    creator: { "@id": PERSON_ID },
    inLanguage: "en-GB",
    image: absoluteUrl(project.heroImage),
    ...(dateCreated ? { dateCreated } : {}),
  };

  const work =
    project.slug === "repdaily"
      ? {
          ...shared,
          "@type": "SoftwareApplication",
          url: "https://repdaily.app",
          applicationCategory: "HealthApplication",
          operatingSystem: "iOS, Android",
        }
      : {
          ...shared,
          "@type": "CreativeWork",
          url: `${SITE_URL}/works/${project.slug}`,
        };

  return {
    "@context": "https://schema.org",
    "@graph": [
      work,
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          {
            "@type": "ListItem",
            position: 2,
            name: "Works",
            item: `${SITE_URL}/works`,
          },
          {
            "@type": "ListItem",
            position: 3,
            name,
            item: `${SITE_URL}/works/${project.slug}`,
          },
        ],
      },
    ],
  };
}

/** CollectionPage plus Home / Works breadcrumb for the /works archive. */
export function buildWorksIndex(projects: Project[]): Record<string, unknown> {
  const url = `${SITE_URL}/works`;

  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "CollectionPage",
        "@id": `${url}#collection`,
        url,
        name: `Works | ${SITE_NAME}`,
        description:
          "All case studies by Ashley Bradshaw: product design, design engineering and brand work across fintech, health, consumer apps and global campaigns.",
        inLanguage: "en-GB",
        isPartOf: { "@id": WEBSITE_ID },
        about: { "@id": PERSON_ID },
        mainEntity: {
          "@type": "ItemList",
          numberOfItems: projects.length,
          itemListElement: projects.map((project, index) => ({
            "@type": "ListItem",
            position: index + 1,
            name: project.title,
            url: `${SITE_URL}/works/${project.slug}`,
          })),
        },
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
          { "@type": "ListItem", position: 2, name: "Works", item: url },
        ],
      },
    ],
  };
}
