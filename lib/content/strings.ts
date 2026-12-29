/** Coerce frontmatter values to trimmed strings, with an optional fallback. */
export function asString(value: unknown, fallback = "") {
  if (typeof value === "string") {
    return value.trim();
  }

  if (typeof value === "number" || typeof value === "boolean") {
    return String(value);
  }

  return fallback;
}

/**
 * Convert straight quotes and apostrophes in visible copy.
 * Leaves the source wording unchanged. Callers skip code, URLs and identifiers.
 */
export function typographQuotes(value: string, state = { doubleOpen: true }) {
  let result = "";

  for (let i = 0; i < value.length; i += 1) {
    const char = value[i];

    if (char === '"') {
      result += state.doubleOpen ? "\u201C" : "\u201D";
      state.doubleOpen = !state.doubleOpen;
      continue;
    }

    if (char === "'") {
      const prev = value[i - 1] ?? "";
      const next = value[i + 1] ?? "";
      const opens = !/[A-Za-z0-9]/.test(prev) && /[A-Za-z0-9]/.test(next);
      result += opens ? "\u2018" : "\u2019";
      continue;
    }

    result += char;
  }

  return result;
}

/** Visible copy: trim, then apply typographic quotes. */
export function asCopy(value: unknown, fallback = "") {
  return typographQuotes(asString(value, fallback));
}

/** URL-safe heading id used by project sections and Field Notes headings. */
export function slugifyHeading(title: string) {
  return title
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}
