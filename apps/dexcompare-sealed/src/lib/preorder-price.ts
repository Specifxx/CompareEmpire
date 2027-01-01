// How a set's booster box has moved while it is on pre-order: the sentence near the top of /us/preorders/<set> and the chart's data
// (owner, 2026-12-26, from the daily ideas). Both lines are our own daily records: TCGplayer's market price (data/public/tcg-history.json)
// and the cheapest US store (data/public/price-history.json). US only: TCGplayer's price is in US$ and is never converted here.
// The sentence gives two dated readings and the gap between them. It never says where a price goes next. tests/preorder-price.test.ts.
import { formatRelease } from "./release";
import { money } from "./format";
import { packsFor } from "./packs";
import { isoOfDay, MIN_DAYS, type DayValue } from "./price-history-days";

export interface PreorderMove {
  from: { iso: string; cents: number };
  to: { iso: string; cents: number };
  /** Whole percent, negative when the newest reading is lower. */
  pct: number;
}

/** The first and the newest TCGplayer reading, or null with fewer than MIN_DAYS of prices. */
export function preorderMove(tcg: readonly DayValue[]): PreorderMove | null {
  const priced = tcg.filter((v): v is DayValue & { cents: number } => v.cents != null && v.cents > 0);
  if (priced.length < MIN_DAYS) return null;
  const a = priced[0];
  const b = priced[priced.length - 1];
  return { from: { iso: isoOfDay(a.day), cents: a.cents }, to: { iso: isoOfDay(b.day), cents: b.cents }, pct: Math.round(((b.cents - a.cents) / a.cents) * 100) };
}

/** "The Flowing Fists Booster Box is 38% cheaper on TCGplayer than on 20 November 2026: $266.83 then, $165.04 on 25 December 2026." */
export function preorderMoveLine(product: string, m: PreorderMove): string {
  const prices = `${money(m.from.cents, "US")} then, ${money(m.to.cents, "US")} on ${formatRelease(m.to.iso)}`;
  const since = formatRelease(m.from.iso);
  if (Math.abs(m.pct) < 3) return `The ${product} costs about the same on TCGplayer as on ${since}: ${prices}.`;
  return `The ${product} is ${Math.abs(m.pct)}% ${m.pct < 0 ? "cheaper" : "dearer"} on TCGplayer than on ${since}: ${prices}.`;
}

export interface CasePerBox {
  caseCents: number;
  boxes: number;
  perBoxCents: number;
  /** One box at a store today, null with none open. */
  boxCents: number | null;
}

/** What a booster box case comes to a box, from the cheapest open pre-order of each (owner, 2027-01-01). Boxes per case: lib/packs.ts. */
export function casePerBox(byType: { "booster-box"?: number; "booster-box-case"?: number }, setCode: string): CasePerBox | null {
  const caseCents = byType["booster-box-case"];
  const inCase = packsFor("booster-box-case", setCode);
  const inBox = packsFor("booster-box", setCode);
  if (!caseCents || !inCase || !inBox) return null;
  const boxes = inCase / inBox;
  return { caseCents, boxes, perBoxCents: Math.round(caseCents / boxes), boxCents: byType["booster-box"] ?? null };
}

/** ": 6 boxes from $949.95, which is $158.33 a box. One box on its own is from $159.99. Both before shipping." Says no saving: it gives both prices. */
export function casePerBoxLine(c: CasePerBox, market: string): string {
  const kase = `${c.boxes} boxes from ${money(c.caseCents, market)}, which is ${money(c.perBoxCents, market)} a box`;
  return c.boxCents != null ? `${kase}. One box on its own is from ${money(c.boxCents, market)}. Both before shipping.` : `${kase}, before shipping.`;
}
