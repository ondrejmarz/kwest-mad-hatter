const COMBINING_MARKS = /\p{M}/gu;

/** Text as a search compares it: no accents, no case, single spaces. */
export const foldForSearch = (text: string): string =>
  text.normalize('NFD').replace(COMBINING_MARKS, '').toLowerCase().replace(/\s+/g, ' ').trim();

/**
 * Whether any of the texts contains every word of the query, accents and case aside, so "drepy"
 * finds "Dřepy" and "noc hra" finds "Noční hra". An empty query matches everything.
 */
export function matchesQuery(texts: readonly string[], query: string): boolean {
  const words = foldForSearch(query)
    .split(' ')
    .filter((word) => word.length > 0);
  if (words.length === 0) return true;
  const haystack = texts.map(foldForSearch).join(' ');
  return words.every((word) => haystack.includes(word));
}
