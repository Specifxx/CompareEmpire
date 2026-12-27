// The indexing round (2026-10-25): which pages Google is asked to index, which the sitemap lists, what is a real 404, and the
// one canonical host. Pure functions plus a few source checks on the pages that apply them.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { regionSwitchFollow } from "../src/components/RegionSwitcher";
import { findBannedCopy } from "../src/lib/copy-rules";
import { prevNextSet } from "../src/lib/hub-copy";
import { detailIndexed, HEADLINE_TYPES, MIN_HUB_PRODUCTS, setHubIndexed, INDEXED_DETAIL_REGIONS, listings, MIN_TYPE_INDEX_OPEN, productInSitemap, productNoindex, productTier, SITEMAP_PRODUCTS, storesHubIndexed, typeHubIndexed } from "../src/lib/index-tiers";
import { productFaq, type FaqInput } from "../src/lib/product-faq";
import { dealsThin, movesThin, packsThin } from "../src/lib/section-thin";
import { SETS } from "../src/lib/sets";
import { normaliseOrigin } from "../src/lib/site";
import { storesInMarket } from "../src/lib/stores";
import { regionSitemap, staticSitemap } from "../src/lib/sitemap";
import { REGIONS } from "../src/lib/regions";

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");
const stat = (inStockStores: number, listedStores: number, marketplaceOpen = false) => ({ inStockStores, listedStores, marketplaceOpen });

test("product tiers: strong, middle, thin, from the import's counts (2026-11-07: three listings to index)", () => {
  assert.equal(listings(stat(0, 1, true)), 2, "a store and the marketplace are two listings");
  // thin: fewer than three listings (0–2 stores)
  assert.equal(productTier(stat(1, 1), "Tin"), "thin");
  assert.equal(productTier(stat(2, 2), "Tin"), "thin", "two stores is a shelf, not a comparison");
  assert.equal(productTier(stat(0, 0, true), "Booster Box"), "thin", "TCGplayer alone");
  assert.equal(productTier(stat(0, 1, true), "Elite Trainer Box"), "thin");
  // strong: three in stock, or a headline product five stores list
  assert.equal(productTier(stat(3, 3), "Tin"), "strong");
  assert.equal(productTier(stat(0, 5), "Booster Box"), "strong", "a headline product listed by five stores, sold out");
  // middle: indexable, out of the sitemap
  assert.equal(productTier(stat(2, 3), "Blister"), "middle");
  assert.equal(productTier(stat(0, 4), "Booster Box"), "middle");
  assert.equal(productTier(stat(1, 2, true), "Collection"), "middle", "two stores and TCGplayer");
  for (const t of HEADLINE_TYPES) assert.equal(productTier(stat(0, 5), t), "strong", t);

  assert.equal(productNoindex(null, "Tin"), true, "no stats row here");
  assert.equal(productNoindex(stat(2, 2), "Tin"), true);
  assert.equal(productNoindex(stat(0, 3), "Tin"), false, "middle stays indexable");
  assert.equal(productInSitemap(stat(0, 3), "Tin"), false, "…but out of the sitemap");
  assert.equal(productInSitemap(stat(3, 3), "Tin"), true);
});

test("the product page's robots tag and hreflang set follow productNoindex and the indexed regions", () => {
  const page = src("app/[region]/p/[slug]/page.tsx");
  assert.match(page, /const forGoogle = detailIndexed\(r\.region\) && productInGoogleCore\(r\.region, p, loaded\.here\);/);
  assert.match(page, /const noindex = !forGoogle \|\| productNoindex\(loaded\.here, p\.productType\);/);
  assert.match(page, /return detailIndexed\(x\.region\) && !productNoindex\(p\.stats\.find\(\(st\) => st\.market === x\.market\), p\.productType\);/);
});

test("a page held back for Google's sake tells Googlebot alone; a thin page tells every engine (2026-12-22)", async () => {
  const { pageMeta } = await import("../src/lib/seo");
  const page = { title: "t", description: "d", path: "/us/p/x" };
  const hidden = { index: false, follow: true };
  assert.deepEqual(pageMeta({ ...page, noindex: "google" }).robots, { index: true, follow: true, googleBot: hidden });
  assert.deepEqual(pageMeta({ ...page, noindex: true }).robots, hidden);
  // No key at all when the page is open: `robots: undefined` would drop the layout's large-image tag.
  assert.equal("robots" in pageMeta({ ...page, noindex: false }), false);
  assert.equal("robots" in pageMeta(page), false);
  assert.match(src("app/[region]/p/[slug]/page.tsx"), /noindex: productNoindex\(loaded\.here, p\.productType\) \? true : forGoogle \? false : "google",/);
});

test("NZ, SG and EU: product, guide and tool pages noindex and out of the sitemap; their hubs stay (2026-11-08)", () => {
  assert.deepEqual([...INDEXED_DETAIL_REGIONS], ["us", "au", "uk", "ca"]);
  for (const r of ["nz", "sg", "eu"]) assert.equal(detailIndexed(r), false, r);
  for (const m of ["NZ", "SG", "EU"]) assert.equal(SITEMAP_PRODUCTS[m], 0, m);
  const guide = src("app/[region]/guides/[slug]/page.tsx");
  assert.match(guide, /noindex: !guideIndexed\(r\.region, g\) && !home && \(g\.ranked \? "google" : true\)/, "a ranked guide is each country's own list: held back from Google alone (2026-12-23)");
  assert.match(guide, /\.filter\(\(x\) => guideIndexed\(x, g\)\)/, "guide hreflang names indexed regions only");
  // Tools are narrower still since 2026-11-24 (TOOL_INDEX_REGIONS, tests/tools.test.ts), always inside the indexed regions.
  const tool = src("app/[region]/tools/[tool]/page.tsx");
  assert.match(tool, /noindex: !toolIndexed\(r\.region, t\)/);
  assert.match(tool, /\.filter\(\(x\) => toolIndexed\(x, t\)\)/, "tool hreflang names indexed regions only");
  const urls = new Set(staticSitemap({}).map((e) => e.url));
  for (const r of ["nz", "sg", "eu"]) {
    assert.ok(urls.has(`https://dexcompare.io/${r}`), `${r} home stays`);
    assert.ok(![...urls].some((u) => u.startsWith(`https://dexcompare.io/${r}/guides/`) || u.startsWith(`https://dexcompare.io/${r}/tools/`)), r);
  }
});

test("the sitemap: strong products only (capped per region); sets and types from three comparable products", () => {
  const route = src("app/sitemap.ts");
  assert.match(route, /sitemapProductSlugs\(market, rows\.map/);
  assert.equal((route.match(/HAVING COUNT\(\*\) >= \$\{MIN_HUB_PRODUCTS\}/g) ?? []).length, 2);
  assert.match(route, /c >= MIN_HUB_PRODUCTS/);
  // regionSitemap itself lists what it is given
  const urls = regionSitemap(REGIONS.uk, { typeLabels: [], setCodes: [], productSlugs: ["a"], lastmod: null }).map((e) => e.url);
  assert.deepEqual(urls, ["https://dexcompare.io/uk/p/a"]);
});

test("thin section pages: noindex by the same rule the sitemap leaves them out by", () => {
  assert.equal(dealsThin(5, 5), true);
  assert.equal(dealsThin(6, 0), false);
  assert.equal(dealsThin(0, 6), false);
  assert.equal(packsThin(2), true);
  assert.equal(packsThin(3), false);
  assert.equal(movesThin(2), true);
  assert.equal(movesThin(3), false);
  assert.match(src("app/[region]/deals/page.tsx"), /noindex: dealsThin\(deals\.length, leaders\.top10\.length\)/);
  assert.match(src("app/[region]/cheapest-packs/page.tsx"), /noindex: packsThin\(leaders\.top10\.length\)/);
  assert.match(src("app/[region]/price-moves/page.tsx"), /noindex: movesThin\(data\.up\.length \+ data\.down\.length\)/);
  const all = staticSitemap({}, undefined, "2026-10-25").map((e) => e.url);
  const some = staticSitemap({}, undefined, "2026-10-25", { uk: ["/price-moves", "/deals"], eu: ["/cheapest-packs"] }).map((e) => e.url);
  const gone = all.filter((u) => !some.includes(u));
  assert.deepEqual(gone.sort(), ["https://dexcompare.io/eu/cheapest-packs", "https://dexcompare.io/uk/deals", "https://dexcompare.io/uk/price-moves"]);
});

test("empty set and type pages lead to the region's list, never an empty 200 (a 404 until 2026-12-22)", () => {
  const set = src("app/[region]/sets/[set]/page.tsx");
  assert.equal((set.match(/lowestPriceCents != null\)\) redirect\(`\/\$\{r\.region\}\/sets`\);/g) ?? []).length, 2, "generateMetadata and the page");
  assert.doesNotMatch(set, /noindex: products\.length === 0/);
  const type = src("app/[region]/type/[type]/page.tsx");
  assert.equal((type.match(/if \(!total\) redirect\(`\/\$\{r\.region\}\/sealed`\);/g) ?? []).length, 2);
  assert.match(type, /listedTypes\.has\(x\.label\)/, "the type row links only types listed here");
});

test("prevNextSet skips sets the region lists nothing of", () => {
  const i = 5;
  const code = SETS[i].code;
  assert.equal(prevNextSet(code).prev?.code, SETS[i + 1].code);
  const skip = new Set([SETS[i + 1].code, SETS[i - 1].code]);
  const { prev, next } = prevNextSet(code, (c) => !skip.has(c));
  assert.equal(prev?.code, SETS[i + 2].code);
  assert.equal(next?.code, SETS[i - 2].code);
  assert.deepEqual(prevNextSet(code, () => false), { prev: null, next: null });
});

test("the region switcher follows links to pages every region has, nofollow to the rest", () => {
  assert.equal(regionSwitchFollow("/au", "au"), true);
  assert.equal(regionSwitchFollow("/au/deals", "au"), true);
  assert.equal(regionSwitchFollow("/au/p/some-box", "au"), false);
  assert.equal(regionSwitchFollow("/au/sets/pitch-black", "au"), false);
  assert.equal(regionSwitchFollow("/about", null), true, "no region: the links go to region homes");
  // A US-only section: followed to the US copy, nofollow to the other regions' homes.
  assert.equal(regionSwitchFollow("/us/missed-the-drawing", "us", "au"), false);
  assert.equal(regionSwitchFollow("/us/in-stock-at-msrp", "us", "uk"), false);
  assert.equal(regionSwitchFollow("/au/in-stock-at-msrp", "au", "us"), true);
  assert.equal(regionSwitchFollow("/us/deals", "us", "au"), true);
  // A soft page (no region of its own, showing the visitor's) judges its links as a page with no region.
  assert.match(src("components/RegionSwitcher.tsx"), /rel=\{r\.region !== region && !regionSwitchFollow\(pathname, soft \? null : region, r\.region\) \? "nofollow" : undefined\}/);
  assert.match(src("components/MobileMenu.tsx"), /const from = soft \? null : region;[\s\S]*rel=\{!on && !regionSwitchFollow\(pathname, from, r\.region\) \? "nofollow" : undefined\}/);
});

test("one canonical host: any old host (dexcompare.app, either www) in NEXT_PUBLIC_SITE_URL still means dexcompare.io", () => {
  assert.equal(normaliseOrigin("https://dexcompare.app"), "https://dexcompare.io");
  assert.equal(normaliseOrigin("https://www.dexcompare.io/"), "https://dexcompare.io");
  assert.equal(normaliseOrigin("https://dexcompare.io"), "https://dexcompare.io");
  assert.equal(normaliseOrigin("http://dexcompare.app/"), "https://dexcompare.io");
  assert.equal(normaliseOrigin("https://www.dexcompare.app/au"), "https://dexcompare.io");
  assert.equal(normaliseOrigin("https://preview.example.com/"), "https://preview.example.com", "another host is left alone");
  assert.equal(normaliseOrigin("not a url"), null);
});

const base: FaqInput = {
  heading: "Pokémon Test Elite Trainer Box",
  market: "AU",
  inName: "Australia",
  adjective: "Australian",
  preorder: false,
  here: stat(3, 8),
  cheapest: { cents: 7995, storeName: "Shop A", marketplace: false },
  packs: 9,
  history: [],
  elsewhere: [
    { name: "United States", market: "US", inStockStores: 4, marketplaceOpen: true, lowestPriceCents: 4999 },
    { name: "Canada", market: "CA", inStockStores: 0, marketplaceOpen: false, lowestPriceCents: null },
  ],
};

test("product FAQ: answers from the page's data only, none without data, nothing banned", () => {
  const faq = productFaq(base);
  assert.deepEqual(
    faq.map((f) => f.q),
    ["Is Pokémon Test Elite Trainer Box in stock in Australia?", "How much is Pokémon Test Elite Trainer Box per booster pack?", "How much is Pokémon Test Elite Trainer Box in other regions?"],
    "no history question under MIN_DAYS of prices",
  );
  assert.match(faq[0].a, /^Yes: 3 of the 8 Australian stores we track that list it have it in stock at our latest check, the cheapest at A\$79\.95 at Shop A\./);
  assert.match(faq[1].a, /9 booster packs.*A\$8\.88 a pack/);
  assert.match(faq[2].a, /United States \$49\.99 \(in stock at 4 stores\)/);
  assert.match(faq[2].a, /Sold out at the stores we track in Canada\./);

  const days = Array.from({ length: 10 }, (_, i) => ({ day: 20380 + i, cents: i === 4 ? null : 8000 - i * 10, stores: i === 4 ? 0 : 3 }));
  const withHistory = productFaq({ ...base, history: days });
  const h = withHistory.find((f) => /cost recently/.test(f.q))!;
  assert.match(h.a, /over the last 10 days.*ranged from A\$79\.10 .* to A\$80\.00 .*median of/);
  assert.match(h.a, /On 1 day no store had it in stock\./);

  const sold = productFaq({ ...base, here: stat(0, 2), cheapest: null, elsewhere: [] });
  assert.equal(sold.length, 1);
  assert.match(sold[0].a, /^Not at our latest check: all 2 Australian stores that list it are sold out\./);
  assert.equal(productFaq({ ...base, here: null, cheapest: null, packs: null, elsewhere: [] }).length, 0);
  // One number of stores on a page: its first line and table said "89 of 123", its first answer "89 of the 117" (22 Dec 2026).
  assert.match(src("app/[region]/p/[slug]/page.tsx"), /here: loaded\.here && \{ \.\.\.loaded\.here, inStockStores: openStores, listedStores: stores\.length \}/);

  for (const f of [...withHistory, ...sold, ...productFaq({ ...base, preorder: true })]) {
    assert.equal(findBannedCopy(`${f.q} ${f.a}`), null, f.a);
  }
});

test("product FAQ: the buyer's next questions (good time to buy, best value), facts only", () => {
  const days = Array.from({ length: 10 }, (_, i) => ({ day: 20380 + i, cents: 9000 + i * 10, stores: 3 }));
  const faq = productFaq({ ...base, history: days, setName: "Test Set", value: { text: "At A$8.88 a pack this is the cheapest way to buy Test Set packs in Australia today (booster box A$9.10 a pack)" } });
  const good = faq.find((f) => /good time to buy/.test(f.q))!;
  assert.match(good.a, /A\$79\.95 at Shop A, is 12% below the median of our daily snapshots over the last 10 days \(A\$90\.45\) and the lowest price in those snapshots\./);
  assert.match(good.a, /do not predict the next price/);
  const val = faq.find((f) => /best value/.test(f.q))!;
  assert.equal(val.q, "Is Pokémon Test Elite Trainer Box the best value way to buy Test Set packs?");
  assert.match(val.a, /^Yes, today: at A\$8\.88 a pack/);
  const not = productFaq({ ...base, setName: "Test Set", value: { text: "The booster box is cheaper per pack today: A$7.00 a pack", href: "/au/p/x" } });
  assert.match(not.find((f) => /best value/.test(f.q))!.a, /^Not today: the booster box is cheaper/);
  assert.equal(productFaq({ ...base, history: days, cheapest: { ...base.cheapest!, marketplace: true } }).some((f) => /good time/.test(f.q)), false, "never on a marketplace price");
  assert.equal(productFaq({ ...base }).some((f) => /good time/.test(f.q)), false, "never without MIN_DAYS of snapshots");
  for (const f of faq) assert.equal(findBannedCopy(`${f.q} ${f.a}`), null, f.a);
});

test("internal links: every listed set from the region home, set-less strong products from their type page", () => {
  const home = src("app/[region]/page.tsx");
  assert.match(home, /<SetIndex r=\{r\} counts=\{setCounts\} types=\{listedTypes\} \/>/);
  const idx = src("components/SetIndex.tsx");
  assert.match(idx, /if \(!n\) continue;/, "only sets listed here (an empty set page is a 404)");
  assert.match(idx, /PRODUCT_TYPES\.filter\(\(t\) => types\.has\(t\.label\)\)/, "only types listed here");
  assert.match(src("content/guides/kit.tsx"), /!listed \|\| listed\.includes\(s\.code\)/, "a guide's set chip links only a set listed here");
  const type = src("app/[region]/type/[type]/page.tsx");
  assert.match(type, /typeIndexRows\(r\.market, t\.label\)/);
  assert.match(type, /indexAll\.filter\(\(x\) => !shown\.has\(x\.slug\)\)/);
  const hub = src("lib/hub-data.ts");
  assert.match(hub, /p\.setCode == null/);
  assert.match(hub, /\.filter\(\(r\) => productInSitemap\(r, label\)\)/, "strong products only");
});

test("type hubs: indexed only with ten open products in the market; the page, its hreflang and the sitemap follow one rule (2026-11-25)", () => {
  assert.equal(MIN_TYPE_INDEX_OPEN, 10);
  assert.equal(typeHubIndexed(9), false); // /nz/type/booster-box-cases (9 open, position 71)
  assert.equal(typeHubIndexed(3), false); // /eu/type/booster-box-cases
  assert.equal(typeHubIndexed(0), false); // /nz/type/booster-bundle-cases
  assert.equal(typeHubIndexed(10), true);
  assert.equal(typeHubIndexed(31), true); // /us/type/booster-box-cases keeps its index
  const page = src("app/[region]/type/[type]/page.tsx");
  assert.match(page, /const indexed = typeHubIndexed\(d\.openCount\)/);
  assert.match(page, /noindex: !indexed/);
  assert.match(page, /alternates: indexed \? regionAlternates\(r\.region, `\/type\/\$\{t\.slug\}`, regions\) : undefined/);
  assert.match(page, /typeIndexedMarkets\(t\.label\)/);
  const sitemap = src("app/sitemap.ts");
  assert.match(sitemap, /typeHubIndexed\(open\.get\(k\) \?\? 0\)/);
  assert.match(sitemap, />= \$\{MIN_TYPE_INDEX_OPEN\}/);
  assert.match(src("lib/hub-data.ts"), /filter\(\(r\) => typeHubIndexed\(Number\(r\.open\)\)\)/);
});

test("store directories: indexed only where 50+ stores are listed (2026-11-30: /nz/stores pos 73.6, 202 impressions, no click)", () => {
  assert.equal(storesHubIndexed(49), false);
  assert.equal(storesHubIndexed(50), true);
  const indexed = Object.values(REGIONS).filter((r) => storesHubIndexed(storesInMarket(r.market).length)).map((r) => r.region);
  assert.ok(!indexed.includes("nz") && !indexed.includes("sg"), "the short NZ and SG directories are noindex");
  assert.ok(["us", "au", "uk", "ca", "eu"].every((r) => indexed.includes(r as never)), "every larger directory stays indexed");
  const map = staticSitemap({}).map((e) => e.url);
  assert.ok(!map.some((u) => u.endsWith("/nz/stores") || u.endsWith("/sg/stores")), "noindex directories leave the sitemap");
  assert.ok(map.some((u) => u.endsWith("/us/stores")), "the US directory stays listed");
  const page = src("app/[region]/stores/page.tsx");
  assert.match(page, /noindex: !indexed/);
});

test("set pages: indexed only with three comparable products in the market; the page follows the sitemap's own rule (2026-12-03)", () => {
  assert.equal(MIN_HUB_PRODUCTS, 3);
  assert.equal(setHubIndexed(2), false);
  assert.equal(setHubIndexed(0), false);
  assert.equal(setHubIndexed(3), true);
  const page = src("app/[region]/sets/[set]/page.tsx");
  assert.match(page, /const indexed = indexedMarkets\.includes\(r\.market\)/);
  assert.match(page, /noindex: !indexed/);
  assert.match(page, /alternates: indexed \? regionAlternates\(r\.region, `\/sets\/\$\{s\.slug\}`, regions\) : undefined/);
  assert.match(src("lib/hub-data.ts"), /filter\(\(r\) => setHubIndexed\(Number\(r\.products\)\)\)/);
});

test("a region is indexable from two stores (the UAE test, 2026-12-03)", async () => {
  const { regionIndexed } = await import("../src/lib/index-tiers");
  assert.equal(regionIndexed(0), false);
  assert.equal(regionIndexed(1), false);
  assert.equal(regionIndexed(2), true);
});
