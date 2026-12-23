// The two ranked guides (2026-12-23): "Best Pokémon Booster Boxes to Buy Right Now" and its Elite Trainer Box twin. What "best" means is
// one rule, said on the page: the price per pack, among the boxes that several of the country's stores really have. Nobody pays for a
// place and nothing here is an opinion, so the same prices always give the same list. The picks beside it answer what people buy a box
// for (a big chase card, an older set, the next release), each by a rule of its own, and never the same box twice.
//
// Pure: no database, no React, so the loader (data.ts) can ask it which boxes need a store's name. tests/ranked-guides.test.ts.
import type { ChaseCard } from "../../lib/chase-cards";
import type { ProductCardData } from "../../lib/data";
import type { BestFact } from "../../lib/answer-lines";
import { pctOf } from "../../lib/format";
import { packsForLabel } from "../../lib/packs";
import { SET_BY_CODE, type PokemonSet } from "../../lib/sets";

export const BOX = "Booster Box";
export const ETB = "Elite Trainer Box";
export const PC_ETB = "Pokémon Center Elite Trainer Box";
export type RankedKind = "box" | "etb";
const LABEL: Record<RankedKind, string> = { box: BOX, etb: ETB };

/** A box is ranked when this many of the country's stores have it in stock: one shop's odd price can't top the list. */
export const MIN_STORES = 5;
/** …and its lowest price is at least this share of what the middle store asks. A price under it is more often a wrong listing (18 packs, an
 *  opened box, another language) than a bargain, and a page called "best" must not send anyone to it: the box is left out until the price
 *  is explained. Real lowest prices are 67% to 97% of the middle one (seven countries, 23 Dec 2026). */
export const SOUND = 2 / 3;
/** Where fewer than ENOUGH boxes reach that (Britain, New Zealand, Singapore), three stores do. */
export const FEW_STORES = 3;
export const ENOUGH = 8;
/** The table's length, and how many of it are told one by one. */
export const TOP = 10;
export const TOLD = 5;
const MAX_PICKS = 7;
/** A chase card worth picking a box for: US$150 at TCGplayer's market price, from a set of the last two years. */
const CHASE_CENTS = 15_000;
const CHASE_DAYS = 730;
/** "Under its typical price" as a pick: 8% or more, one of the table's ten (a collector's box at ten times the price is no pick for a
 *  buyer), and at least three quarters of today's middle store: this pick looks for low prices, so it is the likeliest to find a wrong one. */
const UNDER_PCT = 8;
const SANE = 0.75;
/** The table of prices far from typical starts here. */
const OFF_PCT = 5;

/** What the ranking reads: the guide's own data (data.ts GuideData), or a test's. */
export interface RankedInput {
  cards: readonly ProductCardData[];
  today: string;
  typical?: Readonly<Record<string, number>>;
  chase?: Readonly<Record<string, readonly ChaseCard[]>>;
  cheapestAt?: Readonly<Record<string, { store: string; cents: number }>>;
}

export interface RankedRow {
  p: ProductCardData;
  set: PokemonSet;
  cents: number;
  packs: number;
  /** Cents per pack, not rounded: two boxes that print the same per-pack price are still told apart. */
  each: number;
  preorder: boolean;
}

/** Cheapest per pack first; a tie goes to the box more stores have. */
const byPack = (a: RankedRow, b: RankedRow) => a.each - b.each || b.p.inStockStores - a.p.inStockStores || a.p.slug.localeCompare(b.p.slug);

/** The open products of one type whose set and pack count we know, cheapest per pack first. */
export function rankedRows(cards: readonly ProductCardData[], label: string, today: string): RankedRow[] {
  const out: RankedRow[] = [];
  for (const p of cards) {
    const set = p.productType === label && p.setCode ? SET_BY_CODE.get(p.setCode) : undefined;
    const packs = set ? packsForLabel(label, set.code, p.name) : null;
    if (!set || !packs || !p.lowestPriceCents) continue;
    out.push({ p, set, cents: p.lowestPriceCents, packs, each: p.lowestPriceCents / packs, preorder: set.releaseDate > today });
  }
  return out.sort(byPack);
}

export type PickKey = "best" | "next" | "newest" | "noBox" | "chase" | "older" | "under" | "center" | "preorder";
export interface RankedPick {
  key: PickKey;
  x: RankedRow;
}

export interface RankedPlan {
  kind: RankedKind;
  /** How many stores a box needs to be ranked here today. */
  need: number;
  /** The released boxes that many stores have, cheapest per pack first. */
  ranking: RankedRow[];
  /** Boxes of sets still to be released, cheapest per pack first, whatever the number of stores. */
  preorders: RankedRow[];
  /** The Elite Trainer Box guide's Pokémon Center versions. */
  center: RankedRow[];
  picks: RankedPick[];
}

const daysBefore = (iso: string, days: number): string => new Date(Date.parse(`${iso}T00:00:00Z`) - days * 86_400_000).toISOString().slice(0, 10);

/** Today's ranking of one kind of box in one country, and the picks made from it. */
export function rankedPlan(kind: RankedKind, d: RankedInput): RankedPlan {
  const sound = (type: string) => rankedRows(d.cards, type, d.today).filter((x) => x.p.medianOpenCents == null || x.cents >= x.p.medianOpenCents * SOUND);
  const rows = sound(LABEL[kind]);
  const released = rows.filter((x) => !x.preorder);
  const inStores = (n: number) => released.filter((x) => x.p.inStockStores >= n);
  const need = inStores(MIN_STORES).length >= ENOUGH ? MIN_STORES : FEW_STORES;
  const ranking = inStores(need);
  const preorders = rows.filter((x) => x.preorder && x.p.inStockStores > 0);
  const center = kind === "etb" ? sound(PC_ETB).filter((x) => !x.preorder && x.p.inStockStores >= need) : [];
  return { kind, need, ranking, preorders, center, picks: pick(kind, ranking, preorders, center, d) };
}

function pick(kind: RankedKind, ranking: readonly RankedRow[], preorders: readonly RankedRow[], center: readonly RankedRow[], d: RankedInput): RankedPick[] {
  const picks: RankedPick[] = [];
  const has = (x: RankedRow) => picks.some((k) => k.x === x);
  const add = (key: PickKey, x: RankedRow | null | undefined) => {
    if (x && !has(x)) picks.push({ key, x });
  };
  /** The row with the highest `score` of those not picked yet; a score of null is out. */
  const most = (rows: readonly RankedRow[], score: (x: RankedRow) => number | null): RankedRow | null => {
    let best: { x: RankedRow; n: number } | null = null;
    for (const x of rows) {
      const n = has(x) ? null : score(x);
      if (n != null && (!best || n > best.n)) best = { x, n };
    }
    return best?.x ?? null;
  };
  const newest = [...ranking].sort((a, b) => b.set.releaseDate.localeCompare(a.set.releaseDate))[0];
  add("best", ranking[0]);
  add("next", ranking[1]);
  add("newest", newest);
  if (kind === "etb") add("noBox", ranking.find((x) => x.set.noBoosterBox));
  const since = daysBefore(d.today, CHASE_DAYS);
  add("chase", most(ranking, (x) => {
    const v = d.chase?.[x.set.slug]?.[0]?.v ?? 0;
    return x.set.releaseDate >= since && v >= CHASE_CENTS ? v : null;
  }));
  if (kind === "box") add("older", ranking.find((x) => x.set.series !== newest?.set.series && !has(x)));
  add("under", most(ranking.slice(0, TOP), (x) => {
    const pct = pctOf(x.cents, d.typical?.[x.p.slug]);
    const middle = x.p.medianOpenCents;
    return pct != null && pct <= -UNDER_PCT && middle != null && x.cents >= middle * SANE ? -pct : null;
  }));
  add("center", center[0]);
  add("preorder", preorders[0]);
  return picks.length > MAX_PICKS ? picks.filter((k) => k.key !== "under") : picks;
}

/** The products a page names a store for: every pick and the boxes told one by one. */
export function namedSlugs(plan: RankedPlan): string[] {
  return [...new Set([...plan.picks.map((k) => k.x), ...plan.ranking.slice(0, TOLD)].map((x) => x.p.slug))];
}

/** Whose price a box's lowest one is: the cheapest store by name, or TCGplayer (US) when it asks less than every store. */
export interface Seller {
  store: { name: string; cents: number } | null;
  tcgplayer: boolean;
}

/**
 * Known only from the store rows the loader read (cheapestAt). When they do not explain the lowest price (a row that went stale between
 * two reads), nobody is named: a price without a name is true, a price at the wrong shop is not.
 */
export function sellerOf(x: RankedRow, d: RankedInput, market: string): Seller {
  const at = d.cheapestAt?.[x.p.slug];
  const store = at ? { name: at.store, cents: at.cents } : null;
  if (store && store.cents <= x.cents) return { store, tcgplayer: false };
  if (store && market === "US" && x.p.marketplaceOpen) return { store, tcgplayer: true };
  return { store: null, tcgplayer: false };
}

/** The first of the ranking as the answer under the page's heading tells them (lib/answer-lines.ts bestAnswer). */
export function bestFacts(plan: RankedPlan, d: RankedInput, market: string, n = 3): BestFact[] {
  return plan.ranking.slice(0, n).map((x) => ({ name: x.set.name, cents: x.cents, perPack: Math.round(x.each), stores: x.p.inStockStores, ...sellerOf(x, d, market) }));
}

export interface OffTypical {
  x: RankedRow;
  typical: number;
  /** Today against it, in whole percent: negative is under. */
  pct: number;
}

/** The ranked boxes whose price today is well under or over their own 30-day typical price, the furthest under first. */
export function offTypical(plan: RankedPlan, d: RankedInput, each = 4): OffTypical[] {
  const all: OffTypical[] = [];
  for (const x of plan.ranking) {
    const typical = d.typical?.[x.p.slug];
    const pct = pctOf(x.cents, typical);
    if (typical && pct != null && Math.abs(pct) >= OFF_PCT) all.push({ x, typical, pct });
  }
  all.sort((a, b) => a.pct - b.pct || byPack(a.x, b.x));
  return [...all.filter((o) => o.pct < 0).slice(0, each), ...all.filter((o) => o.pct > 0).slice(-each)];
}

/** "Mega Rayquaza ex - 138/103" and "Tyranitar V (Alternate Full Art)" as people say them. "Ho-Oh ex" keeps its hyphen. */
export const cardName = (n: string): string => n.replace(/\s+-\s+\S.*$/, "").replace(/\s*\([^)]*\)/g, "").trim();

/** A set's dearest cards, each name once, dearest first. */
export function dearest(d: RankedInput, set: Pick<PokemonSet, "slug">, n: number): { name: string; cents: number }[] {
  const out: { name: string; cents: number }[] = [];
  for (const c of d.chase?.[set.slug] ?? []) {
    const name = cardName(c.n);
    if (name && !out.some((x) => x.name === name)) out.push({ name, cents: c.v });
  }
  return out.slice(0, n);
}
