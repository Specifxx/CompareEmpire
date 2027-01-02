// The store registry: every store DexCompare reads, with the collections that
// hold its Pokémon sealed stock. Lives in src/data/stores.json so the probe
// (scripts/probe-stores.ts) can regenerate it and a human can edit it.
//
// A store is only listed after the probe has read it live and found Pokémon
// sealed product priced in the market's own currency. See README.md, "Adding a
// store".
import raw from "@/data/stores.json";
import { regionFromCountry, regionOfMarket, type Market } from "./regions";
import { mirrorStores } from "./ships-abroad";
import { isBlockedStore } from "./blocked-stores";

export interface StoreConfig {
  key: string; // stable URL key: /<region>/stores/<key>
  name: string;
  base: string; // https origin, no trailing slash
  market: Market;
  platform: "shopify" | "woocommerce" | "bigcommerce" | "shopware" | "googlefeed" | "tcgplayer";
  // "googlefeed" only: the https URL of the Google Shopping XML feed the shop sent us (lib/google-shopping-feed.ts). Its
  // collections are ["*"]: the whole feed, read strictly (a title must say "Pokémon"). Added by hand, never by the probe.
  feed?: string;
  // The shop's home country (ISO), from its /meta.json: what the pages show. feedCountry() below turns it into Shopify's
  // ?country=, so a Markets-enabled store prices in its market's currency (see shopifyMeta in feeds.ts).
  country: string;
  // Shopify collection handles / WooCommerce category slugs / BigCommerce and
  // Shopware category paths ("/trading-card-games/pokemon.html") to read, best first.
  // "*" (WHOLE_CATALOGUE in feeds.ts) reads the store's whole /products.json.
  // Non-Pokémon collections (e.g. "pre-orders") are read strictly: a title
  // there must say "Pokémon" outright.
  collections: string[];
  // Handles from `collections` that hold Pokémon only although the handle doesn't say so ("etbs", "tins" at a store whose
  // own collection title is "Pokémon Booster Boxes", or that sells nothing else there). Read like a "pokemon" collection:
  // a title need not say "Pokémon", every other rule still applies (another game named outright is still refused). Set
  // only after a probe of the collection's own titles found no other game in it (DECISIONS.md, 2026-11-21).
  pokemonCollections?: string[];
  /** A US store shown in Korea because it posts there (lib/ships-abroad.ts): the registry key of the store it is. Never read by the importer. */
  mirrorOf?: string;
}

// The independent stores: what every "N stores" claim, the store directory and
// the sitemap count. Marketplaces are not stores and are never in this list.
// A banned store (lib/blocked-stores.ts) is dropped even if it reappears in stores.json.
export const STORES: StoreConfig[] = (raw as StoreConfig[]).filter((s) => !isBlockedStore(s.key, s.name, s.base)).sort((a, b) => a.name.localeCompare(b.name));

/**
 * The country a Shopify store's feed is asked for (?country=): its home, unless that home is outside its market's currency. A
 * Markets-enabled store answers in the money of the country it is asked for, and its /meta.json still says EUR: asked for Poland,
 * Card Horizon's €79.99 bundle came back as 299 (złoty), and Card Collective's prices in Danish crowns (2026-12-22). Both post
 * to Germany, which pays in euros.
 */
export function feedCountry(store: Pick<StoreConfig, "market" | "country">): string {
  return store.market === "EU" && regionFromCountry(store.country) !== "eu" ? "DE" : store.country;
}

// TCGplayer: a US marketplace read through its public search API
// (src/lib/tcgplayer.ts). Its offers live in the US market alongside the
// stores' and rank on the same terms (price, then stock); its links are
// affiliate-tagged at render time (src/lib/affiliate.ts).
export const TCGPLAYER: StoreConfig = {
  key: "tcgplayer",
  name: "TCGplayer",
  base: "https://www.tcgplayer.com",
  market: "US",
  platform: "tcgplayer",
  country: "US",
  collections: [],
};

/** Everything the importer reads: the stores, then the marketplaces. */
export const SOURCES: StoreConfig[] = [...STORES, TCGPLAYER];
/** The US stores that post to Korea, as Korea's stores (lib/ships-abroad.ts). Not in STORES or SOURCES: they are not read, and not counted, twice. */
export const MIRRORS: StoreConfig[] = mirrorStores(STORES);
export const STORE_BY_KEY = new Map([...SOURCES, ...MIRRORS].map((s) => [s.key, s]));

export function isMarketplace(s: Pick<StoreConfig, "platform">): boolean {
  return s.platform === "tcgplayer";
}

export function storesInMarket(market: string): StoreConfig[] {
  return [...STORES, ...MIRRORS].filter((s) => s.market === market);
}

/** The currency a store charges in: its market's. The probe verified it; the importer re-checks it. */
export function storeCurrency(s: StoreConfig): string {
  return regionOfMarket(s.market)!.currency;
}

export function storeHost(s: StoreConfig): string {
  return s.base.replace(/^https?:\/\/(www\.)?/, "");
}
