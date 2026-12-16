// "Buying several? The case" (2026-12-17, eBay/TCGplayer earnings review): a booster box, Elite Trainer Box or booster bundle page
// links to the SAME set's case page when that case is buyable in the region. A case costs 6-10x a box, so one order through its
// paid rows (eBay, TCGplayer) earns what 6-10 box orders do; our case pages already exist but no box page pointed to them.
// Pure: it picks from the same-set read the page already makes (relatedWithFormats), no new read.

/** The unit product type → its case type (the labels in products.json). */
export const CASE_OF: Readonly<Record<string, string>> = {
  "Booster Box": "Booster Box Case",
  "Elite Trainer Box": "Elite Trainer Box Case",
  "Booster Bundle": "Booster Bundle Case",
};

export interface CaseCandidate {
  slug: string;
  name: string;
  productType: string;
  setCode: string | null;
  lowestPriceCents: number | null;
  inStockStores: number;
  marketplaceOpen: boolean;
}

/** The same set's case for this product, when the product is a unit type and the case is buyable here (a store or TCGplayer has it). */
export function caseFor<T extends CaseCandidate>(self: Pick<CaseCandidate, "slug" | "productType" | "setCode">, related: readonly T[]): T | null {
  const caseType = CASE_OF[self.productType];
  if (!caseType || !self.setCode) return null;
  const hits = related.filter(
    (c) =>
      c.slug !== self.slug &&
      c.productType === caseType &&
      c.setCode === self.setCode &&
      c.lowestPriceCents != null &&
      c.lowestPriceCents > 0 &&
      (c.inStockStores > 0 || c.marketplaceOpen),
  );
  if (!hits.length) return null;
  return hits.reduce((a, b) => (b.lowestPriceCents! < a.lowestPriceCents! ? b : a));
}
