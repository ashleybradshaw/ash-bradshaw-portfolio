/**
 * Visually hidden separator between sibling inline items (links, chips, badges)
 * so copied or crawled text reads them as separate words. No visual change.
 */
export function TextSeparator() {
  return <span className="sr-only">, </span>;
}
