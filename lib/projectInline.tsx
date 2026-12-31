import { Fragment, type ReactNode } from "react";
import Link from "next/link";

/**
 * Inline project copy: **bold** as <strong>, ==figure== as a semibold ink highlight,
 * and [label](/path) as an internal link.
 */
export function renderProjectInline(text: string): ReactNode {
  const parts = text
    .split(/(\*\*[^*]+\*\*|==[^=]+==|\[[^\]]+\]\([^)]+\))/g)
    .filter(Boolean);

  return parts.map((part, index) => {
    const link = /^\[([^\]]+)\]\((\/[^)]+)\)$/.exec(part);
    if (link) {
      return (
        <Link
          key={index}
          href={link[2]}
          data-ui-sound=""
          className="underline underline-offset-4"
        >
          {link[1]}
        </Link>
      );
    }
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={index} className="font-bold">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return (
        <span key={index} className="font-semibold text-text-dark">
          {part.slice(2, -2)}
        </span>
      );
    }
    return <Fragment key={index}>{part}</Fragment>;
  });
}
