// "In stock at MSRP" (owner, 2026-12-19: growth ventures pick "Pokémon push"; DECISIONS.md "In stock at MSRP"): the US Pokémon sealed
// products a shopper can order TODAY for at most NEAR_RETAIL_MAX_OVER above TPCi's US MSRP (lib/rrp.ts), and the popular ones that
// are not there yet, each with a one-field email alert that fires when a store has it at or under that ceiling (a price alert on
// RiftCompare's shared service sent with restock: true, lib/follow.ts). The page is /us/in-stock-at-msrp.
//
// Every fact is about today's listings (ProductStat, recomputed by each import), the same fields the deals pages read; the page is
// CDN-held and purged by every import (next.config.js CDN_PAGES, the `prices` tag), so the list is fresh after each import.
// MSRP only where rrp.ts publishes one (Scarlet & Violet and Mega Evolution sets, US); never a guessed list price. Pure.
import type { ProductCardData } from "./data";
import { cardOpen } from "./compact";
import { DEAL_MIN_RATIO } from "./deals";
import { usMsrpForCard } from "./rrp";
import { SET_BY_CODE } from "./sets";
import { floorCents, TYPE_BY_KEY, TYPE_BY_LABEL, type TypeKey } from "./sealed-title";

export const NEAR_RETAIL_PATH = "/us/in-stock-at-msrp";
/** The buy buttons' placement (lib/affiliate.ts PLACEMENTS): the empire report groups the page's buy clicks under it. */
export const NEAR_RETAIL_PLACEMENT = "near-retail" as const;
/** "Near retail": at most 10% over MSRP ($49.99 ETB: $54.98 or less). Below MSRP counts too, down to DEAL_MIN_RATIO (a misread listing). */
export const NEAR_RETAIL_MAX_OVER = 0.1;
export const NEAR_RETAIL_PCT = Math.round(NEAR_RETAIL_MAX_OVER * 100);

export interface NearRetailGroup {
  id: "boxes" | "bundles" | "packs";
  title: string;
  keys: TypeKey[];
}

/** The page's sections, chase products first. Only types rrp.ts can price. */
export const NEAR_RETAIL_GROUPS: NearRetailGroup[] = [
  { id: "boxes", title: "Booster boxes and Elite Trainer Boxes", keys: ["booster-box", "pc-etb", "etb"] },
  { id: "bundles", title: "Booster bundles and Build & Battle boxes", keys: ["booster-bundle", "build-battle"] },
  { id: "packs", title: "Booster packs", keys: ["booster-pack", "sleeved-booster"] },
];

const labelsOf = (keys: readonly TypeKey[]) => keys.map((k) => TYPE_BY_KEY.get(k)?.label).filter((l): l is string => !!l);
/** Every product type label the page reads (the loader's filter). */
export const NEAR_RETAIL_TYPES: string[] = NEAR_RETAIL_GROUPS.flatMap((g) => labelsOf(g.keys));
/** The types the alert list offers (packs are always somewhere near MSRP: no one needs an alert for one). */
export const WATCH_TYPES: string[] = labelsOf(["booster-box", "pc-etb", "etb", "booster-bundle"]);

/** TPCi's US MSRP for this card's product, or null (no published MSRP: never shown, never guessed). */
export const msrpOf = (p: Pick<ProductCardData, "productType" | "setCode">): number | null => usMsrpForCard("US", p.productType, p.setCode);

/** The highest price that still counts as near retail, in cents: MSRP + 10%, rounded down to the cent. */
export function nearRetailCeiling(msrpCents: number): number {
  return Math.floor(msrpCents * (1 + NEAR_RETAIL_MAX_OVER));
}

/** Today's price against MSRP, in whole percent: -4 is 4% under, 7 is 7% over. */
export function vsMsrp(cents: number, msrpCents: number): number {
  return Math.round(((cents - msrpCents) / msrpCents) * 100);
}

/** At least this many independent stores in stock, or TCGplayer: one shop's lone listing under MSRP is too often a misread title. */
export const NEAR_RETAIL_MIN_STORES = 2;

/**
 * Buyable today at no more than 10% over MSRP: two or more stores have it in stock, or TCGplayer does; not a misread listing (under
 * half MSRP or its type's floor); and never a booster box of a set that had none (sets.ts noBoosterBox: a store-made lot).
 */
export function isNearRetail(p: ProductCardData): boolean {
  const m = msrpOf(p);
  const lo = p.lowestPriceCents;
  if (m == null || lo == null || !cardOpen(p)) return false;
  if (p.inStockStores < NEAR_RETAIL_MIN_STORES && !p.marketplaceOpen) return false;
  if (p.productType === TYPE_BY_KEY.get("booster-box")?.label && p.setCode && SET_BY_CODE.get(p.setCode)?.noBoosterBox) return false;
  const t = TYPE_BY_LABEL.get(p.productType);
  if (t && lo < floorCents(t.key, "US", p.name)) return false;
  return lo >= m * DEAL_MIN_RATIO && lo <= nearRetailCeiling(m);
}

/** The near-retail products, each once, by group: furthest under (or least over) MSRP first, then the cheaper. */
export function pickNearRetail(cards: readonly ProductCardData[]): { group: NearRetailGroup; items: ProductCardData[] }[] {
  const seen = new Set<string>();
  const ratio = (p: ProductCardData) => p.lowestPriceCents! / msrpOf(p)!;
  const open = cards.filter((p) => isNearRetail(p) && !seen.has(p.slug) && !!seen.add(p.slug));
  return NEAR_RETAIL_GROUPS.map((group) => {
    const labels = labelsOf(group.keys);
    const items = open.filter((p) => labels.includes(p.productType)).sort((a, b) => ratio(a) - ratio(b) || a.lowestPriceCents! - b.lowestPriceCents! || a.slug.localeCompare(b.slug));
    return { group, items };
  });
}

/**
 * The alert list: boxes, ETBs and bundles with a published MSRP that two or more stores list, that are NOT near retail today (sold
 * out everywhere, or only dearer than the ceiling), in the order `rank` gives (lib/home-demand.ts rankCards: most likely to earn first).
 * Each needs its product id: the alert is keyed by it.
 */
export function pickWatch(cards: readonly ProductCardData[], rank: (c: ProductCardData[]) => ProductCardData[], take = 12): ProductCardData[] {
  const seen = new Set<string>();
  const list = cards.filter((p) => !!p.id && WATCH_TYPES.includes(p.productType) && msrpOf(p) != null && p.listedStores >= 2 && !isNearRetail(p) && !seen.has(p.slug) && !!seen.add(p.slug));
  return rank(list).slice(0, Math.max(0, take));
}

/** "4% under MSRP" / "at MSRP" / "7% over MSRP". */
export function msrpGapText(cents: number, msrpCents: number): string {
  const g = vsMsrp(cents, msrpCents);
  return g === 0 ? "at MSRP" : g < 0 ? `${-g}% under MSRP` : `${g}% over MSRP`;
}
