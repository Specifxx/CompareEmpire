// The gift list: product slugs kept in this browser (localStorage), and shared as the link itself (/list#g=slug,slug). Nothing is
// sent anywhere: the part after # never reaches a server.
export const LIST_KEY = "pika-gift-list";
export const LIST_MAX = 30;

const SLUG = /^[a-z0-9][a-z0-9-]{0,140}$/;

/** Clean slugs, in order, no repeats, at most LIST_MAX. */
export function cleanList(xs: unknown): string[] {
  if (!Array.isArray(xs)) return [];
  return [...new Set(xs.filter((x): x is string => typeof x === "string" && SLUG.test(x)))].slice(0, LIST_MAX);
}

export function parseStored(s: string | null): string[] {
  try {
    return cleanList(JSON.parse(s ?? "[]"));
  } catch {
    return [];
  }
}

export const toggle = (list: string[], slug: string): string[] => (list.includes(slug) ? list.filter((x) => x !== slug) : cleanList([...list, slug]));

export const shareHash = (list: string[]): string => `#g=${cleanList(list).join(",")}`;

/** The list in a shared link, or null when the link carries none. */
export function fromHash(hash: string): string[] | null {
  const m = /^#g=([a-z0-9,-]*)$/.exec(hash);
  const list = m ? cleanList(m[1].split(",")) : [];
  return list.length ? list : null;
}

export function readList(): string[] {
  try {
    return parseStored(localStorage.getItem(LIST_KEY));
  } catch {
    return [];
  }
}

export function writeList(list: string[]): void {
  try {
    localStorage.setItem(LIST_KEY, JSON.stringify(cleanList(list)));
  } catch {
    /* private mode: the list lasts as long as the page */
  }
}
