// The browse page's own bar holds every filter, and each covers every product of the region (23 December 2026).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { eraKey, eraOf, erasIn, isEra, isLang, langOf, openView, pctUnder, saveView } from "../src/lib/browse-filters";
import type { ProductCardData } from "../src/lib/data";
import { SERIES_ORDER, SETS } from "../src/lib/sets";

const src = (p: string) => readFileSync(join(process.cwd(), "src", p), "utf8");
const setOf = (series: string) => SETS.find((s) => s.series === series)!.code;

test("an era has one key in the address, a Japanese set shares it, and only the eras the region sells are offered, newest first", () => {
  assert.equal(eraKey("Scarlet & Violet"), "scarlet-violet");
  assert.equal(eraKey("MEGA"), eraKey("Mega Evolution"));
  assert.equal(new Set(SERIES_ORDER.map(eraKey)).size, SERIES_ORDER.length);
  assert.ok(isEra("sun-moon") && !isEra("Sun & Moon") && !isEra(null) && !isEra(""));
  const products = [{ setCode: setOf("XY") }, { setCode: "ja-m6" }, { setCode: "ja-sv8a" }, { setCode: null }, { setCode: "no-such-set" }];
  assert.deepEqual(products.map(eraOf), ["xy", "mega-evolution", "scarlet-violet", "", ""]);
  assert.deepEqual(erasIn(products).map((e) => e.label), ["Mega Evolution", "Scarlet & Violet", "XY"]);
  assert.deepEqual(products.map(langOf), ["en", "ja", "ja", "en", "en"]);
  assert.ok(isLang("ja") && !isLang("Japanese") && !isLang(null));
});

test("a price counts as under the median only where the card says so: three stores, 10% or more", () => {
  const card = (lowestPriceCents: number, medianOpenCents: number, inStockStores: number) => ({ lowestPriceCents, medianOpenCents, inStockStores, listedStores: inStockStores }) as unknown as ProductCardData;
  assert.equal(pctUnder(card(8000, 10000, 5)), 20);
  assert.equal(pctUnder(card(8000, 10000, 2)), null);
  assert.equal(pctUnder(card(9500, 10000, 5)), null);
  assert.equal(pctUnder(card(11000, 10000, 5)), null);
});

test("a saved view opens as it was kept, one from the second bar keeps its era, language and floor, and a broken one opens nothing", () => {
  assert.deepEqual(openView(saveView("type=booster-boxes&price=0-50", 20)), { query: "type=booster-boxes&price=0-50", floor: 20 });
  assert.deepEqual(openView('{"s":"listed","f":{"era":"Scarlet & Violet","lang":"Japanese"},"u":10}'), { query: "era=scarlet-violet&lang=ja", floor: 10 });
  assert.deepEqual(openView('{"s":"listed","f":{},"u":15}'), { query: "", floor: 0 });
  for (const bad of ["", "null", "7", "{"]) assert.equal(openView(bad), null, bad);
});

test("one bar on the browse page: the phone's Filters sheet and the desktop's row offer the same, and no second bar is drawn", () => {
  assert.match(src("components/ProductGrid.tsx"), /\{tiles !== "browse" && <GridControls /);
  const page = src("components/BrowseGrid.tsx");
  for (const part of ["premiumPart", "eraSelect", "langSelect"]) assert.equal(page.match(new RegExp(`\\{${part}\\(`, "g"))?.length, 2, part);
  assert.doesNotMatch(page, />\s*More filters\s*</);
  for (const f of ["era", "lang", "floor"]) assert.match(page, new RegExp(`const any = [^\\n]*\\b${f}\\b`), `${f} loads the whole list`);
  for (const f of ["era", "lang"]) assert.match(page, new RegExp(`p\\.set\\("${f}", ${f}\\)`), `${f} is in the address, so the view can be shared`);
});
