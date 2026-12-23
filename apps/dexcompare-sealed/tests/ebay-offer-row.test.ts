// The eBay row of a product's price table (lib/ebay-offer-row.ts, components/OfferTable.tsx, EbayStrip.tsx OfferRowsWithEbay): the
// owner's call (2026-10-11) that eBay is one of the websites compared, so its cheapest listing of the product is a row of the store
// table, ranked by price, tinted, labelled "Ad", with eBay's blue button; and (a later call the same day) when it is cheaper than every
// store you can buy from it is the best price: its badge, and the product page's best-price card (BestPriceCard.tsx). Never counted.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { EBAY_CAMPAIGN_ID, PLACEMENTS, REL_SPONSORED } from "../src/lib/affiliate";
import type { OfferView } from "../src/lib/data";
import type { AcceptedItem } from "../src/lib/ebay-context";
import { displayPacksFromCards, EBAY_CAN_BE_BEST, FULL_ROWS, ebayFloorFor, ebayMayBeBest, ebayRowNote, listingCents, pickListing, rowPacks, statedPacks, wrongPackCount } from "../src/lib/ebay-offer-row";
import { OfferTable, offerRowsData } from "../src/components/OfferTable";
import { PIN_OUTLINE, StoreRow } from "../src/components/OfferRows";
import { BestPriceCard, TotalWinner, type BestPriceCardProps } from "../src/components/BestPriceCard";

(globalThis as unknown as { React: typeof React }).React = React;

function render(el: React.ReactElement): string {
  const err = console.error;
  console.error = () => {};
  try {
    return renderToStaticMarkup(el);
  } finally {
    console.error = err;
  }
}

const item = (value: string, currency = "USD", id = value) => ({ id, price: { value, currency } });

test("the listing shown: the lowest-priced of the product's own feed, never one under the store-price floor", () => {
  assert.equal(pickListing([item("59.99"), item("54.50"), item("61")], null)?.id, "54.50");
  // 40% of a US$60 cheapest store price is US$24: a US$9.99 listing is a part or a single card
  assert.equal(pickListing([item("9.99"), item("57.00"), item("58")], { value: 24, currency: "USD" })?.id, "57.00");
  // the floor is in the stores' currency: a feed in another currency is not floored (NZ, SG are never given one)
  assert.equal(pickListing([item("9.99", "AUD")], { value: 24, currency: "USD" })?.id, "9.99");
  assert.equal(pickListing([item("0"), item("abc"), item("-3")], null), null, "no price, no row");
  assert.equal(pickListing([], null), null);
  assert.equal(pickListing([item("50", "USD", "a"), item("50", "USD", "b")], null)?.id, "a", "a tie keeps the feed's order");
  assert.equal(listingCents("54.5"), 5450);
  assert.equal(listingCents("0.005"), 1);
  assert.equal(listingCents("x"), null);
});

test("a listing stating another pack count than the product's is not the product (the cheapest would otherwise rank above every store)", () => {
  // eBay UK, 2026-10-11: the lowest-priced "Surging Sparks Booster Box" listing was an 18-pack display at about half a 36-pack box's price
  assert.deepEqual(statedPacks("Pokémon TCG Scarlet & Violet Surging Sparks Booster Box 18 Packs English 2024"), [18]);
  assert.equal(wrongPackCount("Pokémon TCG Scarlet & Violet Surging Sparks Booster Box 18 Packs English 2024", 36), true);
  assert.equal(wrongPackCount("Pokemon Surging Sparks Booster Box 36 Packs Sealed", 36), false);
  assert.equal(wrongPackCount("Pokemon Surging Sparks 18er Booster Display", 36), true);
  assert.equal(wrongPackCount("Surging Sparks Booster Box 36-Pack (2 x 18)", 36), false, "any stated count that is the product's will do");
  assert.equal(wrongPackCount("Pokemon Prismatic Evolutions Elite Trainer Box 9 Booster Packs", 9), false);
  assert.equal(wrongPackCount("Pokemon Destined Rivals Booster Bundle (6 Packs)", 6), false);
  assert.equal(wrongPackCount("Pokemon Destined Rivals Booster Bundle 2 x Booster Packs", 6), true);
  assert.equal(wrongPackCount("Pokemon Surging Sparks Booster Box Sealed", 36), false, "no count stated: no opinion");
  assert.equal(wrongPackCount("Some Collection 4 Booster Packs", null), false, "no count known (collections, tins): no opinion");
  // eBay UK, 2026-10-11, Pitch Black: 18-pack displays that say so another way
  assert.deepEqual(statedPacks("Pokémon TCG Mega Evolution Pitch Black Sealed Booster Box pack of 18 cards"), [18]);
  assert.deepEqual(displayPacksFromCards("Pokémon TCG Mega Evolution Pitch Black Booster Box 180 Cards English 2026"), [18]);
  assert.equal(wrongPackCount("Pokémon TCG Mega Evolution Pitch Black Booster Box 180 Cards English 2026", 36), true);
  assert.equal(wrongPackCount("Pokemon Surging Sparks Booster Box 36 Packs 360 Cards", 36), false);
  // a card count is read only for a box-sized product, and only at a display's size
  assert.equal(wrongPackCount("Pokémon TCG Evolutions Elite Trainer Box 1 Box English 2016 180 Cards", 8), false, "an ETB's card count says nothing");
  assert.equal(wrongPackCount("Pokémon TCG Evolving Skies Sealed Booster Box 200 Cards English 2021", 36), false, "200 cards is no display size");
  assert.deepEqual(statedPacks("Elite Trainer Box 9 Booster Packs 45 Energy Cards 65 Card Sleeves"), [9], "card counts and sleeves are not packs");
  assert.deepEqual(statedPacks("Booster Box 18 Boosters 108 Cards"), [18]);
  assert.deepEqual(displayPacksFromCards("Booster Box 18 Boosters 108 Cards"), []);
  assert.deepEqual(statedPacks("Pokemon 2024 Booster Box Sealed"), [], "a year is not a count");
  // a product of several units: its listings state one unit's packs, so the row does not check them
  assert.equal(rowPacks("booster-box-case", 216), null);
  assert.equal(rowPacks("etb-case", 90), null);
  assert.equal(rowPacks("booster-bundle-case", null), null);
  assert.equal(rowPacks("build-battle-stadium", 11), null);
  assert.equal(rowPacks("booster-box", 36), 36);
  assert.equal(rowPacks(undefined, 36), null);
  // the set named 151 is not a pack count
  assert.deepEqual(statedPacks("Pokemon 151 Booster Bundle Sealed"), []);
  assert.deepEqual(statedPacks("Pokemon Scarlet Violet 151 Booster Packs x1"), []);
  assert.equal(wrongPackCount("Pokemon 151 Booster Pack Sealed English", 1), false);
  const feed = [
    { title: "Surging Sparks Booster Box 18 Packs", price: { value: "152.11", currency: "GBP" } },
    { title: "Surging Sparks Booster Box Factory Sealed", price: { value: "270.00", currency: "GBP" } },
  ];
  assert.equal(pickListing(feed, null, 36)?.price.value, "270.00");
  assert.equal(pickListing(feed, null)?.price.value, "152.11", "without a pack count the check does nothing");
});

const NOW = Date.now();
const offer = (store: string, priceCents: number, inStock = true, extra: Partial<OfferView> = {}): OfferView => ({
  store,
  storeName: store.toUpperCase(),
  storeHost: `${store}.example`,
  title: `${store} title`,
  url: `https://${store}.example/p`,
  priceCents,
  inStock,
  lastSeen: new Date(NOW - 3_600_000).toISOString(),
  marketplace: false,
  ...extra,
});

test("the server table: the stores cheapest first, then the eBay row as a search (labelled Ad, sponsored, eBay's blue, a store row's layout), the note under it", () => {
  const offers = [offer("alpha", 5000), offer("beta", 6000), offer("gamma", 4000, false)];
  const html = render(React.createElement(OfferTable, { offers, region: "us", preorder: false, ebay: { slug: "x-etb", query: "Surging Sparks Elite Trainer Box", floor: null, packs: null } }));
  const rows = [...html.matchAll(/<li data-offer-row=""([^>]*)>/g)].map((m) => m[1]);
  assert.equal(rows.length, 4, "three stores and eBay");
  // Owner, 2026-12-02: eBay is the first row of the one table (no separate Marketplaces block, above or below the stores).
  const e = 0;
  assert.match(rows[e], /data-ad="listings-offer-row"/, "eBay is the first row");
  assert.doesNotMatch(html, /data-marketplaces/, "no separate Marketplaces block");
  assert.ok(html.indexOf('data-ad="listings-offer-row"') < html.indexOf("alpha"), "above the stores");
  assert.match(rows[e], /data-state="search"/);
  assert.doesNotMatch(rows[e], /bg-ad|shadow-/, "no sponsored tint: it blends in with the store rows");
  assert.equal(/class="([^"]*)"/.exec(rows[e])![1].replace(PIN_OUTLINE.ebay, "").trim(), /class="([^"]*)"/.exec(rows[1])![1].trim(), "the same grid as a store row");
  assert.ok(!rows[e].includes(PIN_OUTLINE.ebay), "no outline: an ordinary row, like a store (owner, 2026-12-05)");
  const ebay = html.slice(html.indexOf('data-ad="listings-offer-row"'));
  const a = /<a ([^>]*)>([\s\S]*?)<\/a>/.exec(ebay)!;
  const href = /href="([^"]*)"/.exec(a[1])![1].replace(/&amp;/g, "&");
  const u = new URL(href);
  assert.equal(u.hostname, "www.ebay.com");
  assert.equal(u.searchParams.get("campid"), EBAY_CAMPAIGN_ID);
  assert.equal(u.searchParams.get("customid"), "dex-us-listings-offer-row");
  assert.equal(u.searchParams.get("_nkw"), "Pokemon Surging Sparks Elite Trainer Box sealed");
  assert.equal(/rel="([^"]*)"/.exec(a[1])![1], REL_SPONSORED);
  assert.match(a[1], /class="btn-soft /, "the paid row's button is a store's own neutral button (owner, 2026-12-05)");
  assert.match(ebay, /class="ad-pill">Ad</);
  assert.match(html, /Search Surging Sparks Elite Trainer Box on ebay\.com/);
  // no listing yet: the cheapest store is the best price (tint, badge, the one red button)
  // a plain store: the small neutral chip, not the marked row (owner, 2026-11-18, tests/best-tag.test.ts)
  assert.doesNotMatch(rows[0], /or-hl/, "alpha, the cheapest open store, first: no marked row");
  assert.match(html, />Best price</);
  assert.match(html, /<span class="or-tag">Best price<\/span>/);
  assert.match(html, /aria-label="Prices and stock change: also check eBay"/, "eBay's row is in the list, TCGplayer's is not");
  assert.doesNotMatch(html, /Best store price/, "nothing cheaper than the store yet");
  assert.match(html, /data-best="store"/);
  assert.ok(html.replace(/&#x27;/g, "'").includes(ebayRowNote("us").trim()), "the note under the table");
  assert.ok((PLACEMENTS as readonly string[]).includes("listings-offer-row"));
  assert.ok(!(PLACEMENTS as readonly string[]).includes("listings-price-rows"), "the old block above the table is gone");
});

test("pinned TCGplayer: fifth, under the stores, eBay and Amazon (owner, 2026-11-06), its own ink button; in the US its offer (the best price when cheapest), elsewhere US$ and never compared, else a search", () => {
  const tcgOffer = offer("tcgplayer", 4500, true, { storeName: "TCGplayer", storeHost: "tcgplayer.com", url: "https://www.tcgplayer.com/product/1", marketplace: true });
  const offers = [tcgOffer, offer("alpha", 5000), offer("beta", 6000)];
  const us = render(React.createElement(OfferTable, { offers, region: "us", preorder: false, ebay: { slug: "x", query: "X", floor: null, packs: null }, pinned: { productName: "X", tcgplayer: null } }));
  const rows = [...us.matchAll(/<li data-offer-row=""([^>]*)>/g)].map((m) => m[1]);
  assert.equal(rows.length, 5, "eBay, Check on Amazon, TCGplayer and two stores");
  // Owner, 2026-12-02: eBay, TCGplayer, Amazon are the first rows of the one table, then the stores.
  assert.ok(us.indexOf('data-ad="listings-offer-row"') < us.indexOf("alpha"), "the marketplaces come before the stores");
  assert.ok(us.indexOf("alpha") < us.indexOf("beta"), "cheapest store first");
  assert.match(rows[0], /data-ad="listings-offer-row"/, "eBay is the first row");
  assert.match(rows[1], /data-row="tcgplayer"/, "TCGplayer right under eBay");
  assert.match(rows[2], /data-row="amazon"/, "Amazon right under TCGplayer");
  assert.match(us, /Check Amazon/);
  assert.doesNotMatch(rows[1], /or-hl/, "a paid row is never tinted (owner, 2026-12-05): the Best price tag alone");
  assert.match(us, /<span class="or-badge">Best price<\/span>/);
  assert.match(us, /data-best="tcg"/);
  assert.doesNotMatch(us, /Best store price|Best deal/, "no store says best store price or best deal when TCGplayer holds the best price (owner, 2026-12-02)");
  assert.equal([...us.matchAll(/class="btn-primary/g)].length, 1, "one filled button: the best price's, whichever row holds it");
  assert.equal([...us.matchAll(/class="btn-tcg/g)].length, 0, "TCGplayer's row wears a store's button (owner, 2026-12-05)");
  assert.equal([...us.matchAll(/class="btn-ad/g)].length, 0, "eBay's row wears a store's button, not the blue ad button (owner, 2026-12-05)");
  assert.match(us, /View deal <span aria-hidden="true">↗<\/span><span class="sr-only"> on TCGplayer<\/span>/, "a store row's label; only the colour differs");
  // the UK: the US$ offer, labelled, never the best price
  const uk = render(
    React.createElement(OfferTable, {
      offers: [offer("alpha", 5000)],
      region: "uk",
      preorder: false,
      ebay: { slug: "x", query: "X", floor: null, packs: null },
      pinned: { productName: "X", tcgplayer: { title: "X", url: "https://www.tcgplayer.com/product/1", priceCents: 100, inStock: true, lastSeen: new Date(NOW - 3_600_000).toISOString() } },
    }),
  );
  assert.match(uk, /US\$1\.00/);
  assert.match(uk, /US\$, ships from the US/);
  assert.match(uk, /data-best="store"/, "a US$ price is never compared with the stores' £");
  assert.match(uk, /data-row="amazon"/, "the unpriced Check on Amazon row is the last row (owner, 2026-11-17)");
  // no match: a TCGplayer search
  const none = render(React.createElement(OfferTable, { offers: [offer("alpha", 5000)], region: "uk", preorder: false, ebay: { slug: "x", query: "X", floor: null, packs: null }, pinned: { productName: "X", tcgplayer: null } }));
  assert.match(none, />Search <span aria-hidden="true">↗<\/span><span class="sr-only"> on TCGplayer/);
  assert.match(none, /tcgplayer\.com%2Fsearch%2F/);
});

test("NZ and SG: the note says whose listings these are; no eBay row without `ebay`", () => {
  const offers = [offer("alpha", 5000)];
  const nz = render(React.createElement(OfferTable, { offers, region: "nz", preorder: false, ebay: { slug: "x", query: "X", floor: null, packs: null } }));
  assert.match(nz, /The eBay row uses eBay Australia/);
  assert.doesNotMatch(nz, /It is an eBay Australia listing/, "true whether the row is a listing or a search");
  const sg = render(React.createElement(OfferTable, { offers, region: "sg", preorder: false, ebay: { slug: "x", query: "X", floor: null, packs: null } }));
  assert.match(sg, /The eBay row uses eBay US \(the eBay Singapore buyers use\)/);
  assert.match(nz, /may have changed: eBay(&#x27;|')s page is final/, "the staleness caveat every eBay unit carries");
  assert.match(nz, /www\.ebay\.com\.au/);
  const plain = render(React.createElement(OfferTable, { offers, region: "us", preorder: false }));
  assert.doesNotMatch(plain, /listings-offer-row|ebay\.com|aria-label="eBay"/);
  assert.equal([...plain.matchAll(/<li data-offer-row/g)].length, 1);
});

test("the product page passes the eBay row to its table, and nothing else draws eBay rows; the row reads only the product's own feed", () => {
  const product = readFileSync(new URL("../src/app/[region]/p/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(product, /<OfferTable\s[^>]*ebay=\{\{ slug: p\.slug, query: ebayQ, floor: ebayFloor, packs: rowPacks\(type\?\.key, packs\) \}\}/);
  assert.match(product, /const cheapestCents = best\?\.priceCents \?\?/, "the floor is the cheapest in-stock store's price");
  assert.doesNotMatch(product, /EbayPriceRows/);
  const strip = readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8");
  const src = strip.slice(strip.indexOf("export function useEbayPick"), strip.indexOf("export function OfferRowsWithEbay"));
  assert.match(strip.slice(strip.indexOf("export function OfferRowsWithEbay")), /useEbayPick\(/, "the row reads the shared pick");
  assert.match(src, /state\.a\.feed === "item"/, "only the product's own listings, never its type's");
  assert.match(src, /eager: true/, "fetched when the page runs, so the row is in place before the visitor reaches the table");
  assert.doesNotMatch(strip, /export function EbayPriceRows/);
});

const cardProps = (ebay: BestPriceCardProps["ebay"]): BestPriceCardProps => ({
  region: "us",
  market: "US",
  adjective: "US",
  preorder: false,
  store: { cents: 12990, where: "at TCGORA", marketplace: false, href: "https://tcgora.example/p", rel: "nofollow noopener", sponsored: false, retailer: "TCGORA (US)", button: "Go to TCGORA" },
  packs: 9,
  median: 15000,
  medianStores: 8,
  msrp: 4999,
  openStores: 8,
  storeCount: 21,
  tcgOpen: true,
  openCount: 9,
  highestOpenCents: 20999,
  ebay,
});

test("the best-price card's server HTML is the store's: eBay's top only an invisible, link-free placeholder holding its space", () => {
  const html = render(React.createElement(BestPriceCard, cardProps({ slug: "30th-celebration-elite-trainer-box", floor: null, packs: 9 })));
  // the two stacked cells, in order: the store's (shown), then eBay's (invisible)
  const cells = html.split('class="col-start-1 row-start-1').slice(1);
  assert.equal(cells.length, 2);
  const [storeCell, ebayCell] = cells;
  assert.match(storeCell, /^ ?"/, "the store's cell carries no `invisible`");
  assert.doesNotMatch(storeCell.slice(0, storeCell.indexOf(">")), /aria-hidden/);
  assert.match(storeCell, /Lowest among 9 tracked shops/);
  assert.match(storeCell, /\$129\.90/);
  assert.match(storeCell, /≈ \$14\.43 per pack/);
  assert.match(storeCell, /href="https:\/\/tcgora\.example\/p"/, "the store's button, in the shown cell");
  assert.match(storeCell, /13% below the median of 8 stores/);
  assert.match(ebayCell, /^ invisible" aria-hidden="true"/, "eBay's cell is invisible and hidden from screen readers");
  assert.match(ebayCell, /aria-label="eBay"/);
  assert.match(ebayCell, /class="ad-pill">Ad</);
  assert.doesNotMatch(ebayCell, /href=/, "no link at all before the listing arrives");
  // Dex phone test (2026-12-02, BUG-06/07): the badge line wraps instead of being cut ("13% below the median of 68 st…"), and the
  // cheapest store's price is its own full line, so the invisible placeholder is as tall as the listing's top and leaves no blank band.
  assert.doesNotMatch(ebayCell, /flex-nowrap/, "eBay's badge line is not cut");
  assert.match(ebayCell, /data-ebay-vs-store/);
  // below the rule: the stores' facts, server-rendered, the same whichever top is shown
  const below = html.slice(html.indexOf("border-t border-line"));
  assert.match(below, /you save \$80\.09 by buying at the cheapest/);
  assert.match(below, /best store price 160% above MSRP/);
  // NZ/SG or a pre-order (no `ebay`): the store's card alone
  const plain = render(React.createElement(BestPriceCard, cardProps(null)));
  assert.doesNotMatch(plain, /aria-label="eBay"|invisible/);
  assert.match(plain, /\$129\.90/);
});

const totalProps = {
  store: { cents: 13499, where: "at Card Shop", marketplace: false, href: "https://cardshop.example/p", rel: "nofollow noopener", sponsored: false, retailer: "Card Shop (US)", button: "Go to Card Shop", checked: "2026-12-23T01:00:00.000Z" },
  shipCents: 0,
  shipText: "Free shipping",
  shipTitle: "Free shipping to three addresses",
  median: 16000,
  medianStores: 7,
};
/** The lines of a top as a reader sees them: one per block of text, "Ad" and the button's own words left out. */
const topLines = (html: string) => (html.match(/<div class="(?:truncate |tabular |mt-)[^"]*"[^>]*>/g) ?? []).length;

// 23 December 2026: on a computer the "Price" top, stacked under "Price + shipping" and only invisible, left an empty band of up to
// 60px under the button (six of the seven pages measured), and the price and the shop a visitor read first changed once the page ran.
test("the best-price card draws the default ranking from the server on, and the other one takes no room", () => {
  const html = render(React.createElement(BestPriceCard, { ...cardProps({ slug: "30th-celebration-elite-trainer-box", floor: null, packs: 9 }), total: totalProps }));
  const at = (k: string) => html.slice(html.indexOf(`data-best-top="${k}"`));
  const [price, total] = [at("price"), at("total")];
  assert.match(price, /^data-best-top="price" class="hidden" aria-hidden="true">/, "in the HTML, not drawn, no room kept");
  assert.match(price, /Lowest among 9 tracked shops/);
  assert.match(price, /\$129\.90 <span[^>]*>before shipping</, "an item price says so beside the figure");
  assert.match(total, /^data-best-top="total">/, "shown from the first paint");
  assert.match(total, /\$134\.99/);
  assert.match(total, /href="https:\/\/cardshop\.example\/p"/);
  assert.match(total, /16% below the median delivered price of 7 stores/);
  assert.match(total, /data-median-basis="delivered"/, "the median under it is on the same basis from the start");
  assert.doesNotMatch(html.slice(html.indexOf('data-best-top="total"')), /invisible/, "nothing invisible holds height in the shown ranking");
});

test("under 'Price + shipping' eBay's top is line for line the store's it replaces, on delivered figures", () => {
  const pick = {
    item: { id: "1", title: "Sealed box", href: "https://www.ebay.com/itm/1", price: { value: "118.00", currency: "USD" }, ship: { value: "10.00", currency: "USD" }, condition: "NEW" } as unknown as AcceptedItem,
    cents: 11800,
    bestable: true,
    age: "2 h ago",
  };
  const props = { ...cardProps({ slug: "30th-celebration-elite-trainer-box", floor: null, packs: 9 }), storeShip: { text: "$4.99 shipping", title: "" } };
  const store = render(React.createElement(TotalWinner, { ...props, total: totalProps, ebayPick: null }));
  const ebay = render(React.createElement(TotalWinner, { ...props, total: totalProps, ebayPick: pick }));
  assert.match(store, /at Card Shop/);
  assert.match(ebay, /\$128</, "the listing with its postage");
  assert.match(ebay, /≈ \$14\.22 per pack incl\. shipping/);
  assert.match(ebay, /Cheapest store delivered \$134\.99 at Card Shop/, "beside the cheapest store's delivered total, not its item price");
  assert.match(ebay, /20% below the median delivered price of 7 stores/);
  assert.match(ebay, /136% over MSRP/, "an MSRP is an item price: against the listing without its postage");
  assert.equal(topLines(ebay), topLines(store), "the same lines, so what is under it does not move");
});

test("the product page gives the best-price card the same eBay pick as the table (same floor and pack count), and none where prices are not comparable", () => {
  const product = readFileSync(new URL("../src/app/[region]/p/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(product, /<BestPriceCard[\s\S]*ebay=\{ebayBest \? \{ slug: p\.slug, floor: ebayFloor, packs: rowPacks\(type\?\.key, packs\), query: ebayQ \} : null\}/);
  assert.match(product, /const ebayComparable = marketplaceOf\(r\.region\)\.currency === r\.currency;/);
  assert.match(product, /const ebayBest = ebayComparable && !pre;/, "never on a pre-order");
  assert.match(product, /pinned=\{\{ productName: p\.name, tcgplayer, amazon: amazonLiveFor\(p\.slug, r\.region\), noAmazon: [^}]*\}\}/, "TCGplayer pinned under eBay in the table, Amazon with this build's price");
  const strip = readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8");
  assert.match(strip, /const bestable = item != null && cents != null && !conditionLabel\(item\.condition\) && ebayMayBeBest\(cents, floor\);/, "only a new listing, not far under the median, can be the best price");
  assert.match(strip, /ebay: EBAY_CAN_BE_BEST && allowGiven && bestable && cents != null && item \? \{ cents, totalCents: ebayDeliveredCents\(cents, ebayShipCents\(item\.ship, item\.price\.currency\)\) \} : null,/, "the table's badge: eBay wins by delivered total where its postage is stated, in either ranking (owner, 2026-12-02)");
  assert.equal(EBAY_CAN_BE_BEST, true, "an eBay listing carries Best price when it is a new listing cheaper than every store (owner, 2026-11-18)");
  assert.ok((PLACEMENTS as readonly string[]).includes("listings-best-price"));
  const card = readFileSync(new URL("../src/components/BestPriceCard.tsx", import.meta.url), "utf8");
  assert.match(card, /useEbayPick\(/, "the table's pick, not a second rule");
  assert.match(card, /const cheaper = EBAY_CAN_BE_BEST && bestable && item != null && cents != null && cents < priceStore\.cents;/, "only a new listing strictly cheaper than the cheapest in-stock store (or TCGplayer, where it is cheaper)");
  // the note under the table: the best-price clause only where listings are compared
  assert.match(ebayRowNote("us"), /when it is a new listing cheaper than every store, it is the best price/);
  assert.doesNotMatch(ebayRowNote("nz"), /best price/);
  assert.match(ebayRowNote("sg"), /never compared with the stores'/);
});

test("the listing shown is the cheapest delivered: item plus the postage eBay states (visitor feedback 2026-10-31)", () => {
  const cheapItemDearPost = { id: "a", price: { value: "100.00", currency: "AUD" }, ship: { value: "30.00", currency: "AUD" } };
  const dearerFreePost = { id: "b", price: { value: "110.00", currency: "AUD" }, ship: { free: true } };
  assert.equal(pickListing([cheapItemDearPost, dearerFreePost], null)?.id, "b");
  assert.equal(pickListing([cheapItemDearPost, { ...dearerFreePost, price: { value: "131.00", currency: "AUD" } }], null)?.id, "a");
});

// Visitor feedback 2026-11-07 (MTG Compare, the same table): an eBay listing far under the stores' median is still shown, never the best price.
test("an eBay listing more than 25% under the stores' median is never the best price", () => {
  const f = ebayFloorFor(75000, "USD", 74995, 4);
  assert.equal(f?.bestMinCents, 56246);
  assert.equal(ebayMayBeBest(47500, f), false);
  assert.equal(ebayMayBeBest(59899, f), true);
  assert.equal(ebayFloorFor(75000, "USD", 74995, 1)?.bestMinCents, undefined);
  assert.equal(ebayMayBeBest(100, ebayFloorFor(75000, "USD", null, 0)), true);
});

// 2026-12-22, the prices the wrong first rows asked: a half-price "box" under every store, a display or a set on one item's page.
test("the price band: a dear product's listing must reach 70% of the cheapest store or TCGplayer; none may ask over three times both", () => {
  const at = (value: string) => ({ id: value, title: "", price: { value, currency: "USD" } });
  const shown = (value: string, ...floor: Parameters<typeof ebayFloorFor>) => pickListing([at(value)], ebayFloorFor(...floor))?.id ?? null;
  // Destined Rivals Booster Box: 59 stores from US$359.99, TCGplayer US$367.20
  assert.equal(shown("230.00", 35999, "USD", 40000, 59, 36720), null);
  assert.equal(shown("279.99", 35999, "USD", 40000, 59, 36720), "279.99", "78% of the cheapest store: a real discount");
  assert.equal(shown("230.00", 35999, "USD", 40000, 59), "230.00", "no TCGplayer price to agree with the stores: 60%");
  // TCGplayer sells it for less than the page's own shops do: the lower of the two is the yardstick
  assert.equal(shown("230.00", 35999, "USD", 40000, 59, 30000), "230.00");
  assert.equal(shown("55.00", 8999, "USD", 9500, 12, 9000), "55.00", "under 100 the bar stays at 60%");
  // Sun & Moon Trainer Kit: Lycanroc & Alolan Raichu, 3 stores from US$17.91; the listing was a display of them
  assert.equal(shown("299.99", 1791, "USD", 2000, 3, 1791), null);
  assert.equal(shown("44.99", 1791, "USD", 2000, 3, 1791), "44.99", "dear, but the product");
  assert.equal(shown("60.00", 1300, "USD", null, 1, 6206), "60.00", "three times the HIGHER of the two");
  // no store in stock and no TCGplayer price: a last price is a weak yardstick, so ten times (a box of twelve on a GBP 7.99 blister)
  assert.equal(shown("125.00", 799, "USD", null, 0), null);
  assert.equal(shown("29.99", 699, "USD", null, 0), "29.99");
  // another currency than the stores': no opinion
  assert.equal(pickListing([at("900.00")], ebayFloorFor(1791, "GBP", 2000, 3, 1791))?.id, "900.00");
});

// 2026-12-22: a US$200 "Destined Rivals Booster Box" led the eBay row while the cheapest of 62 stores asked US$359.99.
test("with three or more stores in stock, an eBay listing under 60% of the cheapest store price is not shown; the next one up is", () => {
  const box = (value: string) => ({ id: value, title: "Pokemon Destined Rivals Booster Box Sealed English SV10", price: { value, currency: "USD" } });
  const feed = [box("200.00"), box("330.00"), box("359.99")];
  assert.equal(pickListing(feed, ebayFloorFor(35999, "USD", 40000, 62), 36)?.id, "330.00");
  assert.equal(pickListing([box("200.00")], ebayFloorFor(35999, "USD", 40000, 3), 36), null, "nothing believable: the row is an eBay search");
  assert.equal(pickListing(feed, ebayFloorFor(35999, "USD", 40000, 2), 36)?.id, "200.00", "one or two stores are a weaker reference: 40%");
  assert.equal(pickListing([box("216.00")], ebayFloorFor(35999, "USD", 40000, 62), 36)?.id, "216.00", "a real discount just over the bar stays");
});

test("page weight (site review X1 2026-11-10; folded 2026-12-09): a long table's server HTML holds the cheapest ten stores; past FULL_ROWS a row is lean in the data and the markup", () => {
  const offers = Array.from({ length: FULL_ROWS + 5 }, (_, i) => offer(`store${i}`, 5000 + i * 100, i % 3 !== 2));
  const html = render(React.createElement(OfferTable, { offers, region: "us", preorder: false, ebay: { slug: "x-etb", query: "X Elite Trainer Box", floor: null, packs: null } }));
  assert.equal(html.match(/<li data-offer-row=""/g)?.length, 11, "the eBay row and ten stores, not 26 rows");
  const open = offers.filter((o) => o.inStock).slice(0, 10);
  for (const o of open) assert.ok(html.includes(`s=${o.store}&amp;`), `${o.store}'s link is in the HTML`);
  assert.ok(!html.includes(`s=store${FULL_ROWS + 4}&amp;`), "a dear store waits behind Show all");
  assert.doesNotMatch(html, /style="/, "no inline styles in the table (StoreVote, StockPill and Flag are classes)");
  // the rows past FULL_ROWS (drawn after "Show all") stay lean: data without title or cart, markup with store, stock, price, button
  const { rows } = offerRowsData({ offers, region: "us" });
  // full: the first FULL_ROWS by price AND by price + shipping (open first), so the 3 open rows past FULL_ROWS by price stay full
  assert.equal(rows.filter((r) => r.lean).length, 2);
  assert.ok(rows.filter((r) => r.lean).every((r) => !r.open), "only sold-out rows past FULL_ROWS are lean here");
  for (const r of rows.filter((r) => r.lean)) assert.ok(!r.title && !r.cart, "lean data");
  const lean = render(React.createElement("ul", null, React.createElement(StoreRow, { d: rows.find((r) => r.lean)!, preorder: false })));
  assert.match(lean, /data-lean=""/);
  assert.doesNotMatch(lean, /data-store-vote|ce-cart-add|shipping|pack/, "a lean row: store, stock, price, button");
});
