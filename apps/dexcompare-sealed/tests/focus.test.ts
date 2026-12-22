// The low-traction cull (lib/focus.ts, owner 2026-11-07): what reaches data/public/, and where a culled URL goes.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readCulled } from "../src/lib/culled";
import { demandSlugs, focusCatalog } from "../src/lib/focus";

const now = new Date("2026-11-07T00:00:00Z");
const P = (id: string, productType: string, setCode: string | null = null) => ({ id, slug: id, productType, setCode });
const O = (productId: string, store: string, market: string, inStock = true) => ({ productId, store, market, inStock });

test("tins, blisters, decks and collections need two in-stock sources in one market", () => {
  const products = [P("tin-two", "Tin"), P("tin-split", "Tin"), P("tin-one", "Tin"), P("deck-none", "Deck")];
  const offers = [O("tin-two", "a", "AU"), O("tin-two", "b", "AU"), O("tin-split", "a", "AU"), O("tin-split", "b", "US"), O("tin-one", "a", "AU")];
  const { keep, culled } = focusCatalog(products, offers, new Set(), now);
  assert.deepEqual([...keep], ["tin-two"]);
  assert.deepEqual(culled, { "tin-split": "tins", "tin-one": "tins", "deck-none": "decks" });
});

test("core products stay with any listing, even sold out; nothing listed at all is culled", () => {
  const products = [P("box-sold-out", "Booster Box"), P("box-never", "Booster Box")];
  const { keep } = focusCatalog(products, [O("box-sold-out", "a", "US", false)], new Set(), now);
  assert.deepEqual([...keep], ["box-sold-out"]);
});

test("search demand and new or upcoming sets override the rule", () => {
  const products = [P("searched-tin", "Tin"), P("new-blister", "Blister", "me6"), P("future-deck", "Deck", "me7")];
  const { keep } = focusCatalog(products, [], new Set(["searched-tin"]), now);
  assert.deepEqual([...keep].sort(), ["future-deck", "new-blister", "searched-tin"]);
});

test("demand is a click or ten impressions on a product page in any region", () => {
  const s = demandSlugs({ "/au/p/a": [1, 1, 5], "/us/p/b": [0, 10, 9], "/uk/p/c": [0, 9, 9], "/au/type/tins": [9, 99, 1] });
  assert.deepEqual([...s].sort(), ["a", "b"]);
});

test("the exporter applies it and the product page 301s a culled slug", () => {
  const ex = fs.readFileSync("scripts/export-public-data.ts", "utf8");
  assert.match(ex, /focusCatalog\(/);
  assert.match(ex, /CULLED_FILE = "culled\.json"/);
  // The pages of the last snapshot and its culled.json are read before either is written over, and what people search an old address
  // for counts for the page it leads to before the cull is decided.
  const order = ["products: readListed(dir), culled: readCulled(dir)", "if (demand.has(slug)) demand.add(to)", "focusCatalog(tables.Product", "movedAway(pages, keep", "files.set(CULLED_FILE"];
  assert.deepEqual(order.map((x) => ex.indexOf(x)), order.map((x) => ex.indexOf(x)).sort((a, b) => a - b));
  assert.ok(order.every((x) => ex.includes(x)));
  const page = fs.readFileSync("src/app/[region]/p/[slug]/page.tsx", "utf8");
  assert.match(page, /culledTarget\(slug, r\.region\)/);
  assert.match(page, /permanentRedirect\(to\)/);
});

test("culled.json: a culled product's type page, a page that joined another product's, and an address never seen", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "culled-"));
  const was = process.env.PUBLIC_DATA_DIR;
  process.env.PUBLIC_DATA_DIR = dir;
  try {
    const entries = { "one-shop-tin": "tins", "odd-thing": "", "zapdos-30c": "p:zapdos:id1", "zapdos-older": "p:zapdos" };
    fs.writeFileSync(path.join(dir, "culled.json"), JSON.stringify(entries));
    const { culledTarget, mergedTarget } = await import("../src/lib/culled");
    assert.deepEqual(readCulled(dir), entries);
    assert.equal(culledTarget("one-shop-tin", "uk"), "/uk/type/tins");
    assert.equal(culledTarget("odd-thing", "uk"), "/uk");
    assert.equal(culledTarget("zapdos-30c", "uk"), null);
    assert.equal(culledTarget("never-seen", "uk"), null);
    assert.equal(culledTarget("constructor", "uk"), null);
    assert.equal(mergedTarget("zapdos-30c"), "zapdos");
    assert.equal(mergedTarget("zapdos-older"), "zapdos");
    assert.equal(mergedTarget("one-shop-tin"), null);
    assert.equal(mergedTarget("never-seen"), null);
  } finally {
    if (was === undefined) delete process.env.PUBLIC_DATA_DIR;
    else process.env.PUBLIC_DATA_DIR = was;
    fs.rmSync(dir, { recursive: true, force: true });
  }
  assert.deepEqual(readCulled(path.join(dir, "gone")), {});
});
