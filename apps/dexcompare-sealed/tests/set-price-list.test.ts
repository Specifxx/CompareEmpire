import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { LEAD_ROWS, priceListParts, SetPriceList } from "../src/components/SetPriceList";
import type { OfferView, SetOfferGroup } from "../src/lib/data";
import { nameInSet } from "../src/lib/preorder-copy";
import { blankGuide } from "../src/lib/preorder-guides";
import { REGIONS } from "../src/lib/regions";

// The pre-order page as a list (2026-12-23): 41 phone screens of open tables became one row a product, every store one tap away, and
// the same list is the launch board from release day, whose table hid its prices off the right edge of a phone.
(globalThis as unknown as { React: typeof React }).React = React;
const NOW = Date.now();
const offer = (store: string, priceCents: number, inStock = true, extra: Partial<OfferView> = {}): OfferView => ({
  store,
  storeName: store.replace(/^./, (c) => c.toUpperCase()),
  storeHost: `${store}.example`,
  title: store,
  url: `https://${store}.example/p`,
  priceCents,
  inStock,
  lastSeen: new Date(NOW - 3_600_000).toISOString(),
  marketplace: false,
  ...extra,
});
const tcg = (priceCents: number) => offer("tcgplayer", priceCents, true, { storeName: "TCGplayer", url: "https://www.tcgplayer.com/product/1", marketplace: true });
const group = (name: string, productType: string, offers: OfferView[]): SetOfferGroup => {
  const open = offers.filter((o) => o.inStock);
  const stores = open.filter((o) => !o.marketplace);
  return {
    product: {
      slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
      name,
      productType,
      setCode: "me7",
      imageUrl: "https://tcgplayer-cdn.tcgplayer.com/product/1_200w.jpg",
      inStockStores: stores.length,
      marketplaceOpen: open.length > stores.length,
      lowestPriceCents: open.length ? Math.min(...open.map((o) => o.priceCents)) : null,
    } as SetOfferGroup["product"],
    offers,
  };
};
const draw = (groups: SetOfferGroup[], preorder = true) => {
  const err = console.error;
  console.error = () => {};
  try {
    return renderToStaticMarkup(
      React.createElement(SetPriceList, {
        groups,
        setName: "Flowing Fists",
        region: REGIONS.us,
        guide: blankGuide({ code: "me7", name: "Flowing Fists" }),
        tcgOffers: new Map(),
        preorder,
        now: NOW,
        head: true,
      }),
    );
  } finally {
    console.error = err;
  }
};
const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").trim();
const summary = (html: string) => text(/<summary[\s\S]*?<\/summary>/.exec(html)![0]);

test("a row leaves the set's name out, whatever punctuation the source used", () => {
  const set = "Flowing Fists";
  assert.equal(nameInSet("Flowing Fists Booster Box", set), "Booster Box");
  assert.equal(nameInSet("Flowing Fists 3-Pack Blister [Wimpod]", set), "3-Pack Blister [Wimpod]");
  assert.equal(nameInSet("Flowing Fists - Premium Checklane Blister", set), "Premium Checklane Blister");
  assert.equal(nameInSet("Pokémon Day 2027 Collection", "Pokémon Day 2027 Collection"), "Pokémon Day 2027 Collection", "never an empty name");
  assert.equal(nameInSet("Mega Rayquaza ex Premium Tournament Collection", set), "Mega Rayquaza ex Premium Tournament Collection");
  assert.equal(nameInSet("Celebrations Ultra-Premium Collection", "Celebration"), "Celebrations Ultra-Premium Collection", "whole words only");
});

test("what can be bought first, in the set's order, split where the sign-up boxes stand; what no store has last", () => {
  const all = ["Booster Box", "Elite Trainer Box", "Booster Bundle", "Build & Battle Box", "Blister", "Booster Pack"].map((t, i) =>
    group(`Flowing Fists ${t}`, t, [offer("a", 1000 + i, i !== 1)]),
  );
  const { lead, rest, gone } = priceListParts(all);
  assert.equal(LEAD_ROWS, 4);
  assert.deepEqual(lead.map((g) => g.product.productType), ["Booster Box", "Booster Bundle", "Build & Battle Box", "Blister"]);
  assert.deepEqual(rest.map((g) => g.product.productType), ["Booster Pack"]);
  assert.deepEqual(gone.map((g) => g.product.productType), ["Elite Trainer Box"]);
});

test("a row: the cheapest STORE and its price, how many stores, closed; a marketplace is never that store", () => {
  const html = draw([group("Flowing Fists Booster Box", "Booster Box", [tcg(15900), offer("cherry", 17000), offer("pokebox", 16200), offer("gone", 9000, false)])]);
  assert.doesNotMatch(html, /<details[^>]* open/, "closed: every store's price is one tap away");
  assert.match(summary(html), /^Booster Box Pre-order open \$4\.50 a pack.* \$162 2 stores$/);
  assert.match(html, /alt="Flowing Fists Booster Box"/, "the photo says the whole name");
  // Opened: the paid rows, then every store by price, in the page's HTML from the server.
  const at = (s: string) => {
    const i = html.indexOf(s, html.indexOf("</summary>"));
    assert.ok(i > 0, s);
    return i;
  };
  assert.ok(at('data-ad="preorders-ebay"') < at("pokebox.example") && at("pokebox.example") < at("cherry.example") && at("cherry.example") < at("gone.example"));
  assert.match(text(html), /Pre-order open at 2 stores/);
  assert.match(html, /href="\/us\/p\/flowing-fists-booster-box"/);
});

test("a product no store has open says so, and shows no old price", () => {
  const sold = summary(draw([group("Flowing Fists Booster Bundle", "Booster Bundle", [offer("a", 7000, false), offer("b", 6900, false)])]));
  assert.match(sold, /2 stores listed it .*Sold out Details$/);
  assert.doesNotMatch(sold, /\$/);
  const market = summary(draw([group("Flowing Fists Elite Trainer Box", "Elite Trainer Box", [tcg(9000)])]));
  assert.match(market, /No store yet, TCGplayer only/);
  assert.doesNotMatch(market, /\$/, "TCGplayer's price is in its own row, not in the store column");
});

test("from release day the same list is the launch board, and nothing on it still says pre-order", () => {
  const html = draw([group("Flowing Fists Booster Box", "Booster Box", [tcg(15900), offer("cherry", 17000)])], false);
  assert.match(text(html), /In stock at 1 store/);
  assert.doesNotMatch(text(html), /pre-order/i);
});

test("the page asks for an email only after the first prices, and the tiles that repeat the answer stay off a phone", () => {
  const page = readFileSync(new URL("../src/app/[region]/preorders/[set]/page.tsx", import.meta.url), "utf8");
  const body = page.slice(page.indexOf('<div className="page py-8">'));
  const order = ["<h1", "<AnswerLine", "groups={list.lead}", "{signUp}", "groups={list.rest}", "groups={list.gone}", "<PriceAlertForm", "<ReleaseGlance ", "<RevealedCards "].map((s) => body.indexOf(s));
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(order.every((i) => i > 0));
  assert.match(page, /aria-label="Pre-orders at a glance" className="mt-6 hidden max-w-4xl sm:block"/);
  assert.match(body, /before shipping/, "a store's own price: its delivery is not in it");
  assert.match(body, /Pokémon \{set\.name\} \{pre \? "pre-order prices" : "prices"\} in/, "a set that is out has no pre-order prices");
});
