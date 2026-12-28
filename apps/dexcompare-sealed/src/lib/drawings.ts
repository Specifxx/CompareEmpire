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
//   • A drawing known ahead goes in with its `window`: the page names it under "next drawing" and lists its products as missed only
//     once entries have closed.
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
  /** The day the drawing ran (Walmart), or closed or was reported open (Target), YYYY-MM-DD, US time. */
  day: string;
  /** A drawing with a known entry window, both as UTC instants. Until it closes it is "next", never "missed" (upcomingDrawings). */
  window?: { opens: string; closes: string };
  source: { name: string; url: string };
  items: readonly DrawingItem[];
}

// Newest first. Products the sources named that we do not track, or cannot tell apart, are left out on purpose.
export const DRAWINGS: readonly Drawing[] = [
  {
    // Known ahead (read 27 Dec). The source: "one design at random" for the Ascended Heroes Mega Tin, so all three designs are here.
    id: "walmart-2026-12-29",
    retailer: "Walmart",
    day: "2026-12-29",
    window: { opens: "2026-12-29T22:00:00Z", closes: "2026-12-29T23:00:00Z" },
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/walmart-draw-system-guide" },
    items: [
      { slug: "destined-rivals-elite-trainer-box", drawingCents: 6997 },
      { slug: "prismatic-evolutions-elite-trainer-box", drawingCents: 6900 },
      { slug: "black-bolt-booster-bundle", drawingCents: 3998 },
      { slug: "30th-celebration-binder-collection-wave-2", drawingCents: 3997 },
      { slug: "mega-evolution-tin-ascended-heroes-mega-meganium-ex", drawingCents: 2986 },
      { slug: "mega-evolution-tin-ascended-heroes-mega-emboar-ex", drawingCents: 2986 },
      { slug: "mega-evolution-tin-ascended-heroes-mega-feraligatr-ex", drawingCents: 2986 },
    ],
  },
  {
    // Closed 23 Dec, 11 AM ET. The source printed no price.
    id: "target-2026-12-23",
    retailer: "Target",
    day: "2026-12-23",
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/target-drawing-system" },
    items: [{ slug: "mega-forces-tin-mega-zeraora-ex" }, { slug: "mega-forces-tin-mega-dragonite-ex" }, { slug: "mega-forces-tin-mega-darkrai-ex" }],
  },
  {
    // Reported open 21 and 22 Dec with the same three products: one entry.
    id: "target-2026-12-22",
    retailer: "Target",
    day: "2026-12-22",
    source: { name: "Cardwire", url: "https://cardwire.com/article/pokemon-restock-tracker" },
    items: [
      { slug: "30th-celebration-ultra-premium-collection-night", drawingCents: 25000 },
      { slug: "30th-celebration-mew-figure-collection", drawingCents: 4000 },
      { slug: "hop-s-zacian-ex-box", drawingCents: 2500 },
    ],
  },
  {
    // The Mystery Power Box and the two-tin bundle left out: we do not track either.
    id: "walmart-2026-12-21",
    retailer: "Walmart",
    day: "2026-12-21",
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/walmart-draw-system-guide" },
    items: [
      { slug: "destined-rivals-elite-trainer-box", drawingCents: 6997 },
      { slug: "unova-heavy-hitters-premium-collection", drawingCents: 7997 },
      { slug: "30th-celebration-binder-collection-wave-2", drawingCents: 3997 },
    ],
  },
  {
    // The Black Kyurem ex & Melmetal ex box is not in our catalogue by that name, and the source does not say which Ultra-Premium
    // Collection (Day or Night) it was: both left out.
    id: "target-2026-12-17",
    retailer: "Target",
    day: "2026-12-17",
    source: { name: "Cardwire", url: "https://cardwire.com/article/pokemon-restock-tracker" },
    items: [{ slug: "mega-forces-tin-mega-darkrai-ex", drawingCents: 2500 }],
  },
  {
    // Sixteen products; these are the ones the source names and we track. The Ultra-Premium Collection was Day or Night at random. The
    // mini tin display and the two-bundle pack left out: we track neither.
    id: "walmart-2026-12-16",
    retailer: "Walmart",
    day: "2026-12-16",
    source: { name: "TrackaLacker", url: "https://www.trackalacker.com/articles/news/walmart-draw-system-guide" },
    items: [
      { slug: "30th-celebration-ultra-premium-collection-day", drawingCents: 22497 },
      { slug: "30th-celebration-ultra-premium-collection-night", drawingCents: 22497 },
      { slug: "ascended-heroes-elite-trainer-box", drawingCents: 8499 },
      { slug: "30th-celebration-elite-trainer-box", drawingCents: 7999 },
      { slug: "30th-celebration-ditto-premium-collection", drawingCents: 4997 },
      { slug: "white-flare-booster-bundle", drawingCents: 3998 },
    ],
  },
  {
    // Eleven drawings; the source names these three.
    id: "target-2026-12-16",
    retailer: "Target",
    day: "2026-12-16",
    source: { name: "Cardwire", url: "https://cardwire.com/article/pokemon-restock-tracker" },
    items: [
      { slug: "30th-celebration-ultra-premium-collection-day", drawingCents: 25000 },
      { slug: "unova-heavy-hitters-premium-collection", drawingCents: 8000 },
      { slug: "30th-celebration-ditto-premium-collection", drawingCents: 5000 },
    ],
  },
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
export const DRAWINGS_SHOWN = 7;

export interface DrawingPick {
  slug: string;
  /** The newest drawing that offered it. */
  drawing: Drawing;
  /** Every retailer among the shown drawings that offered it, newest first. */
  retailers: DrawingRetailer[];
  /** The newest drawing price known for it, if any source printed one. */
  drawingCents: number | null;
}

const closed = (d: Drawing, now: number) => !d.window || now >= Date.parse(d.window.closes);

/** Drawings whose entries have not closed yet, soonest first. Pure. */
export function upcomingDrawings(now: number, list: readonly Drawing[] = DRAWINGS): Drawing[] {
  return list.filter((d) => !closed(d, now)).sort((a, b) => a.window!.opens.localeCompare(b.window!.opens));
}

/** The newest `n` drawings whose entries have closed, newest first. Pure. */
export function latestDrawings(list: readonly Drawing[] = DRAWINGS, n = DRAWINGS_SHOWN, now: number = Date.now()): Drawing[] {
  return list.filter((d) => closed(d, now)).sort((a, b) => (a.day < b.day ? 1 : a.day > b.day ? -1 : 0)).slice(0, n);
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

/** "Tue, Dec 29, 5–6 PM ET (2–3 PM PT)": an entry window of whole hours in US time. Pure. */
export function drawingWindow(w: { opens: string; closes: string }): string {
  const at = (iso: string, timeZone: string) => new Date(iso).toLocaleString("en-US", { hour: "numeric", timeZone }).replace(/\s/g, " ");
  const span = (timeZone: string) => {
    const [from, to] = [at(w.opens, timeZone), at(w.closes, timeZone)];
    return from.slice(-2) === to.slice(-2) ? `${from.slice(0, -3)}–${to}` : `${from}–${to}`;
  };
  const day = new Date(w.opens).toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric", timeZone: "America/New_York" });
  return `${day}, ${span("America/New_York")} ET (${span("America/Los_Angeles")} PT)`;
}
