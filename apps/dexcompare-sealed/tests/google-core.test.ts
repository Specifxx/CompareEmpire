import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { CORE_PRODUCTS, CORE_SECTIONS, CORE_TYPES, pathInGoogleCore, productInGoogleCore } from "../src/lib/google-core";
import { pageMeta } from "../src/lib/seo";
import { PRODUCT_TYPES } from "../src/lib/sealed-title";
import { SETS } from "../src/lib/sets";
import { SITE_URL } from "../src/lib/site";
import { googleSitemap, staticSitemap } from "../src/lib/sitemap";

const DAY = "2026-12-27";
const strong = { inStockStores: 40, listedStores: 60, marketplaceOpen: true };

test("Google is shown the US site's own pages, four homes and Australia's guides about Australia", () => {
  for (const p of ["/", "/about", "/price-report", "/us", "/au", "/uk", "/ca", "/us/sets", "/us/sets/delta-reign", "/us/type/booster-boxes", "/us/guides/pokemon-chaos-rising-vs-perfect-order", "/us/tools/value-checker", "/us/preorders/flowing-fists", "/au/guides/where-to-buy-pokemon-cards-australia"])
    assert.equal(pathInGoogleCore(p, DAY), true, p);
  for (const p of ["/eu", "/nz", "/sg", "/au/sets", "/ca/p/x", "/uk/guides/pokemon-tcg-msrp", "/us/sets/lost-origin", "/us/type/tins", "/us/stores", "/us/stores/x", "/us/sealed/page/2", "/us/pokemon/mewtwo", "/us/charts/2026-12-20", "/us/merch", "/us/daily", "/us/guides/where-to-buy-pokemon-cards-australia"])
    assert.equal(pathInGoogleCore(p, DAY), false, p);
});

test("a product: the US page of a current set's box, ETB, bundle or UPC that enough shops list", () => {
  const box = { productType: "Booster Box", setCode: SETS.find((s) => s.slug === "delta-reign")!.code };
  assert.equal(productInGoogleCore("us", box, strong, DAY), true);
  assert.equal(productInGoogleCore("au", box, strong, DAY), false);
  assert.equal(productInGoogleCore("us", { ...box, productType: "Tin" }, strong, DAY), false);
  assert.equal(productInGoogleCore("us", { ...box, setCode: SETS.find((s) => s.slug === "lost-origin")!.code }, strong, DAY), false);
  assert.equal(productInGoogleCore("us", { ...box, setCode: null }, strong, DAY), false);
  assert.equal(productInGoogleCore("us", box, { inStockStores: 0, listedStores: 1, marketplaceOpen: false }, DAY), false);
  assert.equal(productInGoogleCore("us", box, null, DAY), false);
});

test("a few products people search for by name are in without a set, and only while enough shops list them (2026-12-30)", () => {
  const p = { slug: CORE_PRODUCTS[0], productType: "Collection", setCode: null };
  assert.ok(CORE_PRODUCTS.length <= 6, "a handful, never a back door for the long tail");
  assert.equal(productInGoogleCore("us", p, strong, DAY), true);
  assert.equal(productInGoogleCore("au", p, strong, DAY), false);
  assert.equal(productInGoogleCore("us", p, { inStockStores: 1, listedStores: 4, marketplaceOpen: true }, DAY), false);
  assert.equal(productInGoogleCore("us", { ...p, slug: "some-other-collection" }, strong, DAY), false);
  const slugs = new Set((JSON.parse(readFileSync("data/public/products.json", "utf8")) as { slug: string }[]).map((x) => x.slug));
  for (const s of CORE_PRODUCTS) assert.ok(slugs.has(s), `${s} is a product of ours`);
});

test("a page outside the core is hidden from Google ALONE: Bing, ChatGPT and Brave still index it", () => {
  const m = pageMeta({ title: "t", description: "d", path: "/au/sets" });
  assert.deepEqual(m.robots, { index: true, follow: true, googleBot: "none" });
  assert.equal("robots" in pageMeta({ title: "t", description: "d", path: "/us/sets" }), false);
  // hidden from everyone stays hidden from everyone
  assert.deepEqual(pageMeta({ title: "t", description: "d", path: "/au/sets", noindex: true }).robots, { index: false, follow: true });
  // a copy that already names another page as the canonical one says nothing else
  assert.equal("robots" in pageMeta({ title: "t", description: "d", path: "/au/guides/x", alternates: { canonical: `${SITE_URL}/us/guides/x` } }), false);
});

test("Google's sitemap is the core of the full list, every core product in it, and nothing its page hides", () => {
  const full = [...staticSitemap({}, undefined, DAY), { url: `${SITE_URL}/us/p/tin`, priority: 0.7 }, { url: `${SITE_URL}/us/p/a`, priority: 0.7, lastModified: new Date(0) }];
  const google = googleSitemap(full, ["/us/p/a", "/us/p/b"], DAY);
  const paths = google.map((e) => e.url.slice(SITE_URL.length) || "/");
  assert.ok(paths.includes("/") && paths.includes("/price-report") && paths.includes("/us/guides"));
  assert.deepEqual(paths.filter((p) => p.includes("/p/")).sort(), ["/us/p/a", "/us/p/b"]);
  assert.ok(google.find((e) => e.url.endsWith("/us/p/a"))!.lastModified, "keeps its date");
  for (const p of paths) assert.ok(pathInGoogleCore(p, DAY), p);
  assert.ok(google.length < 130, `${google.length} addresses before sets and products`);
  assert.equal(new Set(paths).size, paths.length);
});

test("every name in the rule is a real page", () => {
  for (const t of CORE_TYPES) assert.ok(PRODUCT_TYPES.some((x) => x.slug === t), t);
  assert.ok(CORE_SECTIONS.includes(""));
});

test("the Google-only tag never spells out noindex: Brave (Claude's search) drops a page whose <head> holds the word", () => {
  const files = ["src/lib/seo.ts"];
  for (const f of files) {
    const code = readFileSync(f, "utf8").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*)/.test(l)).join("\n");
    assert.match(code, /googleBot: "none"/, f);
    assert.doesNotMatch(code, /googleBot: \{ index: false|name="googlebot" content="noindex/, f);
  }
});
