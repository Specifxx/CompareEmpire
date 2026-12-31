// The 2026-12-02 mobile test report fixes (Chaos Rising Booster Box, iPhone 14 Pro Max Safari): the stock pill carries its age,
// a checkout URL is labelled "Go to checkout", the delivered total is the main price, and the quick view's ad tiles are bigger.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { OfferView } from "../src/lib/data";
import { OfferTable } from "../src/components/OfferTable";
import { MiniSealedAds } from "../src/components/EbayStrip";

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

const NOW = Date.now();
const offer = (store: string, priceCents: number, extra: Partial<OfferView> = {}): OfferView => ({
  store,
  storeName: store.toUpperCase(),
  storeHost: `${store}.example`,
  title: `${store} title`,
  url: `https://${store}.example/p`,
  priceCents,
  inStock: true,
  lastSeen: new Date(NOW - 3 * 3_600_000).toISOString(),
  marketplace: false,
  ...extra,
});

const table = (offers: OfferView[]) =>
  render(React.createElement(OfferTable, { offers, region: "us", preorder: false, ebay: { slug: "x-etb", query: "X Elite Trainer Box", floor: null, packs: null } }));

test("BUG-08: the stock pill carries its age, never a bare 'In stock'", () => {
  const html = table([offer("alpha", 5000), offer("beta", 6000)]);
  assert.match(html, /In stock as of/);
  assert.match(html, /3 hours ago/);
  // every "In stock" on the page is an "In stock as of …": no row reads as freshly checked
  assert.equal([...html.matchAll(/In stock/g)].length, [...html.matchAll(/In stock as of/g)].length);
  // the pill is a flex row: the words and the time are one child, or its gap opens a hole in the sentence
  assert.equal([...html.matchAll(/class="sp sp-open"><span>In stock as of <time[^>]*>3 hours ago<\/time><\/span><\/span>/g)].length, 2);
});

test("BUG-01: a checkout URL is labelled 'Go to checkout', a product URL keeps 'View deal'", () => {
  const html = table([
    offer("alpha", 5000),
    offer("checkoutstore", 6000, { url: "https://checkoutstore.example/cart/44123456789012:1" }),
  ]);
  assert.match(html, /Go to checkout/);
  assert.match(html, /View deal/);
  assert.ok(html.indexOf("View deal") < html.indexOf("Go to checkout"), "the product row keeps its label");
});

test("BUG-05: the delivered total is shown, and in the default Price + shipping mode it is the main price", () => {
  // 151collectables (US, shipping-rates.json): $8.99 flat postage, so $50.00 + $8.99 = $58.99 delivered.
  const html = table([offer("151collectables", 5000), offer("alpha", 5200)]);
  // The server renders the Price mode (ship-mode.ts: the server snapshot is "price"; the browser switches to the delivered-total
  // default after hydration), where the total already sits under the item price with its postage.
  assert.match(html, /\$50\.00/);
  assert.match(html, /\+ \$8\.99 shipping/);
  assert.match(html, /≈ \$58\.99 total/, "the delivered total is on the row, not just the item price");
  // And the Price + shipping branch makes the total the big number, the item price the secondary line: the list ranks by total,
  // so the big number has to be the total (mobile test report, BUG-05). Pinned at source: no client render in this suite.
  const rows = readFileSync(new URL("../src/components/OfferRows.tsx", import.meta.url), "utf8");
  assert.match(rows, /mode === "total" && d\.open && d\.totalPrice/);
  assert.match(rows, /or-price">\{d\.totalFrom \? `from \$\{d\.totalPrice\}` : d\.totalPrice\}/);
  assert.match(rows, /\{d\.ship \? `\$\{d\.price\} · \$\{d\.ship\.text\}` : d\.price\}/);
});

test("ad pairs copy Rift Compare's EbayAdCarouselLive look (owner, 2026-12-06)", () => {
  const props = {
    region: "us" as const,
    context: "item:x",
    tcg: [],
    ebayPlacement: "listings-quickview-mini" as const,
    tcgPlacement: "tcgplayer-strip-quickview" as const,
    ebayQuery: "X Elite Trainer Box",
    tcgSearchHref: "",
  };
  const html = render(React.createElement(MiniSealedAds, props));
  assert.match(html, /Ad · live listings on eBay/, "Rift's header line");
  assert.match(html, /w-32/, "wide enough for the name, a four-figure price and the button (owner, 2026-12-30)");
  assert.match(readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8"), /aspect-\[3\/4\]/, "Rift's 3:4 photo");
  assert.doesNotMatch(html, /w-\[56px\]/, "no tiny 56px tiles");
  const big = render(React.createElement(MiniSealedAds, { ...props, large: true }));
  assert.match(big, /w-32/, "the item page's full tile (Rift's w-32)");
  const src = readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8");
  assert.match(readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8"), /most = 4,[\s\S]*slice\(0, most\)/, "four eBay tiles unless the quick view asks for eight");
  assert.match(src, /tcg\.slice\(0, 4\)/, "at most four TCGplayer tiles");
});
