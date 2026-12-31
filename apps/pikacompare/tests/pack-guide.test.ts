// The guide to what a pack costs: only plain products, enough stores, honest division, and every link inside it lands.
import { test } from "node:test";
import assert from "node:assert/strict";
import { ARTICLE_BY_SLUG, ARTICLES } from "../src/lib/articles";
import { catalogue, type Product } from "../src/lib/data";
import { MIN_PACK_STORES, packByBox, packBySet, PACKS_IN } from "../src/lib/pack-prices";
import { packsFor } from "../../dexcompare-sealed/src/lib/packs";

const offers = (cents: number, n = 3) => ({ offers: Array.from({ length: n }, (_, i) => ({ store: `s${i}`, storeName: "S", url: "https://x.example/", cents: cents + i })), cheapest: cents, median: cents, ebay: [] });
const product = (name: string, kind: string, setName: string, cents: number, stores = 3, releaseDate = "2026-11-06") =>
  ({ id: name, slug: name, name, type: "", kind, setCode: "x", setName, releaseDate, image: null, popularity: 1, tcg: null, asins: {}, regions: { us: offers(cents, stores) } }) as unknown as Product;

test("one loose pack per set, cheapest first; blisters, thin stock and old sets are left out", () => {
  const list = packBySet(
    [
      product("B Booster Pack", "pack", "B", 1300),
      product("A Booster Pack", "pack", "A", 499),
      product("A 3 Pack Blister", "pack", "A", 100),
      product("C Booster Pack", "pack", "C", 200, MIN_PACK_STORES - 1),
      product("D Booster Pack", "pack", "D", 200, 9, "2023-01-01"),
    ],
    "us",
  );
  assert.deepEqual(list.map((x) => [x.set, x.cents]), [["A", 499], ["B", 1300]]);
});

test("each box is divided by the packs inside it, for the newest set only", () => {
  const list = packByBox(
    [
      product("A Booster Pack", "pack", "A", 499),
      product("A Booster Bundle", "bundle", "A", 2499),
      product("A Elite Trainer Box", "etb", "A", 5499),
      product("Old Booster Pack", "pack", "Old", 100, 3, "2025-02-01"),
      product("Old Booster Bundle", "bundle", "Old", 100, 3, "2025-02-01"),
      product("Old Booster Box", "box", "Old", 100, 3, "2025-02-01"),
    ],
    "us",
  );
  assert.deepEqual(list.map((x) => [x.kind, x.perPack]), [["bundle", 417], ["pack", 499], ["etb", 611]]);
});

test("the pack counts are DexCompare's own", () => {
  assert.equal(PACKS_IN.bundle, packsFor("booster-bundle", null));
  assert.equal(PACKS_IN["build-battle"], packsFor("build-battle", null));
  assert.equal(PACKS_IN.box, packsFor("booster-box", null));
  const recent = new Set(catalogue().products.filter((p) => p.kind === "etb" && (p.releaseDate ?? "") >= "2025" && / Elite Trainer Box$/.test(p.name) && !/Center/.test(p.name)).map((p) => p.setCode));
  for (const s of recent) assert.equal(packsFor("etb", s), PACKS_IN.etb, s);
});

test("today's data fills the lists in the US, and guide links land", () => {
  const { products } = catalogue();
  assert.ok(packBySet(products, "us").length >= 3 && packByBox(products, "us").length >= 3);
  for (const a of ARTICLES) for (const b of a.blocks) if ("see" in b) assert.ok(ARTICLE_BY_SLUG.has(b.see), b.see);
});

test("title and summary fit a search result", () => {
  const a = ARTICLE_BY_SLUG.get("how-much-is-a-pack-of-pokemon-cards")!;
  assert.ok(a.title.length <= 70 && a.summary.length <= 160, `${a.title.length} ${a.summary.length}`);
});
