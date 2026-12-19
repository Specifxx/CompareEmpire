// Chase cards on set pages (lib/chase-cards.ts, components/ChaseCards.tsx, DECISIONS.md 2026-11-30).
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { CHASE_MAX_AGE_DAYS, CHASE_PER_SET, chaseFor, chaseOfGroup, groupOfSet, groupTitle, readChase, type ChaseFile } from "../src/lib/chase-cards";
import { ChaseCards } from "../src/components/ChaseCards";
import { PLACEMENTS } from "../src/lib/affiliate";
import { SET_BY_SLUG } from "../src/lib/sets";

(globalThis as unknown as { React: typeof React }).React = React;

const card = (productId: number, name: string, number: string | null, rarity: string | null) => ({
  productId,
  name,
  extendedData: [...(number ? [{ name: "Number", value: number }] : []), ...(rarity ? [{ name: "Rarity", value: rarity }] : [])],
});

test("groups: TCGplayer's code prefix is dropped, a partial name never matches", () => {
  assert.equal(groupTitle("SV08: Surging Sparks"), "surging sparks");
  assert.equal(groupTitle("ME: Ascended Heroes"), "ascended heroes");
  assert.equal(groupTitle("SWSH: Crown Zenith"), "crown zenith");
  assert.equal(groupTitle("Pokemon GO"), "pokemon go");
  const groups = [
    { groupId: 1, name: "SV: Crown Zenith Extra" },
    { groupId: 2, name: "SWSH: Crown Zenith" },
    { groupId: 3, name: "SWSH: Crown Zenith: Galarian Gallery" },
  ];
  assert.equal(groupOfSet(groups, "Crown Zenith")?.groupId, 2);
  assert.equal(groupOfSet(groups, "Zenith"), null);
  // Two groups of one name: ambiguous, so none.
  assert.equal(groupOfSet([{ groupId: 1, name: "SV: Same" }, { groupId: 2, name: "ME: Same" }], "Same"), null);
});

test("chaseOfGroup keeps cards only, dearest first, over the floor, at most CHASE_PER_SET", () => {
  const products = [
    card(1, "Charizard ex", "199/191", "Special Illustration Rare"),
    card(2, "Elite Trainer Box", null, null), // sealed: no number, no rarity
    card(3, "Pikachu", "050/191", "Common"), // under the floor
    card(4, "Umbreon ex", "161/131", "Special Illustration Rare"),
    card(5, "Code Card", "001", "Code Card"),
  ];
  const prices = [
    { productId: 1, marketPrice: 120.5, subTypeName: "Holofoil" },
    { productId: 1, marketPrice: 90, subTypeName: "Reverse Holofoil" },
    { productId: 2, marketPrice: 60, subTypeName: "Normal" },
    { productId: 3, marketPrice: 0.2, subTypeName: "Normal" },
    { productId: 4, marketPrice: 300, subTypeName: "Holofoil" },
    { productId: 5, marketPrice: 40, subTypeName: "Normal" },
  ];
  const out = chaseOfGroup(products, prices);
  assert.deepEqual(out.map((c) => c.id), [4, 1]);
  assert.equal(out[1].v, 12050);
  const many = Array.from({ length: 20 }, (_, i) => card(100 + i, `Card ${i}`, String(i), "Rare"));
  const manyPrices = many.map((p, i) => ({ productId: p.productId, marketPrice: 10 + i, subTypeName: "Normal" }));
  assert.equal(chaseOfGroup(many, manyPrices).length, CHASE_PER_SET);
});

test("chaseFor hides a stale or missing file", () => {
  const day = 86_400_000;
  const now = Date.parse("2026-12-01T00:00:00Z");
  const file: ChaseFile = { generatedAt: "2026-11-30T00:00:00Z", source: "x", sets: { "surging-sparks": [{ id: 1, n: "A", no: "1", r: null, v: 1000 }] } };
  assert.equal(chaseFor("surging-sparks", file, now).length, 1);
  assert.equal(chaseFor("other", file, now).length, 0);
  assert.equal(chaseFor("surging-sparks", file, now + (CHASE_MAX_AGE_DAYS + 1) * day).length, 0);
  assert.equal(chaseFor("surging-sparks", null, now).length, 0);
  // A set carried forward over a failed read keeps its own old day, whatever the file's generatedAt says.
  const carried: ChaseFile = { ...file, generatedAt: "2026-11-30T00:00:00Z", asOf: { "surging-sparks": "2026-11-10T00:00:00Z" } };
  assert.equal(chaseFor("surging-sparks", carried, now).length, 0);
});

test("the committed file only names sets we have, with real cards", () => {
  const f = readChase(path.join(process.cwd(), "data", "cards", "chase.json"));
  assert.ok(f, "data/cards/chase.json exists");
  const slugs = Object.keys(f.sets);
  assert.ok(slugs.length >= 20);
  for (const slug of slugs) {
    assert.ok(SET_BY_SLUG.has(slug), `${slug} is a set`);
    assert.ok(f.sets[slug].length <= CHASE_PER_SET);
    for (const c of f.sets[slug]) assert.ok(c.id > 0 && c.v >= 500 && c.n, `${slug}: ${c.n}`);
  }
});

test("the block: one row a card, links say 'link', both sponsored, no card pages, no price from us", () => {
  const html = renderToStaticMarkup(
    React.createElement(ChaseCards, { setName: "Surging Sparks", region: "us", cards: [{ id: 593355, n: "Pikachu ex", no: "238/191", r: "Special Illustration Rare", v: 20467 }] }),
  );
  assert.match(html, /Surging Sparks chase cards/);
  assert.match(html, /US\$204\.67/);
  // TCGplayer, eBay and (US$20+, owner 2026-12-19) PSA 10 on eBay.
  assert.equal((html.match(/>link</g) ?? []).length, 3);
  assert.equal((html.match(/rel="sponsored/g) ?? []).length, 3);
  assert.match(html, /partner\.tcgplayer\.com/);
  assert.match(html, /ebay\.com\/sch\/i\.html\?_nkw=Pokemon\+Pikachu\+ex/);
  assert.ok(!/href="\/(?:us\/)?card/.test(html), "no card page of our own");
  assert.equal(renderToStaticMarkup(React.createElement(ChaseCards, { setName: "X", region: "us", cards: [] })), "");
});

test("the placements exist, the page renders the block, and no chase url is in the sitemap", () => {
  for (const p of ["set-chase-tcgplayer", "set-chase-ebay"]) assert.ok((PLACEMENTS as readonly string[]).includes(p), p);
  const page = fs.readFileSync(path.join(process.cwd(), "src/app/[region]/sets/[set]/page.tsx"), "utf8");
  assert.match(page, /<ChaseCards /);
  const sitemap = fs.readFileSync(path.join(process.cwd(), "src/app/sitemap.ts"), "utf8");
  assert.ok(!/chase/i.test(sitemap), "chase cards are a block, not pages");
});

test("the chase file is traced into the server functions", () => {
  assert.match(fs.readFileSync(path.join(process.cwd(), "next.config.js"), "utf8"), /\.\/data\/cards\/chase\.json/);
});

test("the product page: the set's five dearest cards under its own placements, with a link to the whole table", () => {
  for (const p of ["product-chase-tcgplayer", "product-chase-ebay"]) assert.ok((PLACEMENTS as readonly string[]).includes(p), p);
  const cards = Array.from({ length: 8 }, (_, i) => ({ id: 593355 + i, n: `Card ${i}`, no: `${i}/191`, r: null, v: 9000 - i * 100 }));
  const html = renderToStaticMarkup(React.createElement(ChaseCards, { on: "product", setName: "Surging Sparks", region: "us", cards, setHref: "/us/sets/surging-sparks#chase-cards" }));
  assert.match(html, /The cards worth pulling from Surging Sparks/);
  assert.equal((html.match(/>link</g) ?? []).length, 15, "three links a row, every card US$20+");
  assert.equal((html.match(/rel="sponsored/g) ?? []).length, 15);
  assert.match(html, /product-chase-tcgplayer/);
  assert.ok(!/set-chase/.test(html), "the set page's placements stay the set page's");
  assert.match(html, /href="\/us\/sets\/surging-sparks#chase-cards"/);
  assert.ok(!/href="\/(?:us\/)?card/.test(html), "no card page of our own");
  const page = fs.readFileSync(path.join(process.cwd(), "src/app/[region]/p/[slug]/page.tsx"), "utf8");
  assert.match(page, /<ChaseCards on="product"/);
  assert.ok(page.indexOf('<ChaseCards on="product"') > page.indexOf('<Section id="prices"'), "below the price table");
});
