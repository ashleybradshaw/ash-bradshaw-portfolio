import fs from "node:fs";
import path from "node:path";
import { slugifyHeading, typographQuotes } from "@/lib/content/strings";

function typographInline(nodes: InlineNode[], state = { doubleOpen: true }): InlineNode[] {
  return nodes.map((node) => {
    if (node.type === "text") {
      return { type: "text", value: typographQuotes(node.value, state) };
    }
    if (node.type === "code") {
      return node;
    }
    return { ...node, children: typographInline(node.children, state) };
  });
}

function parseCopy(source: string) {
  return typographInline(parseInline(source));
}

export { slugifyHeading };

/**
 * Small block parser for Field Notes markdown.
 * Returns a typed block tree rendered by components/field-notes/ArticleBody.tsx.
 * No HTML strings, no dangerouslySetInnerHTML, no markdown dependency.
 */

export type InlineNode =
  | { type: "text"; value: string }
  | { type: "bold"; children: InlineNode[] }
  | { type: "italic"; children: InlineNode[] }
  | { type: "code"; value: string }
  | { type: "link"; href: string; external: boolean; children: InlineNode[] };

export type MarkdownBlock =
  | { type: "heading"; level: 2 | 3; id: string; text: string; children: InlineNode[] }
  | { type: "paragraph"; children: InlineNode[] }
  | { type: "list"; ordered: boolean; items: InlineNode[][] }
  | { type: "blockquote"; children: InlineNode[] }
  | { type: "note"; children: InlineNode[] }
  | { type: "code"; lang?: string; value: string }
  | {
      type: "image";
      src: string;
      alt: string;
      /** Optional caption from the markdown title: ![alt](/path.webp "Caption") */
      caption?: string;
      width: number;
      height: number;
    }
  | { type: "rule" };

const PUBLIC_DIR = path.join(process.cwd(), "public");

/** Intrinsic size of a WebP file (VP8, VP8L or VP8X), used to reserve layout space. */
function readWebpSize(file: string): { width: number; height: number } {
  const buf = fs.readFileSync(file);
  if (
    buf.length < 30 ||
    buf.toString("ascii", 0, 4) !== "RIFF" ||
    buf.toString("ascii", 8, 12) !== "WEBP"
  ) {
    throw new Error(`not a WebP file: ${file}`);
  }
  const chunk = buf.toString("ascii", 12, 16);
  if (chunk === "VP8X") {
    return { width: 1 + buf.readUIntLE(24, 3), height: 1 + buf.readUIntLE(27, 3) };
  }
  if (chunk === "VP8L") {
    const bits = buf.readUInt32LE(21);
    return { width: 1 + (bits & 0x3fff), height: 1 + ((bits >> 14) & 0x3fff) };
  }
  if (chunk === "VP8 ") {
    return {
      width: buf.readUInt16LE(26) & 0x3fff,
      height: buf.readUInt16LE(28) & 0x3fff,
    };
  }
  throw new Error(`unsupported WebP chunk ${chunk}: ${file}`);
}

function isAllowedHref(href: string) {
  return (
    href.startsWith("/") || href.startsWith("#") || href.startsWith("https://")
  );
}

function findClosing(source: string, marker: string, from: number) {
  const index = source.indexOf(marker, from);
  return index === -1 ? -1 : index;
}

export function parseInline(source: string): InlineNode[] {
  const nodes: InlineNode[] = [];
  let buffer = "";
  let i = 0;

  const flush = () => {
    if (buffer) {
      nodes.push({ type: "text", value: buffer });
      buffer = "";
    }
  };

  while (i < source.length) {
    const char = source[i];

    if (char === "\\") {
      if (i + 1 < source.length) {
        buffer += source[i + 1];
        i += 2;
        continue;
      }
    }

    if (char === "`") {
      const end = findClosing(source, "`", i + 1);
      if (end !== -1) {
        flush();
        nodes.push({ type: "code", value: source.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    if (char === "*" && source[i + 1] === "*") {
      const end = findClosing(source, "**", i + 2);
      if (end !== -1 && end > i + 2) {
        flush();
        nodes.push({ type: "bold", children: parseInline(source.slice(i + 2, end)) });
        i = end + 2;
        continue;
      }
    }

    if (char === "*" || char === "_") {
      const prev = source[i - 1];
      const boundaryOk = char === "*" || !prev || /\s|\(/.test(prev);
      const end = findClosing(source, char, i + 1);
      if (boundaryOk && end !== -1 && end > i + 1 && !/\s/.test(source[i + 1])) {
        flush();
        nodes.push({ type: "italic", children: parseInline(source.slice(i + 1, end)) });
        i = end + 1;
        continue;
      }
    }

    if (char === "[" && source[i - 1] !== "!") {
      const close = findClosing(source, "]", i + 1);
      if (close !== -1 && source[close + 1] === "(") {
        const endParen = findClosing(source, ")", close + 2);
        if (endParen !== -1) {
          const label = source.slice(i + 1, close);
          const href = source.slice(close + 2, endParen).trim();
          flush();
          if (isAllowedHref(href)) {
            nodes.push({
              type: "link",
              href,
              external: href.startsWith("https://"),
              children: parseInline(label),
            });
          } else {
            nodes.push(...parseInline(label));
          }
          i = endParen + 1;
          continue;
        }
      }
    }

    buffer += char;
    i += 1;
  }

  flush();
  return nodes;
}

export function inlineToText(nodes: InlineNode[]): string {
  return nodes
    .map((node) => {
      switch (node.type) {
        case "text":
        case "code":
          return node.value;
        default:
          return inlineToText(node.children);
      }
    })
    .join("");
}

const FENCE = /^```\s*([\w-]*)\s*$/;
const IMAGE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/;
const HEADING = /^(#{2,3})\s+(.+?)\s*#*\s*$/;
const RULE = /^(-{3,}|\*{3,}|_{3,})\s*$/;
const BULLET = /^[-*+]\s+(.*)$/;
const ORDERED = /^\d+[.)]\s+(.*)$/;
const QUOTE = /^>\s?(.*)$/;

function isBlockStart(line: string) {
  return (
    FENCE.test(line) ||
    IMAGE.test(line) ||
    HEADING.test(line) ||
    RULE.test(line) ||
    BULLET.test(line) ||
    ORDERED.test(line) ||
    QUOTE.test(line)
  );
}

export function parseFieldNoteMarkdown(
  markdown: string,
  context: string,
): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n?/g, "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  const headingIds = new Map<string, number>();
  let i = 0;

  const uniqueId = (text: string) => {
    const base = slugifyHeading(text) || "section";
    const seen = headingIds.get(base) ?? 0;
    headingIds.set(base, seen + 1);
    return seen === 0 ? base : `${base}-${seen + 1}`;
  };

  while (i < lines.length) {
    const line = lines[i].trim();

    if (!line) {
      i += 1;
      continue;
    }

    const fence = line.match(FENCE);
    if (fence) {
      const code: string[] = [];
      i += 1;
      while (i < lines.length && !/^```\s*$/.test(lines[i].trim())) {
        code.push(lines[i]);
        i += 1;
      }
      if (i >= lines.length) {
        throw new Error(`${context}: unclosed code fence`);
      }
      i += 1;
      blocks.push({
        type: "code",
        ...(fence[1] ? { lang: fence[1] } : {}),
        value: code.join("\n"),
      });
      continue;
    }

    const image = line.match(IMAGE);
    if (image) {
      const src = image[2];
      if (!src.startsWith("/") || !src.toLowerCase().endsWith(".webp")) {
        throw new Error(`${context}: images must be local WebP files (${src})`);
      }
      if (!fs.existsSync(path.join(PUBLIC_DIR, src))) {
        throw new Error(`${context}: image not found in public: ${src}`);
      }
      const caption = image[3]?.trim();
      blocks.push({
        type: "image",
        src,
        alt: typographQuotes(image[1].trim()),
        ...(caption ? { caption: typographQuotes(caption) } : {}),
        ...readWebpSize(path.join(PUBLIC_DIR, src)),
      });
      i += 1;
      continue;
    }

    const heading = line.match(HEADING);
    if (heading) {
      const text = heading[2].trim();
      blocks.push({
        type: "heading",
        level: heading[1].length === 2 ? 2 : 3,
        id: uniqueId(text),
        text: typographQuotes(text),
        children: parseCopy(text),
      });
      i += 1;
      continue;
    }

    if (/^#\s/.test(line)) {
      throw new Error(`${context}: use ## or ### in the body; the title comes from frontmatter`);
    }

    if (RULE.test(line)) {
      blocks.push({ type: "rule" });
      i += 1;
      continue;
    }

    if (QUOTE.test(line)) {
      const quoted: string[] = [];
      while (i < lines.length && QUOTE.test(lines[i].trim())) {
        quoted.push(lines[i].trim().match(QUOTE)![1].trim());
        i += 1;
      }
      const first = quoted[0] ?? "";
      const isNote = /^note\b:?/i.test(first);
      if (isNote) {
        quoted[0] = first.replace(/^note\b:?\s*/i, "");
      }
      const text = quoted.filter(Boolean).join(" ");
      blocks.push({ type: isNote ? "note" : "blockquote", children: parseCopy(text) });
      continue;
    }

    const bullet = BULLET.test(line);
    const ordered = ORDERED.test(line);
    if (bullet || ordered) {
      const pattern = bullet ? BULLET : ORDERED;
      const items: InlineNode[][] = [];
      while (i < lines.length && pattern.test(lines[i].trim())) {
        let item = lines[i].trim().match(pattern)![1].trim();
        i += 1;
        while (
          i < lines.length &&
          lines[i].trim() &&
          !isBlockStart(lines[i].trim()) &&
          /^\s+/.test(lines[i])
        ) {
          item += ` ${lines[i].trim()}`;
          i += 1;
        }
        items.push(parseCopy(item));
      }
      blocks.push({ type: "list", ordered, items });
      continue;
    }

    const paragraph: string[] = [line];
    i += 1;
    while (i < lines.length && lines[i].trim() && !isBlockStart(lines[i].trim())) {
      paragraph.push(lines[i].trim());
      i += 1;
    }
    blocks.push({ type: "paragraph", children: parseCopy(paragraph.join(" ")) });
  }

  return blocks;
}

/** Plain text of the body, used for the automatic reading time. */
export function blocksToPlainText(blocks: MarkdownBlock[]): string {
  return blocks
    .map((block) => {
      switch (block.type) {
        case "heading":
        case "paragraph":
        case "blockquote":
        case "note":
          return inlineToText(block.children);
        case "list":
          return block.items.map(inlineToText).join(" ");
        case "code":
          return block.value;
        case "image":
          return block.alt;
        default:
          return "";
      }
    })
    .join(" ");
}

export function countWords(text: string) {
  return text.split(/\s+/).filter(Boolean).length;
}

export function readingTimeMinutes(words: number) {
  return Math.max(1, Math.ceil(words / 200));
}
