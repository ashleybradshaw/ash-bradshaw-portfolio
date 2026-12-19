/**
 * Newest featured note, else the newest note (notes arrive newest first).
 * Kept free of Node imports so client components can use it.
 */
export function pickFeaturedFieldNote<T extends { featured?: boolean }>(
  notes: T[],
): T | undefined {
  return notes.find((note) => note.featured) ?? notes[0];
}
