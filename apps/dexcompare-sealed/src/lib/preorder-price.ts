// How a set's booster box has moved while it is on pre-order: the sentence near the top of /us/preorders/<set> and the chart's data
// (owner, 2026-12-26, from the daily ideas). Both lines are our own daily records: TCGplayer's market price (data/public/tcg-history.json)
// and the cheapest US store (data/public/price-history.json). US only: TCGplayer's price is in US$ and is never converted here.
// The sentence gives two dated readings and the gap between them. It never says where a price goes next. tests/preorder-price.test.ts.
import { formatRelease } from "./release";
import { money } from "./format";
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
