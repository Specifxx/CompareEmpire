// The Pokémon merch, games and LEGO hub (owner, 2026-12-17; src/content/merch.ts is the catalogue). Pure: no fs, safe in the
// browser and in scripts. What a listing title must say to count as an item, which regions Google may see, the hub's URLs and
// its order. The data the pages read (eBay rows, Amazon prices) is lib/merch-data.ts and lib/merch-amazon.ts.
import { MERCH_CATEGORIES, MERCH_ITEMS, type MerchCat, type MerchItem } from "../content/merch";
import type { Region } from "./regions";

/** Where Google may see the hub and its category pages: the regions with their own Amazon store (prices on the item pages). */
export const MERCH_INDEX_REGIONS: ReadonlySet<Region> = new Set<Region>(["us", "uk", "ca", "au", "eu"]);
export const merchIndexable = (region: Region) => MERCH_INDEX_REGIONS.has(region);

/** The one region whose eBay prices the daily merch pass buys (scripts/merch-ebay.ts); the others get a tagged search. */
export const MERCH_EBAY_REGION: Region = "us";
/** Browse calls a day for the merch pass, out of Dex's existing daily cap (never on top of it). */
export const MERCH_EBAY_CALLS = 110;
/** An eBay row older than this is not shown (the pass runs once a day; a day's slip is allowed). */
export const MERCH_EBAY_MAX_AGE_H = 48;
/** At most this many eBay rows an item. */
export const MERCH_EBAY_ROWS = 3;
/** Amazon calls for merch, a region a day (ASIN search) and a build (getItems), out of the existing allowances. */
export const MERCH_AMAZON_SEARCHES = 40;
export const MERCH_AMAZON_BUILD_CALLS = 10;

export const merchPath = (region: Region, cat?: MerchCat, slug?: string) => `/${region}/merch${cat ? `/${cat}` : ""}${cat && slug ? `/${slug}` : ""}`;

/** Lowercase, accents and punctuation folded to spaces, padded so " word " finds whole words only. */
export function foldTitle(s: string): string {
  return ` ${s
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[’']/g, "")
    .replace(/[^a-z0-9+]+/g, " ")
    .trim()} `;
}
/** Whole words, and the plural of the last one ("sleeve" finds "Sleeves", "toploader" finds "Toploaders"). */
const has = (t: string, phrase: string) => {
  const f = foldTitle(phrase);
  return t.includes(f) || t.includes(`${f.trimEnd()}s `) || t.includes(`${f.trimEnd()}es `);
};

/** Words that tie a title to Pokémon (a LEGO or Squishmallows title may say "Pikachu" without "Pokemon"; the set number or must words carry it). */
const POKEMON_CONTEXT = ["pokemon", "poke ball", "pokeball", "pikachu", "lego", "squishmallow", "squishmallows", "funko", "ultra pro", "vault x", "dragon shield", "ultimate guard", "bcw", "mega"];
/** Never the item, whatever it is: second-hand, fakes, empty boxes, codes, parts. */
const ALWAYS_NOT = ["used", "pre owned", "preowned", "refurbished", "custom", "replica", "bootleg", "knock off", "knockoff", "compatible with lego", "moc", "box only", "empty box", "manual only", "instructions only", "read description", "for parts", "damaged", "lot of", "bulk lot", "3d printed", "sticker sheet", "proxy"];

/**
 * Whether a store or marketplace title is this item and no other: every `must` group ("a|b" = either) is in it, none of its `not`
 * words nor the always-refused ones are, and it names a Pokémon context. Only refuses: a wrong merge is worse than a missing price.
 */
export function merchTitleMatches(item: Pick<MerchItem, "must" | "not">, title: string): boolean {
  const t = foldTitle(title);
  if (t.trim().length < 3) return false;
  if (!item.must.every((g) => g.split("|").some((alt) => has(t, alt)))) return false;
  if ((item.not ?? []).some((w) => has(t, w))) return false;
  if (ALWAYS_NOT.some((w) => has(t, w))) return false;
  return POKEMON_CONTEXT.some((w) => has(t, w));
}

export interface MerchEbayRow {
  id: string;
  title: string;
  img: string;
  /** cents, in the region's own currency, as eBay returned it */
  cents: number;
  currency: string;
  /** postage in cents; 0 = free */
  ship: number;
  url: string;
}
export interface MerchEbayFile {
  at: string;
  /** item slug -> market ("US") -> its rows, cheapest first, and when they were searched */
  items: Record<string, Record<string, { at: string; rows: MerchEbayRow[] }>>;
}

/** A listing (already through baseItem: Buy It Now, local seller, postage stated, no conversion) as a merch row, or null. */
export function merchEbayRow(item: MerchItem, l: { id: string; title: string; imageUrl: string; price: { value: string; currency: string }; ship?: { free?: boolean; value?: string }; condition?: string; url: string }): MerchEbayRow | null {
  if (!merchTitleMatches(item, l.title)) return null;
  if (l.condition && !/^(?:new|brand new)$/i.test(l.condition.trim())) return null;
  const cents = Math.round(Number(l.price.value) * 100);
  if (!Number.isFinite(cents) || cents <= 0 || cents < item.floorUsd * 100) return null;
  const ship = l.ship?.free ? 0 : Math.round(Number(l.ship?.value ?? NaN) * 100);
  if (!Number.isFinite(ship) || ship < 0) return null;
  return { id: l.id, title: l.title, img: l.imageUrl, cents, currency: l.price.currency, ship, url: l.url };
}

/** The rows to keep: cheapest first by price + postage, at most MERCH_EBAY_ROWS, none under half the median (a part, a case, a fake). */
export function pickMerchRows(rows: MerchEbayRow[]): MerchEbayRow[] {
  if (!rows.length) return [];
  const sorted = [...rows].sort((a, b) => a.cents - b.cents);
  const mid = sorted[Math.floor(sorted.length / 2)].cents;
  const seen = new Set<string>();
  return sorted
    .filter((r) => (sorted.length < 3 || r.cents >= mid * 0.5) && !seen.has(r.id) && seen.add(r.id))
    .sort((a, b) => a.cents + a.ship - (b.cents + b.ship))
    .slice(0, MERCH_EBAY_ROWS);
}

/** The demand.json product key of an item's clicks (OutboundLink / AmazonLink `item.product`). */
export const merchProductKey = (slug: string) => `merch-${slug}`;

/** The hub's order: hype, then 28-day buy clicks (each click is worth 4 points of hype, so what people buy rises). */
export function orderMerch(items: readonly MerchItem[], clicks: (slug: string) => number = () => 0): MerchItem[] {
  return [...items].sort((a, b) => b.hot + 4 * clicks(b.slug) - (a.hot + 4 * clicks(a.slug)) || a.name.localeCompare(b.name));
}

export const merchByCat = (cat: MerchCat) => MERCH_ITEMS.filter((i) => i.cat === cat);
export const merchCategories = () => MERCH_CATEGORIES;

/** The eBay search query for an item: its own words; "Pokemon" once (not for LEGO set numbers, which are unique already). */
export function merchEbayQuery(item: MerchItem): string {
  return /\bpokemon\b/i.test(item.q) || item.cat === "card-accessories" ? item.q : `Pokemon ${item.q}`;
}
