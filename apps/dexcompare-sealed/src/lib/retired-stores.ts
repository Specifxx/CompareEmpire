// Stores DexCompare used to read and no longer does, because the store stopped answering for weeks: shut, behind a
// password, or blocking automated reads (a 401/403/429 or challenge is never worked around). Unlike a banned store
// (blocked-stores.ts) a retired one may come back: the probe can list it again once it reads live, and then its key
// simply leaves this list. Pure (no imports).
//
// Their store pages had no listings (noindex, out of the sitemap), but the URLs existed, and a URL we published never
// 404s: /<region>/stores/<key> answers a permanent redirect to its region's store directory (StoreListing.tsx).
//
// Retired 2026-11-20 (Dex site loop), probe of that day:
// - eldartcg (EU): WooCommerce Store API answered 400, last good read 4 Nov. Back 2026-11-26: the EU sweep's probe
//   read 3+ sealed Pokémon in EUR, so it is listed again and its key left this list.
// - industria61 (EU): 403 on every path, last good read 3 Nov.
// - tradingcardgamestore (EU): Cloudflare challenge, last good read 29 Oct.
// - kumacards (UK): shop behind a password page (401), last good read 27 Oct.
// - southtexastcg (US): shop behind a password page (401), last good read 29 Oct.
// - twinfusecollectibles (US): its Pokémon collection is empty, 3 products in the whole shop, last good read 5 Nov.
// - obsessiongaming (AU): 403 on every path, last good read 27 Oct.
// - millenniumcomics (AU): 429 on every path, last good read 1 Nov.
//
// Retired 2026-11-22 (Dex site loop), probe of that day:
// - collectivecubed (US): the shop took down every sealed product (its pokemon-sealed collection 404s, each product URL
//   we had listed 404s, and its only Pokémon collections left are singles: 0 of 144 products sealed). It listed 176
//   (165 in stock) until 21 Nov. Add it back if it lists sealed again.
//
// Retired 2026-11-30 (Dex site loop), probe from a GitHub runner of that day (backlog recheck of 22 Nov):
// - cardworld (EU): TLS handshake failure on every host and path (cardworld.be and www), with and without our
//   User-Agent; last good read 18 Nov.
// - collectorclash (UK): shop answers, but its `pokemon` collection and its whole products.json are empty and it lists
//   no collections; last good read 16 Nov. Add either back if it reads live again.
//
// Retired 2026-12-03 (Dex site loop, backlog recheck of 30 Nov): the daily import (a GitHub runner) read no product
// from each for over a week ("no products read" in data/public/store-stats.json on every run since):
// - fancytreasure (EU, WooCommerce): last good read 7 Nov.
// - fuhrioustc (EU, Shopify): last good read 10 Nov.
// - legendsandcollectables (AU, Shopify): last good read 23 Nov.
// - geekfactorydeauville (EU, WooCommerce): last good read 26 Nov.
// Add any back once the probe reads it live again.
//
// Banned 2026-12-22 (owner; lib/blocked-stores.ts): primepulltcg (US). Here only so its old store page redirects; never add it back.
export const RETIRED_STORES: Readonly<Record<string, "US" | "UK" | "CA" | "AU" | "EU">> = {
  industria61: "EU",
  tradingcardgamestore: "EU",
  kumacards: "UK",
  southtexastcg: "US",
  twinfusecollectibles: "US",
  obsessiongaming: "AU",
  millenniumcomics: "AU",
  collectivecubed: "US",
  cardworld: "EU",
  collectorclash: "UK",
  fancytreasure: "EU",
  fuhrioustc: "EU",
  legendsandcollectables: "AU",
  geekfactorydeauville: "EU",
  primepulltcg: "US",
};

/** Where a retired store's old page goes: its own region's store directory, or null for a key that was never retired. */
export function retiredStoreRedirect(key: string): string | null {
  const market = Object.prototype.hasOwnProperty.call(RETIRED_STORES, key) ? RETIRED_STORES[key] : undefined;
  return market ? `/${market.toLowerCase()}/stores` : null;
}
