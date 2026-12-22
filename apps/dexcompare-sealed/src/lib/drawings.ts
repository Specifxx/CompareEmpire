// The Walmart and Target Pokémon drawings (owner, 2026-12-14: untapped-demand research, item 6, "walmart drawing pokemon" a breakout
// search). Both US chains now sell their scarcest Pokémon product by drawing: a one-hour or one-day entry window, winners picked at
// random, only winners pay. Most entrants lose, and they search for where else the product is in stock. /us/missed-the-drawing
// answers that: each product a recent drawing offered, with the cheapest US store that has it in stock today.
//
// Pure data and helpers (no database): the page's loader is lib/drawings-data.ts. ADD A DRAWING by adding one entry at the TOP of
// DRAWINGS: the retailer, the day it ran (or closed), a named source that listed its products, and each product's catalogue slug.
// Rules (DECISIONS.md, 2026-12-14):
//   • A product goes in only by its own slug in our catalogue: never a guess, never a similar product. A drawing product we do not
//     track is left out.
//   • `drawingCents` only when the source printed the retailer's price for it. It is the price a winner paid, shown so a visitor can
//     see how far today's cheapest store is above (or below) it. Never estimated.
//   • A source is a page that named the drawing's products; the page links it. No drawing date is ever invented.

export type DrawingRetailer = "Walmart" | "Target";

export interface DrawingItem {
  /** Our catalogue slug (/us/p/<slug>). */
  slug: string;
  /** The retailer's own price in the drawing, in US cents, only when the source printed it. */
  drawingCents?: number;
}

export interface Drawing {
  id: string;
  retailer: DrawingRetailer;
  /** The day the drawing ran (Walmart) or closed (Target), YYYY-MM-DD, US time. */
  day: string;
  source: { name: string; url: string };
  items: readonly DrawingItem[];
}

// Newest first. Products the sources named that we do not track, or cannot tell apart, are left out on purpose.
export const DRAWINGS: readonly Drawing[] = [
  {
    // Target's 10 Dec round (closed 11 Dec, 11 AM ET). One Piece Illustration Box Vol. 10 left out: not a Pokémon product.
    id: "target-2026-12-11",
    retailer: "Target",
    day: "2026-12-11",
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/target-drawing-system" },
    items: [
      { slug: "30th-celebration-greninja-ex-box" },
      { slug: "30th-celebration-knock-out-collection" },
      { slug: "mega-charizard-x-ex-ultra-premium-collection-2" },
      { slug: "first-partner-illustration-collection-series-2-2" },
      { slug: "charizard-ex-special-collection-2" },
    ],
  },
  {
    // Target's 9 Dec round (closed 10 Dec). The tin, the Tech Sticker Collection and the Ultimate Collection left out: the source
    // does not say which art or set, and we will not guess.
    id: "target-2026-12-10",
    retailer: "Target",
    day: "2026-12-10",
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/target-drawing-system" },
    items: [
      { slug: "30th-anniversary-mini-tin" },
      { slug: "30th-celebration-sylveon-ex-box" },
      { slug: "ascended-heroes-elite-trainer-box" },
      { slug: "hop-s-zacian-ex-box" },
      { slug: "delta-reign-3-pack-blister" },
    ],
  },
  {
    // Walmart's 9 Dec drawing, 2-3 PM PT. Prices as the source printed them.
    id: "walmart-2026-12-09",
    retailer: "Walmart",
    day: "2026-12-09",
    source: { name: "Cardwire", url: "https://cardwire.com/article/walmart-pokemon-cards" },
    items: [
      { slug: "30th-anniversary-mini-tin", drawingCents: 1300 },
      { slug: "delta-reign-booster-bundle", drawingCents: 3500 },
    ],
  },
];

/** How many of the newest drawings the page lists. Older ones drop off by themselves as new ones are added. */
export const DRAWINGS_SHOWN = 4;

export interface DrawingPick {
  slug: string;
  /** The newest drawing that offered it. */
  drawing: Drawing;
  /** Every retailer among the shown drawings that offered it, newest first. */
  retailers: DrawingRetailer[];
  /** The newest drawing price known for it, if any source printed one. */
  drawingCents: number | null;
}

/** The newest `n` drawings, newest first. Pure. */
export function latestDrawings(list: readonly Drawing[] = DRAWINGS, n = DRAWINGS_SHOWN): Drawing[] {
  return [...list].sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).slice(0, n);
}

/** Each product of the given drawings once, in the order of its newest drawing. Pure. */
export function drawingPicks(drawings: readonly Drawing[]): DrawingPick[] {
  const out = new Map<string, DrawingPick>();
  for (const d of drawings) {
    for (const it of d.items) {
      const seen = out.get(it.slug);
      if (!seen) {
        out.set(it.slug, { slug: it.slug, drawing: d, retailers: [d.retailer], drawingCents: it.drawingCents ?? null });
        continue;
      }
      if (!seen.retailers.includes(d.retailer)) seen.retailers.push(d.retailer);
      if (seen.drawingCents == null && it.drawingCents != null) seen.drawingCents = it.drawingCents;
    }
  }
  return [...out.values()];
}

/** How today's cheapest price sits against the drawing price: rounded whole percent, + above, − below. Pure. */
export function vsDrawing(nowCents: number, drawingCents: number): number {
  return Math.round(((nowCents - drawingCents) / drawingCents) * 100);
}

/** "Thu 11 Dec" style: the drawing's day as a short US date. Pure (UTC, so the server and the browser agree). */
export function drawingDay(day: string): string {
  const d = new Date(`${day}T12:00:00Z`);
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "UTC" });
}
