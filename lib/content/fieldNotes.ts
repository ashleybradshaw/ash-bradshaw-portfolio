import fs from "node:fs";
import path from "node:path";
import matter from "gray-matter";
import { cache } from "react";
import { formatFieldNoteDate } from "@/lib/content/fieldNoteDates";
import { pickFeaturedFieldNote } from "@/lib/content/fieldNotePick";
import { applyContentTokens } from "@/lib/site";

export { formatFieldNoteDate };
export { pickFeaturedFieldNote };
import {
  blocksToPlainText,
  countWords,
  parseFieldNoteMarkdown,
  readingTimeMinutes,
  type MarkdownBlock,
} from "@/lib/content/fieldNotesMarkdown";

export const FIELD_NOTE_CATEGORIES = [
  "AI and craft",
  "Design engineering",
  "Product craft",
  "Process",
] as const;

export type FieldNoteCategory = (typeof FIELD_NOTE_CATEGORIES)[number];

export type FieldNoteAuthor = {
  name: string;
  role: string;
  url?: string;
  initials: string;
  isGuest: boolean;
};

export const DEFAULT_AUTHOR: FieldNoteAuthor = {
  name: "Ashley Bradshaw",
  role: "Senior Product Designer and Design Engineer",
  initials: "AB",
  isGuest: false,
};

export type FieldNote = {
  slug: string;
  title: string;
  summary: string;
  publishedAt: string;
  updatedAt?: string;
  category: FieldNoteCategory;
  tags: string[];
  featured: boolean;
  /** Product or brand the note is about, shown as a badge on cards. */
  subject?: string;
  /** Short hook-only title for preview cards. Falls back to title. */
  cardTitle?: string;
  /** Shorter title for <title> and social cards. Falls back to title. */
  seoTitle?: string;
  /** Short title for the article nav bar. Falls back to title (with ellipsis). */
  navTitle?: string;
  coverImage?: string;
  coverAlt?: string;
  author: FieldNoteAuthor;
  draft: boolean;
  demo: boolean;
  /** Optional Works project slug linked above the author band. */
  relatedWork?: string;
  blocks: MarkdownBlock[];
  wordCount: number;
  readingTime: number;
};

/** Card and list data without the block tree, safe to pass to client components. */
export type FieldNoteSummary = Omit<FieldNote, "blocks">;

const CONTENT_DIR = path.join(process.cwd(), "content", "field-notes");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function fail(file: string, message: string): never {
  throw new Error(`content/field-notes/${file}: ${message}`);
}

function asString(value: unknown) {
  if (typeof value === "string") return value.trim();
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function asDate(value: unknown, file: string, field: string) {
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) fail(file, `${field} is not a valid date`);
    return value.toISOString().slice(0, 10);
  }
  const text = asString(value);
  if (!ISO_DATE.test(text) || Number.isNaN(Date.parse(text))) {
    fail(file, `${field} must be an ISO date (YYYY-MM-DD)`);
  }
  return text;
}

function asBoolean(value: unknown) {
  return value === true || value === "true";
}

function initialsOf(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

function parseAuthor(value: unknown, file: string): FieldNoteAuthor {
  if (value === undefined || value === null) return DEFAULT_AUTHOR;
  if (typeof value !== "object" || Array.isArray(value)) {
    fail(file, "author must be a mapping with name and role");
  }
  const record = value as Record<string, unknown>;
  const name = asString(record.name);
  if (!name) fail(file, "author.name is required when author is set");
  const url = asString(record.url);
  if (url && !url.startsWith("https://")) fail(file, "author.url must start with https://");
  return {
    name,
    role: asString(record.role) || "Guest author",
    ...(url ? { url } : {}),
    initials: asString(record.avatarInitials) || initialsOf(name),
    isGuest: name !== DEFAULT_AUTHOR.name,
  };
}

function parseFile(file: string): FieldNote {
  const raw = applyContentTokens(
    fs.readFileSync(path.join(CONTENT_DIR, file), "utf8"),
  );
  const parsed = matter(raw);
  const data = parsed.data as Record<string, unknown>;
  const fileSlug = file.replace(/\.md$/, "");

  const title = asString(data.title);
  if (!title) fail(file, "title is required");
  const slug = asString(data.slug) || fileSlug;
  if (slug !== fileSlug) fail(file, `slug "${slug}" must match the filename "${fileSlug}"`);
  const summary = asString(data.summary);
  if (!summary) fail(file, "summary is required");
  const publishedAt = asDate(data.publishedAt, file, "publishedAt");
  const updatedAt =
    data.updatedAt === undefined ? undefined : asDate(data.updatedAt, file, "updatedAt");

  const category = asString(data.category);
  if (!(FIELD_NOTE_CATEGORIES as readonly string[]).includes(category)) {
    fail(file, `category "${category}" must be one of: ${FIELD_NOTE_CATEGORIES.join(", ")}`);
  }

  const coverImage = asString(data.coverImage) || undefined;
  if (coverImage) {
    if (!coverImage.startsWith("/") || !coverImage.toLowerCase().endsWith(".webp")) {
      fail(file, "coverImage must be a local WebP path");
    }
    if (!fs.existsSync(path.join(PUBLIC_DIR, coverImage))) {
      fail(file, `coverImage not found in public: ${coverImage}`);
    }
  }

  const subject = asString(data.subject) || undefined;
  const cardTitle = asString(data.cardTitle) || undefined;
  const seoTitle = asString(data.seoTitle) || undefined;
  const navTitle = asString(data.navTitle) || undefined;
  const relatedWork = asString(data.relatedWork) || undefined;

  const tags = Array.isArray(data.tags)
    ? data.tags.map(asString).filter(Boolean)
    : [];

  const blocks = parseFieldNoteMarkdown(parsed.content, `content/field-notes/${file}`);
  const wordCount = countWords(blocksToPlainText(blocks));

  return {
    slug,
    title,
    summary,
    publishedAt,
    ...(updatedAt && updatedAt !== publishedAt ? { updatedAt } : {}),
    category: category as FieldNoteCategory,
    tags,
    featured: asBoolean(data.featured),
    ...(subject ? { subject } : {}),
    ...(cardTitle ? { cardTitle } : {}),
    ...(seoTitle ? { seoTitle } : {}),
    ...(navTitle ? { navTitle } : {}),
    ...(coverImage ? { coverImage, coverAlt: asString(data.coverAlt) || title } : {}),
    author: parseAuthor(data.author, file),
    draft: asBoolean(data.draft),
    demo: asBoolean(data.demo),
    ...(relatedWork ? { relatedWork } : {}),
    blocks,
    wordCount,
    readingTime: readingTimeMinutes(wordCount),
  };
}

const loadAll = cache((): FieldNote[] => {
  if (!fs.existsSync(CONTENT_DIR)) return [];
  const files = fs
    .readdirSync(CONTENT_DIR)
    .filter((file) => file.endsWith(".md"))
    .sort();
  const notes = files.map(parseFile);

  const seen = new Set<string>();
  for (const note of notes) {
    if (seen.has(note.slug)) throw new Error(`Duplicate Field Note slug: ${note.slug}`);
    seen.add(note.slug);
  }

  return notes
    .filter((note) => !note.draft)
    .sort(
      (a, b) =>
        b.publishedAt.localeCompare(a.publishedAt) || a.slug.localeCompare(b.slug),
    );
});

export function getFieldNotes(): FieldNote[] {
  return loadAll();
}

export function getFieldNote(slug: string): FieldNote | undefined {
  return loadAll().find((note) => note.slug === slug);
}

export function getFieldNoteSlugs(): string[] {
  return loadAll().map((note) => note.slug);
}

export function toFieldNoteSummary(note: FieldNote): FieldNoteSummary {
  const { blocks: _blocks, ...summary } = note;
  void _blocks;
  return summary;
}

export function getFieldNoteSummaries(): FieldNoteSummary[] {
  return loadAll().map(toFieldNoteSummary);
}

/** Categories that have at least one published note, in the canonical order. */
export function getFieldNoteCategories(): FieldNoteCategory[] {
  const used = new Set(loadAll().map((note) => note.category));
  return FIELD_NOTE_CATEGORIES.filter((category) => used.has(category));
}


/**
 * Previous is the older note, next is the newer note, in published order.
 * No wrap-around, so the first and last notes have one neighbour each.
 */
export function getAdjacentFieldNotes(slug: string): {
  previous?: FieldNoteSummary;
  next?: FieldNoteSummary;
} {
  const notes = loadAll();
  const index = notes.findIndex((note) => note.slug === slug);
  if (index === -1) return {};
  const older = notes[index + 1];
  const newer = notes[index - 1];
  return {
    ...(older ? { previous: toFieldNoteSummary(older) } : {}),
    ...(newer ? { next: toFieldNoteSummary(newer) } : {}),
  };
}
