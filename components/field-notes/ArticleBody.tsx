import Link from "next/link";
import { Fragment, type ReactNode } from "react";
import { ArticleFigure } from "@/components/field-notes/ArticleFigure";
import { MaskedTitle } from "@/components/MaskedTitle";
import { ScrollFocal } from "@/components/ScrollFocal";
import {
  inlineToText,
  type InlineNode,
  type MarkdownBlock,
} from "@/lib/content/fieldNotesMarkdown";

/**
 * Long-form reading styles: Plus Jakarta regular (400), 17 to 18px, 1.7 leading.
 */
const prose =
  "font-sans text-lead font-normal leading-[1.7] tracking-[-0.005em] text-text-dark";

/** Opening body paragraph: a quiet step above body, below the deck summary. */
const leadProse =
  "font-sans text-deck-sm font-normal leading-[1.65] tracking-[-0.005em] text-text-dark";

/** Quiet meta line for `**Reference:**` entries in the section-breakers note. */
const referenceProse =
  "font-sans text-[13px] font-normal leading-5 tracking-[-0.005em] text-taupe-ink";

const linkBase =
  "rounded-[4px] font-normal underline decoration-1 underline-offset-[3px] transition-colors duration-[400ms] ease-in-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)]";
const linkDefault = `${linkBase} text-text-dark hover:text-[var(--hero-on-cream)]`;
const linkMuted = `${linkBase} text-taupe-ink hover:text-text-dark`;

function renderInline(
  nodes: InlineNode[],
  keyPrefix = "i",
  mutedLinks = false,
): ReactNode {
  const linkClass = mutedLinks ? linkMuted : linkDefault;
  return nodes.map((node, index) => {
    const key = `${keyPrefix}-${index}`;
    switch (node.type) {
      case "text":
        return <Fragment key={key}>{node.value}</Fragment>;
      case "bold":
        return (
          <strong key={key} className="font-bold">
            {renderInline(node.children, key, mutedLinks)}
          </strong>
        );
      case "italic":
        return <em key={key}>{renderInline(node.children, key, mutedLinks)}</em>;
      case "code":
        return (
          <code
            key={key}
            className="rounded-[4px] bg-cream-3 px-1.5 py-0.5 font-mono text-[0.9em] text-text-dark"
          >
            {node.value}
          </code>
        );
      case "link":
        if (node.external) {
          return (
            <a
              key={key}
              href={node.href}
              target="_blank"
              rel="noopener noreferrer"
              data-ui-sound=""
              className={linkClass}
            >
              {renderInline(node.children, key, mutedLinks)}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          );
        }
        return (
          <Link
            key={key}
            href={node.href}
            data-ui-sound=""
            className={linkClass}
          >
            {renderInline(node.children, key, mutedLinks)}
          </Link>
        );
      default:
        return null;
    }
  });
}

function isReferenceParagraph(children: InlineNode[]): boolean {
  if (children.length === 0) return false;
  const first = children[0];
  if (first.type !== "bold") return false;
  const label = inlineToText(first.children).trim();
  return /^Reference:?$/i.test(label);
}

function paragraphSpacingClass(
  index: number,
  blocks: MarkdownBlock[],
  isReference: boolean,
): string {
  if (index === 0) return "mt-0";
  const prev = blocks[index - 1];
  if (prev?.type === "heading") {
    // Tighter coupling: heading belongs to the text underneath.
    return isReference ? "mt-2" : "mt-3 md:mt-4";
  }
  if (isReference) return "mt-3";
  // Cleaner paragraph rhythm than mt-5, especially on 360px to 390px mobile.
  return "mt-7 md:mt-6";
}

function renderBlock(
  block: MarkdownBlock,
  index: number,
  blocks: MarkdownBlock[],
  firstParagraphIndex: number,
): ReactNode {
  const key = `block-${index}`;
  switch (block.type) {
    case "heading":
      if (block.level === 2) {
        return (
          <MaskedTitle
            key={key}
            as="h2"
            id={block.id}
            text={block.text}
            className="mt-14 scroll-mt-28 text-balance font-display text-[28px] font-bold uppercase leading-9 tracking-[-0.01em] text-text-dark"
          />
        );
      }
      return (
        <h3
          key={key}
          id={block.id}
          className="mt-10 scroll-mt-28 text-balance font-display text-deck-sm font-bold uppercase leading-7 tracking-[-0.01em] text-text-dark"
        >
          {renderInline(block.children)}
        </h3>
      );
    case "paragraph": {
      const isLead = index === firstParagraphIndex;
      const isReference = isReferenceParagraph(block.children);
      const spacing = isLead
        ? "mt-8"
        : paragraphSpacingClass(index, blocks, isReference);
      const bodyClass = isReference
        ? referenceProse
        : isLead
          ? leadProse
          : prose;
      return (
        <p
          key={key}
          data-article-lead={isLead ? "" : undefined}
          data-article-reference={isReference ? "" : undefined}
          className={`${spacing} ${bodyClass}`}
        >
          {renderInline(block.children, "i", isReference)}
        </p>
      );
    }
    case "list": {
      const List = block.ordered ? "ol" : "ul";
      const prev = index > 0 ? blocks[index - 1] : null;
      const listTop =
        prev?.type === "heading" ? "mt-3 md:mt-4" : "mt-7 md:mt-6";
      return (
        <List
          key={key}
          className={`${listTop} flex flex-col gap-4 md:gap-5 pl-6 ${prose} ${
            block.ordered ? "list-decimal" : "list-disc"
          } marker:text-[var(--hero-on-cream)]`}
        >
          {block.items.map((item, itemIndex) => (
            <li key={`${key}-${itemIndex}`} className="pl-1">
              {renderInline(item)}
            </li>
          ))}
        </List>
      );
    }
    case "blockquote":
      return (
        <ScrollFocal key={key}>
          <blockquote
            data-article-pull-quote=""
            className="my-10 border-l-2 border-[var(--hero-accent)] py-1 pl-5 font-sans text-[1.375rem] font-normal leading-[1.4] tracking-[-0.01em] text-text-dark transition-colors duration-[400ms] ease-in-out md:text-[1.5rem]"
          >
            {renderInline(block.children)}
          </blockquote>
        </ScrollFocal>
      );
    case "note":
      return (
        <ScrollFocal key={key}>
          <aside
            data-field-note-callout
            aria-label="Note"
            className="mt-8 rounded-[4px] border border-cream-3 bg-cream-2 p-5"
          >
            <p className="mb-2 inline-flex items-center rounded-[4px] bg-[var(--hero-accent)] px-2 py-0.5 font-sans text-[11px] max-lg:text-[12px] font-bold uppercase leading-4 tracking-[0.08em] text-[var(--hero-on-accent)] transition-[background-color,color] duration-[400ms] ease-in-out">
              Note
            </p>
            <p className="font-sans text-base font-normal leading-[1.7] text-text-dark">
              {renderInline(block.children)}
            </p>
          </aside>
        </ScrollFocal>
      );
    case "code":
      return (
        <pre
          key={key}
          data-lang={block.lang}
          tabIndex={0}
          role="region"
          aria-label="Code block"
          className="mt-6 overflow-x-auto rounded-[4px] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-[var(--hero-accent)] focus-visible:ring-offset-2 focus-visible:ring-offset-cream-1 border border-cream-3 bg-cream-3/60 p-4 font-mono text-md font-normal leading-[1.6] text-text-dark"
        >
          <code>{block.value}</code>
        </pre>
      );
    case "image":
      return (
        <ScrollFocal key={key}>
          <ArticleFigure
            src={block.src}
            alt={block.alt}
            caption={block.caption}
            width={block.width}
            height={block.height}
          />
        </ScrollFocal>
      );
    case "rule":
      return (
        <hr
          key={key}
          data-article-rule=""
          className="my-10 border-0 border-t border-cream-3"
        />
      );
    default:
      return null;
  }
}

export function ArticleBody({ blocks }: { blocks: MarkdownBlock[] }) {
  const firstParagraphIndex = blocks.findIndex((block) => block.type === "paragraph");

  return (
    <div id="field-note-body" data-article-body className="mx-auto w-full max-w-[688px]">
      {blocks.map((block, index) =>
        renderBlock(block, index, blocks, firstParagraphIndex),
      )}
    </div>
  );
}
