// Which product pages Google is asked to index, and which the sitemap lists (2026-10-25, Search Console: 5,332 URLs "Crawled -
// currently not indexed", 194 indexed, from a sitemap of ~9,100 URLs of which 7,907 were product pages). Pure: tests/index-tiers.test.ts.
//
// THREE TIERS, from the import's ProductStat row for the product in one market:
//   • strong: something to compare here. In stock at two or more stores; or in stock at one that three or more list; or a headline
//     product (a booster box, an ETB, a bundle, a UPC) that three or more stores list, in stock or not: people search for those
//     even when they are sold out. In the sitemap, indexable.
//   • thin: fewer than two listings to compare (one store, or only the marketplace, or one store and nothing else). Noindex and out
//     of the sitemap: the page is one row of a store's shelf inside the site's template, which is what Google declined to index.
//     It stays reachable (links, the region chips) for a visitor who wants it.
//   • middle: everything else (sold out at the two or more stores that list it; in stock at one of two). Indexable but out of the
//     sitemap for now: Google finds them through the set, type and store pages. Promote them by loosening `productTier` once the
//     strong pages are indexed; the sitemap and the page's robots tag both follow this one function, so they cannot disagree.
//
// A listing is a store that lists the product (listedStores, which never counts TCGplayer) or an open marketplace offer
// (marketplaceOpen: TCGplayer in the US). Nothing here is a guess: every number is a count the import wrote.

export type IndexTier = "strong" | "middle" | "thin";

/** The product types searched for by name even when sold out (lib/stock.ts MOVE_TYPES, the headline formats). */
export const HEADLINE_TYPES: readonly string[] = ["Booster Box", "Elite Trainer Box", "Pokémon Center Elite Trainer Box", "Booster Bundle", "Ultra-Premium Collection"];

export interface TierStat {
  inStockStores: number;
  listedStores: number;
  marketplaceOpen: boolean;
}

/** Listings a visitor can compare: the stores that list it, plus an open marketplace offer. */
export const listings = (s: TierStat): number => s.listedStores + (s.marketplaceOpen ? 1 : 0);

// 2026-11-07 (the owner's Search Console and Bing audit: thousands of region pages "Crawled" or "Discovered – currently not
// indexed"): a region page needs three listings to be indexed (one or two stores is a shelf, not a comparison, and the same
// product exists in seven regions), and the sitemap lists only the core of the strong tier: three or more stores with it in
// stock, or a headline product five or more stores list. Every page stays live and linked; hreflang already advertises only
// the regions where the page is indexable (regionAlternates). DECISIONS.md, 2026-11-07.

/** A region page with fewer listings than this is thin: noindex, out of the sitemap and out of hreflang. */
export const MIN_INDEX_LISTINGS = 3;
/** In stock at this many stores: strong (in the sitemap). */
export const STRONG_IN_STOCK = 3;
/** A headline product this many stores list, in stock or not: strong. */
export const STRONG_HEADLINE_LISTED = 5;

export function productTier(s: TierStat, productType: string): IndexTier {
  if (listings(s) < MIN_INDEX_LISTINGS) return "thin";
  if (s.inStockStores >= STRONG_IN_STOCK) return "strong";
  if (HEADLINE_TYPES.includes(productType) && s.listedStores >= STRONG_HEADLINE_LISTED) return "strong";
  return "middle";
}

/**
 * The regions whose product, guide and tool pages Google is asked to index (owner, 2026-11-08, after the Search Console audit:
 * a new site with no outside links offering seven near-identical regional copies of every product and guide gets cautious
 * treatment). NZ, SG and EU keep every page for visitors, but their product, guide and tool pages are `noindex`, out of the
 * sitemap and out of every hreflang set. Their home, sealed, set and type hubs stay indexable. Add a region back once the core
 * is indexed (recheck ~2026-11-25). Google only for a product page with enough to compare (2026-12-22): lib/seo.ts `noindex: "google"`.
 */
export const INDEXED_DETAIL_REGIONS: readonly string[] = ["us", "au", "uk", "ca"];
export const detailIndexed = (region: string): boolean => INDEXED_DETAIL_REGIONS.includes(region);

/** Noindex: no stats row in this market, or a thin one. */
export const productNoindex = (s: TierStat | null | undefined, productType: string): boolean => !s || productTier(s, productType) === "thin";

/**
 * The sitemap's product cap per region (2026-11-07). Search Console had 79 of 81 sampled sitemap URLs as "unknown to Google":
 * after the 5xx months and the October host moves, Google crawls this site a few pages a day, and a 6,400-URL sitemap spread
 * that across store pages and long-tail products. The sitemap now names each region's most-stocked strong products only
 * (`sitemapProductSlugs`); every other strong or middle page stays indexable and linked, just not listed. Widen these once
 * Search Console shows most listed product pages "Indexed" (recheck ~2026-11-25).
 */
export const SITEMAP_PRODUCTS: Record<string, number> = { US: 300, CA: 200, AU: 200, UK: 150, EU: 0, NZ: 0, SG: 0, KR: 0 };

/** The region's strong products, most in-stock stores first (then most listed), capped at SITEMAP_PRODUCTS. */
export function sitemapProductSlugs(market: string, rows: { slug: string; productType: string; s: TierStat }[]): string[] {
  return rows
    .filter((r) => productInSitemap(r.s, r.productType))
    .sort((a, b) => b.s.inStockStores - a.s.inStockStores || b.s.listedStores - a.s.listedStores || a.slug.localeCompare(b.slug))
    .slice(0, SITEMAP_PRODUCTS[market] ?? 0)
    .map((r) => r.slug);
}

/** In the sitemap: strong only (and within the region's cap, sitemapProductSlugs). */
export const productInSitemap = (s: TierStat, productType: string): boolean => productTier(s, productType) === "strong";

/**
 * Set and type pages: in the sitemap from MIN_HUB_PRODUCTS comparable products in the market (a set with one or two products here is a
 * thin page that mostly repeats those products' own). Fewer, but some: indexable, out of the sitemap. None at all: no page (its URL
 * goes to the region's list of sets or products; it used to be an empty 200 that Search Console called a soft 404).
 */
export const MIN_HUB_PRODUCTS = 3;

/**
 * Set pages (/<region>/sets/<slug>): indexed only where MIN_HUB_PRODUCTS or more comparable products are listed in the market
 * (page scorecard, 2026-12-03: /ca/sets/astral-radiance and /ca/sets/scarlet-violet drew 156 and 112 impressions at position 41-68
 * with no click). The sitemap already left a thinner set out; the page now follows it: fewer is one or two shelf rows that the
 * products' own pages repeat, so it stays live and linked but noindex, its own canonical, with no hreflang, and the indexed copies
 * advertise only each other.
 */
export const setHubIndexed = (comparableProducts: number): boolean => comparableProducts >= MIN_HUB_PRODUCTS;

/**
 * Type hubs (/<region>/type/<slug>): indexed only where this many of the type's products are open (in stock at a store, or on
 * TCGplayer in the US) in the market (page scorecard, 2026-11-25). Fewer is a short shelf that repeats its products' own pages and
 * the region's sealed list: the 23 Nov scorecard put /nz, /eu and /us booster-box-cases and /au booster-bundle copies at
 * positions 33-71 with no click. Below it the page stays live and linked, but noindex, out of the sitemap and out of hreflang.
 * Every US type has 10 or more today, so the rule only drops thin regional copies (cases, Build & Battle Stadiums, SG/NZ shelves).
 */
export const MIN_TYPE_INDEX_OPEN = 10;
export const typeHubIndexed = (open: number): boolean => open >= MIN_TYPE_INDEX_OPEN;

/**
 * Store directories (/<region>/stores): indexed only where this many stores are listed (page scorecard, 2026-11-30): /nz/stores
 * (26 stores) drew 202 impressions at position 73.6 with no click, and SG (24) is the same shelf. A directory of fewer than
 * fifty stores is a short list that every product page already shows, so below it the page stays live and linked, but noindex,
 * its own canonical, out of the sitemap and out of hreflang. Every other region has 80 or more.
 */
export const MIN_STORES_HUB_INDEX = 50;

/**
 * A region is indexable once two or more stores are read in its market (owner, 2026-12-03, the UAE test): below that its pages are
 * noindex,follow, out of the sitemap and out of hreflang, so a region with one shelf never counts as thin content against the site.
 */
export const MIN_STORES_REGION_INDEX = 2;
export const regionIndexed = (stores: number): boolean => stores >= MIN_STORES_REGION_INDEX;
export const storesHubIndexed = (stores: number): boolean => stores >= MIN_STORES_HUB_INDEX;
