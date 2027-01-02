// The "Compare Pokémon Card Prices" landing page (src/app/[region]/compare-pokemon-card-prices): the data behind it, from the
// loaders the home and deals pages already use, so it reads nothing new. Every list is today's open products in this market,
// ranked by the same demand (lib/home-demand.ts: page views and buy clicks, last 28 and 7 days) the home shelf uses. There is
// no search log on this site by design (components/SearchBox.tsx: the words typed are never sent anywhere), so the
// "popular" list is most-viewed-and-clicked, never claimed to be most-searched.
import { dealsInMarket } from "./deals";
import { allRegionOverviews, homeRails, regionOverview, type ProductCardData, type RegionOverview } from "./data";
import { setCountsGrouped, type SetCount } from "./hub-data";
import { rankCards } from "./home-demand";
import { cardOpen } from "./compact";
import { OWN_PRICE_REGIONS, type Market, type RegionInfo } from "./regions";
import { SETS, type PokemonSet } from "./sets";
import { storesInMarket } from "./stores";

export interface ComparePageSet {
  set: PokemonSet;
  products: number;
  inStock: number;
}

export interface ComparePageMarket {
  region: RegionInfo;
  products: number;
  inStock: number;
  stores: number;
}

export interface ComparePageData {
  overview: RegionOverview;
  storeCount: number;
  /** Today's open products, most-viewed-and-clicked first (demand-ranked). */
  popular: ProductCardData[];
  /** Today's deals (isDeal: 10%+ under the median of 3+ stores), biggest saving first. */
  deals: ProductCardData[];
  /** The dearest open products in the market today. */
  mostValuable: ProductCardData[];
  /** Sets with products listed here, most in stock first. */
  sets: ComparePageSet[];
  /** Every region, for the by-market section. */
  markets: ComparePageMarket[];
}

const dedupe = (cards: readonly ProductCardData[]): ProductCardData[] => {
  const seen = new Set<string>();
  return cards.filter((p) => !seen.has(p.slug) && !!seen.add(p.slug));
};

/** The landing page's data, in one parallel read of the loaders the home page already makes. */
export async function loadComparePage(market: Market): Promise<ComparePageData> {
  const [rails, overview, deals, setCounts, overviews] = await Promise.all([
    homeRails(market),
    regionOverview(market),
    dealsInMarket(market, { take: 12 }),
    setCountsGrouped(market),
    allRegionOverviews(),
  ]);
  const pool = dedupe([...rails.boxes, ...rails.etbs, ...rails.packs, ...rails.bundles, ...rails.upcs]);
  const popular = rankCards(pool).slice(0, 12);
  const mostValuable = pool
    .filter((p) => cardOpen(p) && p.lowestPriceCents != null)
    .sort((a, b) => (b.lowestPriceCents as number) - (a.lowestPriceCents as number) || a.slug.localeCompare(b.slug))
    .slice(0, 8);
  const sets: ComparePageSet[] = SETS.map((set) => ({ set, ...(setCounts.get(set.code) ?? { products: 0, inStock: 0 }) }))
    .filter((s): s is ComparePageSet & SetCount => s.products > 0)
    .sort((a, b) => b.inStock - a.inStock || b.products - a.products || a.set.name.localeCompare(b.set.name))
    .slice(0, 12);
  const markets: ComparePageMarket[] = OWN_PRICE_REGIONS.map((region) => ({
    region,
    products: overviews[region.market]?.products ?? 0,
    inStock: overviews[region.market]?.inStock ?? 0,
    stores: storesInMarket(region.market).length,
  }));
  return { overview, storeCount: storesInMarket(market).length, popular, deals, mostValuable, sets, markets };
}

/** The page's title and description, built from the same copy as the home page (deals.ts homeCopy). */
export const comparePageTitle = (r: Pick<RegionInfo, "inName">) => `Compare Pokémon card prices in ${r.inName}`;
export const comparePageDescription = (r: Pick<RegionInfo, "adjective" | "currency">, stores: number, inStock: number, market: Market) =>
  `Compare Pokémon sealed prices across ${stores} ${r.adjective} stores${market === "US" ? " and TCGplayer" : ""}: ${inStock.toLocaleString("en")} in stock today, cheapest first, in ${r.currency}.`;
