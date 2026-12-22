// No dead ends (2026-12-22, lib/nearest-page.ts): a product no store in the region lists, a dropped or half-remembered product address,
// an empty set or type, a store or guide under the wrong region. Each was a 404; each now goes to the nearest page with prices.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

process.env.PUBLIC_DATA_MODE = "files";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const lib = () => import("../src/lib/nearest-page");

test("a product not listed here goes to its set, else its type, else every sealed product, always in the same region", async () => {
  const { nearestPage } = await lib();
  const here = { sets: new Set(["sv8pt5"]), types: new Set(["Tin", "Japanese Booster Box"]) };
  assert.equal(nearestPage("uk", { setCode: "sv8pt5", productType: "Tin" }, here), "/uk/sets/prismatic-evolutions");
  assert.equal(nearestPage("uk", { setCode: "swsh7", productType: "Tin" }, here), "/uk/type/tins", "a set with nothing priced here has no page");
  assert.equal(nearestPage("ae", { setCode: null, productType: "Tin" }, here), "/ae/type/tins");
  assert.equal(nearestPage("ae", { setCode: "ja-sv8a", productType: "Japanese Booster Box" }, here), "/ae/type/japanese-booster-boxes");
  assert.equal(nearestPage("ae", { setCode: "swsh7", productType: "Booster Box" }, here), "/ae/sealed");
});

test("an address the catalogue does not know goes to the product its words name", async () => {
  const { pageForUnknownProduct } = await lib();
  const { identifyAny, isIdentity } = await import("../src/lib/sealed-title");
  const { REGIONS } = await import("../src/lib/regions");
  const read = <T>(f: string) => JSON.parse(readFileSync(`data/public/${f}`, "utf8")) as T;
  const products = read<{ id: string; slug: string; groupKey: string }[]>("products.json");
  const slugs = new Set(products.map((p) => p.slug));
  const us = new Set(read<{ productId: string; market: string }[]>("product-stats.json").filter((s) => s.market === "US").map((s) => s.productId));
  let tried = 0;
  for (const p of products) {
    const asked = `pokemon-tcg-${p.slug}`;
    const id = identifyAny(asked.replace(/-/g, " "), { strict: false });
    if (!us.has(p.id) || slugs.has(asked) || !isIdentity(id) || id.groupKey !== p.groupKey) continue;
    assert.equal(await pageForUnknownProduct(asked, REGIONS.us), `/us/p/${p.slug}`);
    if (++tried === 25) break;
  }
  assert.equal(tried, 25);
  // Words the title rules refuse still name a set; words that name nothing are a 404.
  const half = await pageForUnknownProduct("phantasmal-flames-half-booster-box", REGIONS.us);
  assert.ok(half === "/us/sets/phantasmal-flames" || half === "/us/sealed", String(half));
  assert.equal(await pageForUnknownProduct("this-page-does-not-exist-xyz", REGIONS.us), null);
  assert.equal(await pageForUnknownProduct("one-piece-op09-booster-box", REGIONS.us), null, "another game's product");
});

test("the pages: a 307 to a page that exists, and a 404 only for an address that names nothing", () => {
  const product = src("app/[region]/p/[slug]/page.tsx");
  const load = product.slice(product.indexOf("async function load("), product.indexOf("type Loaded"));
  const order = ["mergedTarget(slug)", "culledTarget(slug", "await pageForUnknownProduct(slug, r)", "redirect(near)", "notFound()", "redirect(nearestPage(r.region, p, await pagesHere(r.market)))"];
  assert.deepEqual(order.map((x) => load.indexOf(x)).sort((a, b) => a - b), order.map((x) => load.indexOf(x)), "in this order");
  assert.ok(order.every((x) => load.includes(x)));
  // A 301 stays in a browser after the product is listed here again.
  assert.doesNotMatch(load, /permanentRedirect\(near/);

  const store = src("app/[region]/stores/[store]/StoreListing.tsx");
  assert.match(store, /if \(own\.region !== r\.region\) permanentRedirect\(`\/\$\{own\.region\}\/stores\/\$\{s\.key\}`\);/);
  assert.match(store, /if \(page > 1 && !offers\.length\) redirect\(base\);/);
  assert.match(src("app/[region]/sealed/Browse.tsx"), /PAGE_SIZE\)\) redirect\(base\);/);
  assert.match(src("app/[region]/guides/[slug]/page.tsx"), /if \(!g && GUIDE_BY_SLUG\.has\(params\.slug\)\) redirect\(`\/\$\{r\.region\}\/guides`\);/);
});
