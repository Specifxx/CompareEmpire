// The set page's buyer's guide, FAQ and related sets (Bill, 2026-11-30): real data only, every sentence clear of BANNED_COPY.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findBannedCopy } from "../src/lib/copy-rules";
import type { ProductCardData } from "../src/lib/data";
import { faqJsonLd } from "../src/lib/hub-summary";
import { REGIONS } from "../src/lib/regions";
import { goodPrice, isOlderSet, monthsSince, printStatus, relatedSets, setFaq, setGuide, whatsInside } from "../src/lib/set-guide";
import { SETS, SET_BY_SLUG } from "../src/lib/sets";

const NOW = new Date("2026-11-30T00:00:00Z");
const set = (slug: string) => SET_BY_SLUG.get(slug)!;
const card = (type: string, cents: number | null, code: string, open = true, extra: Partial<ProductCardData> = {}): ProductCardData => ({
  slug: `${code}-${type}`,
  name: `${code} ${type}`,
  productType: type,
  setCode: code,
  imageUrl: null,
  lowestPriceCents: cents,
  inStockStores: open ? 3 : 0,
  listedStores: 4,
  marketplaceOpen: false,
  medianOpenCents: open ? Math.round((cents ?? 0) * 1.2) : null,
  releaseDate: null,
  ...extra,
});

test("monthsSince counts whole months and never goes negative", () => {
  assert.equal(monthsSince("2025-11-30", NOW), 12);
  assert.equal(monthsSince("2025-12-01", NOW), 11);
  assert.equal(monthsSince("2027-01-01", NOW), 0);
});

test("printStatus never claims a print run: older sets say what we can see, current and pre-order sets say nothing about running out", () => {
  const old = printStatus(set("surging-sparks"), REGIONS.us, NOW);
  assert.match(old.text, /Older set: released 24 months ago/);
  assert.match(old.text, /cannot see whether it is still being printed/);
  assert.equal(old.link?.href, "/us/out-of-print");
  assert.ok(isOlderSet(set("surging-sparks"), NOW));
  const cur = printStatus(set("pitch-black"), REGIONS.us, NOW);
  assert.match(cur.text, /Current set/);
  assert.equal(cur.link, undefined);
  assert.match(printStatus(set("flowing-fists"), REGIONS.us, NOW).text, /not out yet/);
  for (const s of SETS) assert.equal(findBannedCopy(printStatus(s, REGIONS.au, NOW).text), null, s.slug);
});

test("goodPrice: US against TPCi's list price, elsewhere against the middle price of the stores, never a forecast", () => {
  const us = [card("Booster Box", 14000, "sv8")];
  assert.match(goodPrice(set("surging-sparks"), REGIONS.us, us)!.text, /13% under the \$161\.64 list price: at or under list is a good price/);
  const over = [card("Booster Box", 19000, "sv8")];
  assert.match(goodPrice(set("surging-sparks"), REGIONS.us, over)!.text, /18% over the \$161\.64 list price: worth comparing stores/);
  const au = [card("Booster Box", 20000, "sv8")];
  const g = goodPrice(set("surging-sparks"), REGIONS.au, au)!;
  assert.match(g.text, /middle price across the 3 stores/);
  assert.equal(goodPrice(set("surging-sparks"), REGIONS.au, [card("Booster Box", null, "sv8", false)]), null);
});

test("setGuide: what is in it, the date, retiring soon, the US list price and a good price, each from data", () => {
  const products = [card("Booster Box", 14000, "sv8"), card("Elite Trainer Box", 5500, "sv8")];
  const rows = setGuide(set("surging-sparks"), REGIONS.us, products, NOW);
  assert.deepEqual(rows.map((r) => r.term), ["What is in it", "Released", "Retiring soon?", "List price (RRP)", "A good price to pay"]);
  assert.match(rows[0].detail, /Booster Box \(36 packs\), ETB \(9 packs\)/);
  assert.match(rows[1].detail, /8 November 2024 in English \(24 months ago\)/);
  assert.match(rows[3].detail, /Booster Box \$161\.64, ETB \$49\.99/);
  // Outside the US there is no list price row.
  assert.ok(!setGuide(set("surging-sparks"), REGIONS.au, products, NOW).some((r) => r.term.startsWith("List price")));
  for (const r of rows) assert.equal(findBannedCopy(`${r.term} ${r.detail}`), null, r.term);
});

test("whatsInside leaves out a pack count the product line does not fix", () => {
  assert.equal(whatsInside(set("surging-sparks"), [card("Tin", 2500, "sv8")]), "Tin");
});

test("setFaq: three to five real questions, FAQPage markup that matches them, nothing banned", () => {
  const products = [card("Booster Box", 14000, "sv8"), card("Elite Trainer Box", 5500, "sv8")];
  const us = setFaq(set("surging-sparks"), REGIONS.us, products, NOW);
  assert.equal(us.length, 5);
  assert.match(us[0].q, /cheapest Pokémon Surging Sparks booster box in the US/i);
  assert.ok(us.some((f) => /RRP/.test(f.q)));
  const au = setFaq(set("surging-sparks"), REGIONS.au, products, NOW);
  assert.ok(au.length >= 3 && au.length <= 5);
  assert.ok(au.some((f) => /good price/.test(f.q)));
  assert.ok(!au.some((f) => /RRP/.test(f.q)));
  const ld = faqJsonLd(us);
  assert.equal(ld["@type"], "FAQPage");
  assert.equal(ld.mainEntity.length, us.length);
  for (const f of [...us, ...au]) assert.equal(findBannedCopy(`${f.q} ${f.a}`), null, f.q);
  // Every set in every region: 3 to 5 questions when priced, none invented when not.
  for (const s of SETS) for (const r of Object.values(REGIONS)) {
    const n = setFaq(s, r, [card("Booster Box", 12000, s.code)], NOW).length;
    assert.ok(n >= 3 && n <= 5, `${s.slug}/${r.region}: ${n}`);
  }
});

test("relatedSets: three of the same series, nearest in release date, never the set itself or the skipped ones", () => {
  const s = set("surging-sparks");
  const rel = relatedSets(s, () => true, 3, ["sv7"]);
  assert.equal(rel.length, 3);
  for (const r of rel) {
    assert.equal(r.series, s.series);
    assert.notEqual(r.code, s.code);
    assert.notEqual(r.code, "sv7");
  }
  assert.equal(relatedSets(s, (c) => c === "sv9", 3).length, 1);
});

test("the set page wires the guide, the FAQ, the related sets and the no-price rule", () => {
  const page = readFileSync(new URL("../src/app/[region]/sets/[set]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /setGuide\(s, r, products\)/);
  assert.match(page, /setFaq\(s, r, products\)/);
  assert.match(page, /relatedSets\(/);
  assert.match(page, /seriesHref\(/);
  assert.match(page, /\/out-of-print/);
  assert.match(page, /products\.some\(\(p\) => p\.lowestPriceCents != null\)/);
  // The guide comes before the price table in the page.
  assert.ok(page.indexOf('id="set-guide"') < page.indexOf('<Section id="products"'));
});
