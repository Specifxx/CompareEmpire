// The set page's price spread: for the set's products that 2+ independent stores have in stock, how far the cheapest listing sits
// under the median store (both already on the card, so no query). Pure, display only: never a rank, alert or JSON-LD value.
import type { ProductCardData } from "./data";

export interface SpreadRow {
  p: ProductCardData;
  lowest: number;
  median: number;
  saveCents: number;
  savePct: number;
}

export function setSpreadRows(products: ProductCardData[], max = 5): SpreadRow[] {
  const rows: SpreadRow[] = [];
  for (const p of products) {
    const { lowestPriceCents: lowest, medianOpenCents: median } = p;
    if (p.inStockStores < 2 || lowest == null || median == null || median <= lowest) continue;
    const saveCents = median - lowest;
    rows.push({ p, lowest, median, saveCents, savePct: Math.round((saveCents / median) * 100) });
  }
  return rows.sort((a, b) => b.saveCents - a.saveCents || a.p.slug.localeCompare(b.p.slug)).slice(0, max);
}
