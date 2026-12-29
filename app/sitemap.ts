import type { MetadataRoute } from "next";
import { getFieldNoteSummaries, getProjects } from "@/lib/content";
import { SITE_URL } from "@/lib/site";

/** Last content update for Home, About and the case studies (portfolio rewrite, 20 Dec 2026). */
const PAGES_UPDATED = "2026-12-20";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(PAGES_UPDATED);
  const caseStudies = getProjects().map((project) => ({
    url: `${SITE_URL}/works/${project.slug}`,
    lastModified,
    changeFrequency: "monthly" as const,
    priority: 0.8,
  }));

  const fieldNotes = getFieldNoteSummaries().filter((note) => !note.demo);
  const newestNote = fieldNotes
    .map((note) => note.updatedAt ?? note.publishedAt)
    .sort()
    .at(-1);
  const fieldNoteEntries = [
    {
      url: `${SITE_URL}/field-notes`,
      lastModified: newestNote ? new Date(newestNote) : lastModified,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    },
    ...fieldNotes.map((note) => ({
      url: `${SITE_URL}/field-notes/${note.slug}`,
      lastModified: new Date(note.updatedAt ?? note.publishedAt),
      changeFrequency: "monthly" as const,
      priority: 0.6,
    })),
  ];

  return [
    {
      url: SITE_URL,
      lastModified,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/about`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/contact`,
      lastModified,
      changeFrequency: "monthly",
      priority: 0.7,
    },
    {
      url: `${SITE_URL}/works`,
      lastModified: new Date("2026-12-21"),
      changeFrequency: "monthly",
      priority: 0.8,
    },
    ...caseStudies,
    ...fieldNoteEntries,
  ];
}
