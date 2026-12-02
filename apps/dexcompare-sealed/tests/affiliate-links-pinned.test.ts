// Bill, 2026-12-03 (Dex phone test fixes): the row, card and button changes must never touch an affiliate link. Every region's
// eBay (EPN campaign + customid), TCGplayer (Impact partner link + sharedid) and Amazon (Associates tag + ascsubtag) link, as the
// price table draws it, keeps its tags and its rel. Checked before and after commit 5fb0f5a5 (identical output in all 7 regions).
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { OfferTable } from "../src/components/OfferTable";
import { ebaySearchUrl, tcgplayerSearchUrl, offerLink } from "../src/lib/affiliate";
import { amazonHref, amazonFor } from "../src/lib/amazon";
import { REGIONS, type Region } from "../src/lib/regions";

(globalThis as unknown as { React: typeof React }).React = React;
const NOW = Date.now();
const offer = (store: string, priceCents: number) => ({
  store,
  storeName: store.toUpperCase(),
  storeHost: `${store}.example`,
  title: `${store} t`,
  url: `https://${store}.example/products/p?variant=123`,
  priceCents,
  inStock: true,
  lastSeen: new Date(NOW - 3 * 3_600_000).toISOString(),
  marketplace: false,
});

function tableAnchors(region: Region): string[] {
  const err = console.error;
  console.error = () => {};
  try {
    const html = renderToStaticMarkup(
      React.createElement(OfferTable as never, {
        offers: [offer("alpha", 15000), offer("beta", 16000)],
        region,
        preorder: false,
        ebay: { slug: "x-etb", query: "X Elite Trainer Box", floor: null, packs: null },
        pinned: { productName: "X Elite Trainer Box", tcgplayer: null, amazon: null },
        slug: "x-etb",
      } as never),
    );
    return [...html.matchAll(/<a [^>]*>/g)].map((m) => m[0].replace(/&amp;/g, "&"));
  } finally {
    console.error = err;
  }
}

for (const region of Object.keys(REGIONS) as Region[]) {
  test(`${region}: eBay, TCGplayer and Amazon links keep their tags in the price table`, () => {
    const anchors = tableAnchors(region);
    const ebay = anchors.find((a) => /ebay\./.test(a));
    assert.ok(ebay, "an eBay row link");
    assert.match(ebay, /campid=5339155912/);
    assert.match(ebay, new RegExp(`customid=dex-${region === "au" ? "au" : region}-`));
    assert.match(ebay, /rel="[^"]*sponsored/);
    const tcg = anchors.find((a) => a.includes("partner.tcgplayer.com"));
    assert.ok(tcg, "a TCGplayer row link");
    assert.match(tcg, /partner\.tcgplayer\.com\/c\/7385758\/1780961\/21018\?u=/);
    assert.match(tcg, /sharedid=dex-/);
    assert.match(tcg, /rel="[^"]*sponsored/);
    const store = amazonFor(region);
    if (store) {
      const amz = anchors.find((a) => a.includes(store.host));
      assert.ok(amz, "an Amazon row link");
      assert.ok(amz.includes(`tag=${store.tag}`), "the region's Associates tag");
      assert.match(amz, /ascsubtag=dex-/);
      assert.match(amz, /rel="sponsored/);
    }
    // the builders themselves
    assert.match(ebaySearchUrl("X Elite Trainer Box", region, "product-table"), /campid=5339155912&toolid=10001&customid=dex-/);
    assert.match(tcgplayerSearchUrl("X Elite Trainer Box", region, "product-table"), /sharedid=dex-/);
    if (store) assert.ok(amazonHref(region, "x-etb", "X Elite Trainer Box", "amazon-table" as never)?.includes(`tag=${store.tag}`));
  });
}

test("a plain store's buy link is the store's own product page, untouched (no checkout rewrite, no tag added)", () => {
  const l = offerLink("alpha", "https://alpha.example/products/p?variant=123", "us", "product-table");
  assert.equal(l.href, "https://alpha.example/products/p?variant=123");
  assert.equal(l.sponsored, false);
});
