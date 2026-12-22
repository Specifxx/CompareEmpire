// The best price of a price table (lib/best-price.ts): one rule for the table's badge, the quick view's cheapest-price box,
// the best-price card and the phone buy bar. The cheapest row you can buy from wins, whichever kind of row it is.
import { test } from "node:test";
import assert from "node:assert/strict";
import { bestCompareValue, ebayDeliveredCents, ebayShipCents, pickBestPrice, type BestCandidate } from "../src/lib/best-price";

const store = (cents: number, totalCents: number | null): BestCandidate => ({ cents, totalCents });
const tcg = (cents: number): BestCandidate => ({ cents, totalCents: null }); // shipping at checkout: compared by price
const ebay = (cents: number, totalCents: number | null): BestCandidate => ({ cents, totalCents });

test("eBay's postage: free is a known $0, a stated postage counts, none stated is unknown (never assumed free)", () => {
  assert.equal(ebayShipCents({ free: true }, "USD"), 0);
  assert.equal(ebayShipCents({ value: "6.95", currency: "USD" }, "USD"), 695);
  assert.equal(ebayShipCents({ value: "6.95", currency: "USD" }, "AUD"), null, "postage in another currency is not the region's");
  assert.equal(ebayShipCents(undefined, "USD"), null);
  assert.equal(ebayShipCents(null, "USD"), null);
  assert.equal(ebayShipCents({ value: "abc", currency: "USD" }, "USD"), null);
  assert.equal(ebayDeliveredCents(17888, 0), 17888);
  assert.equal(ebayDeliveredCents(17888, 695), 18583);
  assert.equal(ebayDeliveredCents(17888, null), null);
});

test("Journey Together Booster Box, 2026-12-02: eBay $178.88 free shipping beats Collector Store $179.99 ($186.94 delivered), TCGplayer $208.97", () => {
  const args = { store: store(17999, 18694), tcg: tcg(20897), ebay: ebay(17888, 17888) };
  assert.equal(pickBestPrice({ mode: "price", ...args }), "ebay", "cheapest by price too");
  assert.equal(pickBestPrice({ mode: "total", ...args }), "ebay", "cheapest delivered: the default ranking, where the badge used to name the store");
  assert.equal(bestCompareValue(args.ebay, "total"), 17888);
  assert.equal(bestCompareValue(args.store, "total"), 18694);
});

test("under 'Price + shipping' the cheapest delivered wins; a store without a measurement is compared by its price", () => {
  // store dearer by price but cheaper delivered (free shipping) beats eBay's dearer delivered total
  assert.equal(pickBestPrice({ mode: "total", store: store(18200, 18200), tcg: null, ebay: ebay(17888, 18583) }), "store");
  // a store with no measurement: its price is the comparison, never free shipping assumed
  assert.equal(pickBestPrice({ mode: "total", store: store(17000, null), tcg: null, ebay: ebay(17888, 17888) }), "store");
  assert.equal(pickBestPrice({ mode: "total", store: store(19000, null), tcg: null, ebay: ebay(17888, 17888) }), "ebay");
});

test("TCGplayer is compared by its price in either ranking: it wins only when its price beats the best delivered total and every store's price", () => {
  // store $179.99 + $6.95 = $186.94 delivered; TCGplayer $175.00 (shipping at checkout) is under the store's own price too
  assert.equal(pickBestPrice({ mode: "total", store: store(17999, 18694), tcg: tcg(17500), ebay: null }), "tcg");
  // $182.00 before shipping is not cheaper than $179.99 before shipping, whatever the store's total is
  assert.equal(pickBestPrice({ mode: "total", store: store(17999, 18694), tcg: tcg(18200), ebay: null }), "store");
  assert.equal(pickBestPrice({ mode: "total", store: store(17999, 18694), tcg: tcg(20897), ebay: null }), "store");
  assert.equal(pickBestPrice({ mode: "price", store: store(17999, 18694), tcg: tcg(17000), ebay: null }), "tcg");
});

test("a tie stays with the store, then TCGplayer; no candidate, no best price", () => {
  assert.equal(pickBestPrice({ mode: "price", store: store(17999, 17999), tcg: tcg(17999), ebay: ebay(17999, 17999) }), "store");
  assert.equal(pickBestPrice({ mode: "price", store: null, tcg: tcg(17999), ebay: ebay(17999, 17999) }), "tcg");
  assert.equal(pickBestPrice({ mode: "price", store: null, tcg: null, ebay: ebay(17999, 17999) }), "ebay");
  assert.equal(pickBestPrice({ mode: "price", store: null, tcg: null, ebay: null }), null);
  assert.equal(pickBestPrice({ mode: "total", store: null, tcg: null, ebay: null }), null);
});

test("Flowing Fists Booster Box, 2026-12-22: TCGplayer $162.06 before shipping is not the cheapest while a store asks $159.95", () => {
  // The cheapest DELIVERED store is another one: $169.95 with free shipping. The lowest store price is $159.95 (+ $10.93).
  const args = { store: store(16995, 16995), tcg: tcg(16206), ebay: null, lowestStoreCents: 15995 };
  assert.equal(pickBestPrice({ mode: "total", ...args }), "store");
  assert.equal(pickBestPrice({ mode: "total", ...args, tcg: tcg(15900) }), "tcg", "under every store's price too");
  // an eBay listing that states no postage is held to the same rule; one that states it is compared by its total
  assert.equal(pickBestPrice({ mode: "total", ...args, tcg: null, ebay: ebay(16206, null) }), "store");
  assert.equal(pickBestPrice({ mode: "total", ...args, tcg: null, ebay: ebay(16206, 16206) }), "ebay");
});
