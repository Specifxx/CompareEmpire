// Official US MSRP (The Pokémon Company International's list prices), so US
// pages can say "below MSRP" — a fact about today's listing, not history.
//
// US only: TPCi publishes US MSRP (Pokémon Center list prices and its news
// posts); no other region has an official, published RRP, so the site never
// prints one there. Two tiers are on shelves at once since the late-2025
// increase: Scarlet & Violet-era sets and Mega Evolution-era sets. Earlier
// series carried different prices (a Sword & Shield pack at $3.99, its ETB at $39.99) and
// are left out rather than guessed.
import { SET_BY_CODE } from "./sets";
import { TYPE_BY_LABEL, type TypeKey } from "./sealed-title";

export { RRP_AS_OF, RRP_NOTE } from "./rrp-note";

const TIERS: Record<string, Partial<Record<TypeKey, number>>> = {
  // Pokémon Center list prices, 2023–2025: booster pack $4.49, booster display
  // box $161.64 (36 × $4.49), booster bundle $26.94, ETB $49.99, PC ETB $59.99.
  // ($3.99 a pack was the Sword & Shield price; the series change raised it.)
  "Scarlet & Violet": {
    "booster-pack": 449,
    "sleeved-booster": 449,
    "booster-box": 16164, // 36 × $4.49
    "booster-bundle": 2694, // 6 × $4.49
    etb: 4999,
    "pc-etb": 5999,
    "build-battle": 2999,
  },
  // pokemon.com Mega Evolution product pages, TCGplayer ME buyer's guide
  // ("$4.49 per booster pack"), Pokémon Center's $59.99 ME PC ETB, 30th
  // Celebration list prices, 2025–2026: the same list prices as Scarlet & Violet.
  "Mega Evolution": {
    "booster-pack": 449,
    "sleeved-booster": 449,
    "booster-box": 16164, // 36 × $4.49
    "booster-bundle": 2694, // 6 × $4.49
    etb: 4999,
    "pc-etb": 5999,
    "build-battle": 2999,
  },
};

/**
 * A set whose own announcement prints another list price than its series' tier. Flowing Fists' Build & Battle Box: $219.90 a display of
 * ten (PHD Games, 19 November 2026), so $21.99 each, not the tier's $29.99.
 */
const SET_MSRP: Record<string, Partial<Record<TypeKey, number>>> = { me7: { "build-battle": 2199 } };

/** The series' own list price, whatever one set's announcement says (the MSRP guide's table). */
export const seriesMsrpCents = (type: TypeKey, series: string): number | null => TIERS[series]?.[type] ?? null;

/** US MSRP in cents for a set product, or null when TPCi publishes none we trust. */
export function usMsrpCents(type: TypeKey, setCode: string | null): number | null {
  const set = setCode ? SET_BY_CODE.get(setCode) : undefined;
  if (!set) return null;
  if (type === "booster-box" && set.noBoosterBox) return null; // never sold, so it has no list price
  return SET_MSRP[set.code]?.[type] ?? TIERS[set.series]?.[type] ?? null;
}

/** usMsrpCents() by the product type LABEL a Product row carries; null outside the US. */
export function usMsrpForCard(market: string, typeLabel: string, setCode: string | null): number | null {
  if (market !== "US") return null;
  const t = TYPE_BY_LABEL.get(typeLabel);
  return t ? usMsrpCents(t.key, setCode) : null;
}


