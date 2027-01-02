// The release calendar as one timeline (owner, 2027-01-02): sets and the products with a day of their own, together, by month. Pure.
import type { ProductRelease } from "./product-releases";
import type { PokemonSet } from "./sets";

export type TimelineItem = { kind: "set"; date: string; set: PokemonSet } | { kind: "product"; date: string; product: ProductRelease };

export interface TimelineMonth {
  /** The anchor: "february-2027". */
  id: string;
  /** "February 2027" */
  label: string;
  items: TimelineItem[];
}

/** Sets and products in date order (a set before a product of its day), `newestFirst` for what is already out. */
export function timelineItems(sets: readonly PokemonSet[], products: readonly ProductRelease[], newestFirst = false): TimelineItem[] {
  const all: TimelineItem[] = [
    ...sets.map((set) => ({ kind: "set" as const, date: set.releaseDate, set })),
    ...products.map((product) => ({ kind: "product" as const, date: product.releaseDate, product })),
  ];
  const way = newestFirst ? -1 : 1;
  return all.sort((a, b) => way * a.date.localeCompare(b.date) || (a.kind === b.kind ? 0 : a.kind === "set" ? -1 : 1));
}

/** The items under their months, in the order given. */
export function timelineMonths(items: readonly TimelineItem[]): TimelineMonth[] {
  const out: TimelineMonth[] = [];
  for (const item of items) {
    const label = new Date(`${item.date}T00:00:00Z`).toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });
    const last = out[out.length - 1];
    if (last?.label === label) last.items.push(item);
    else out.push({ id: label.toLowerCase().replace(" ", "-"), label, items: [item] });
  }
  return out;
}

/** Whole days from `today` to `date` (both YYYY-MM-DD), never under 0. */
export const daysUntil = (date: string, today: string): number => Math.max(0, Math.round((Date.parse(date) - Date.parse(today)) / 86_400_000));
