// What a card of each rarity sells for, read from the daily card price file (lib/card-prices-data.ts, TCGplayer's US market price), for
// the rarity and condition guides. The middle card of a rarity, never an average: one Charizard would move an average a long way.
// Only sets released since Scarlet & Violet (31 March 2023), because the star symbols the guide explains began there.
import { cardPath, cardValue } from "@/lib/card-prices";
import { readSet, readSets } from "@/lib/card-prices-data";

export interface RarityPrice {
  rarity: string;
  /** Cards with a price. */
  n: number;
  /** The middle card's market price, US cents. */
  mid: number;
  /** The dearest card's, US cents. */
  top: number;
}
const MODERN_FROM = "2023-03-31";
const SIDE = /promo|mcdonald|trick-or-trade|energies|exclusives|battle|classic-collection|prize/;
let memo: { day: string; rows: Map<string, RarityPrice> } | null = null;

export function rarityPrices(): Map<string, RarityPrice> {
  const { sets, generatedAt } = readSets();
  if (memo?.day === generatedAt) return memo.rows;
  const by = new Map<string, number[]>();
  for (const s of sets) {
    if (!s.released || s.released < MODERN_FROM || SIDE.test(s.slug)) continue;
    for (const c of readSet(s.slug)) {
      const v = cardValue(c.p);
      if (!c.r || v == null) continue;
      const list = by.get(c.r);
      if (list) list.push(v);
      else by.set(c.r, [v]);
    }
  }
  const rows = new Map<string, RarityPrice>();
  for (const [rarity, list] of by) {
    list.sort((a, b) => a - b);
    rows.set(rarity, { rarity, n: list.length, mid: list[Math.floor((list.length - 1) / 2)], top: list[list.length - 1] });
  }
  memo = { day: generatedAt, rows };
  return rows;
}

/** One card by set and printed number, for a guide's example; null when the file has no such card or no price for it. */
export function cardAt(set: string, no: string): { name: string; no: string; rarity: string | null; cents: number; href: string } | null {
  const c = readSet(set).find((x) => x.no === no);
  const cents = c ? cardValue(c.p) : null;
  return c && cents != null ? { name: c.n, no: c.no, rarity: c.r ?? null, cents, href: cardPath(set, c.s) } : null;
}
/** US dollars, said as such: these are TCGplayer's US prices whatever region the page is for, and are never converted. */
export const us = (cents: number) => `US$${(cents / 100).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
