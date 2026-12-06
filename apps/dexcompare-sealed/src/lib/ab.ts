// What is left of the quick view's A/B tests of 20 November to 3 December 2026 (DECISIONS.md, 2026-11-14 and 2026-12-07). The tests
// are over and their code is gone; both controls stayed: TCGplayer's button keeps "View deal", and the small eBay + TCGplayer pair keeps
// its place. Two things the product page's rows test (lib/rows-test.ts) still reads live on here: the shared start date and the way a
// buy click is sorted into a kind of link.

/** The day the quick-view tests started (2026-11-20 00:00 UTC). The rows test started with them. */
export const AB_START = Date.parse("2026-11-20T00:00:00Z");

export type AbOutcome = "ab_tcg" | "ab_ebay" | "ab_amazon" | "ab_store" | "ab_mini_tcg" | "ab_mini_ebay";

/** The kind of link a buy click is, from what the link already knows about itself. */
export function outcomeOf(retailer: string, placement: string): AbOutcome {
  if (placement === "tcgplayer-strip-quickview") return "ab_mini_tcg";
  if (placement === "listings-quickview-mini") return "ab_mini_ebay";
  if (placement.startsWith("amazon") || /^amazon/i.test(retailer)) return "ab_amazon";
  if (/^ebay/i.test(retailer)) return "ab_ebay";
  if (/^tcgplayer/i.test(retailer)) return "ab_tcg";
  return "ab_store";
}
