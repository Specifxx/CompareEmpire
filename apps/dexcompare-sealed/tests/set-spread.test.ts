import test from "node:test";
import assert from "node:assert/strict";
import { setSpreadRows } from "../src/lib/set-spread";
import type { ProductCardData } from "../src/lib/data";

const card = (slug: string, lowest: number | null, median: number | null, stores: number): ProductCardData => ({
  slug, name: slug, productType: "Booster Box", setCode: "X", imageUrl: null, lowestPriceCents: lowest,
  inStockStores: stores, listedStores: stores, marketplaceOpen: false, medianOpenCents: median, releaseDate: null,
});

test("spread: needs 2+ stores, a median above the lowest, biggest saving first", () => {
  const rows = setSpreadRows([
    card("a", 10000, 12000, 3), card("b", 10000, 15000, 4), card("c", 10000, 10000, 3),
    card("d", 10000, 20000, 1), card("e", null, 9000, 3), card("f", 9000, null, 3),
  ]);
  assert.deepEqual(rows.map((r) => r.p.slug), ["b", "a"]);
  assert.equal(rows[0].savePct, 33);
  assert.equal(rows[0].saveCents, 5000);
});
test("spread: capped", () => {
  const many = Array.from({ length: 9 }, (_, i) => card(`p${i}`, 1000, 2000 + i, 3));
  assert.equal(setSpreadRows(many).length, 5);
});
