import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { REGION_LIST, REGIONS } from "../src/lib/regions";
import { regionOfSitemapId, regionSitemap, SITEMAP_IDS, SITEMAP_STORE_PAGES, sitemapChanges, sitemapIdOf, STATIC_SITEMAP_ID, staticSitemap } from "../src/lib/sitemap";
import { SITEMAP_PRODUCTS, sitemapProductSlugs, storesHubIndexed } from "../src/lib/index-tiers";
import { SITE_URL } from "../src/lib/site";
import { STORES, storesInMarket } from "../src/lib/stores";
import { guideHome, GUIDES, guideRegions } from "../src/content/guides";
import { COUNTRY_GUIDE } from "../src/content/guides/country-prices";

const onSite = (entries: { url: string }[]) => {
  for (const e of entries) {
    assert.ok(e.url === SITE_URL || e.url.startsWith(`${SITE_URL}/`), `not on SITE_URL: ${e.url}`);
    assert.ok(!e.url.includes("dexcompare.com"), e.url);
    assert.ok(!/\/\/[^/]+\/.*\/\//.test(e.url), `double slash: ${e.url}`);
  }
};

test("SITE_URL has no trailing slash and defaults to dexcompare.io (since 2026-11-17)", () => {
  assert.ok(!SITE_URL.endsWith("/"));
  if (!process.env.NEXT_PUBLIC_SITE_URL) assert.equal(SITE_URL, "https://dexcompare.io");
});

test("sitemap ids: 0 = static, 1..9 = REGION_LIST order", () => {
  assert.deepEqual(
    SITEMAP_IDS.map((s) => s.id),
    [0, 1, 2, 3, 4, 5, 6, 7, 8, 9],
  );
  assert.equal(STATIC_SITEMAP_ID, 0);
  assert.equal(sitemapIdOf("au"), 1);
  assert.equal(sitemapIdOf("us"), 2);
  assert.equal(regionOfSitemapId(3)?.region, "uk");
  assert.equal(regionOfSitemapId(0), null);
  assert.equal(regionOfSitemapId(10), null);
  for (const r of REGION_LIST) assert.equal(regionOfSitemapId(sitemapIdOf(r.region))?.region, r.region);
});

test("static sitemap: root, trust pages, every region's landing pages, every store; all on SITE_URL", () => {
  const when = new Date("2026-09-25T07:54:42Z");
  const entries = staticSitemap({ AU: when });
  onSite(entries);
  const urls = new Set(entries.map((e) => e.url));
  for (const p of ["", "/about", "/terms", "/privacy", "/contact"]) assert.ok(urls.has(`${SITE_URL}${p}`), p);
  for (const r of REGION_LIST.filter((x) => !["ae", "kr"].includes(x.region))) for (const p of ["", "/sealed", "/compare-pokemon-card-prices", "/sets", "/releases", "/deals", "/cheapest-packs", "/this-week", "/guides"]) assert.ok(urls.has(`${SITE_URL}/${r.region}${p}`), `${r.region}${p}`);
  const entryAt = (p: string) => entries.find((e) => e.url === `${SITE_URL}${p}`)!;
  assert.deepEqual([entryAt("/au/compare-pokemon-card-prices").changeFrequency, entryAt("/au/compare-pokemon-card-prices").priority], ["daily", 0.8]);
  const at = (p: string) => entries.find((e) => e.url === `${SITE_URL}${p}`)!;
  assert.deepEqual([at("/au/deals").changeFrequency, at("/au/deals").priority, at("/au/deals").lastModified], ["daily", 0.7, when]);
  assert.deepEqual([at("/au/cheapest-packs").changeFrequency, at("/au/cheapest-packs").priority], ["daily", 0.6]);
  assert.deepEqual([at("/au/this-week").changeFrequency, at("/au/this-week").priority], ["daily", 0.5]);
  assert.deepEqual([at("/au/guides").changeFrequency, at("/au/guides").priority, at("/au/guides").lastModified], ["weekly", 0.5, undefined], "an editorial index: no import-time lastmod");
  for (const s of STORES) assert.ok(!urls.has(`${SITE_URL}/${s.market.toLowerCase()}/stores/${s.key}`), `${s.key}: store pages are not listed (2026-11-07)`);
  assert.equal(entries.find((e) => e.url === `${SITE_URL}/au`)?.lastModified, when);
  assert.equal(entries.find((e) => e.url === `${SITE_URL}/us`)?.lastModified, undefined);
  assert.equal(urls.size, entries.length, "no duplicate URLs");
});

test("store pages are out of the sitemap (2026-11-07), the directories stay", () => {
  assert.equal(SITEMAP_STORE_PAGES, false);
  for (const entries of [staticSitemap({}), staticSitemap({}, [STORES[0].key]), staticSitemap({}, [])]) {
    onSite(entries);
    assert.equal(entries.filter((e) => /\/stores\/[^/]+$/.test(e.url)).length, 0);
    // The directories stay where they list 50+ stores (index-tiers.ts storesHubIndexed, 2026-11-30); NZ and SG are noindex.
    for (const r of REGION_LIST) assert.equal(entries.some((e) => e.url === `${SITE_URL}/${r.region}/stores`), storesHubIndexed(storesInMarket(r.market).length), `${r.region} directory`);
  }
});

test("the sitemap names each region's most-stocked strong products, capped", () => {
  const st = (inStockStores: number, listedStores = inStockStores) => ({ inStockStores, listedStores, marketplaceOpen: false });
  const rows = [
    { slug: "thin", productType: "Booster Box", s: st(0, 1) },
    { slug: "b", productType: "Booster Box", s: st(4, 9) },
    { slug: "a", productType: "Booster Box", s: st(9, 9) },
    { slug: "c", productType: "Booster Box", s: st(4, 12) },
  ];
  assert.deepEqual(sitemapProductSlugs("US", rows), ["a", "c", "b"], "strong only, most in stock first, then most listed");
  const many = Array.from({ length: 500 }, (_, i) => ({ slug: `p${i}`, productType: "Booster Box", s: st(3 + (i % 7)) }));
  for (const [m, cap] of Object.entries(SITEMAP_PRODUCTS)) assert.equal(sitemapProductSlugs(m, many).length, cap, m);
  assert.ok(SITEMAP_PRODUCTS.US >= SITEMAP_PRODUCTS.NZ);
});

test("region sitemap: known types and sets only, every comparable product, all on SITE_URL", () => {
  const entries = regionSitemap(REGIONS.uk, {
    typeLabels: ["Booster Box", "Elite Trainer Box", "Not A Type"],
    setCodes: ["me4", "no-such-set"],
    productSlugs: ["a-box", "b-etb"],
    lastmod: null,
  });
  onSite(entries);
  const urls = entries.map((e) => e.url);
  assert.deepEqual(urls, [
    `${SITE_URL}/uk/type/booster-boxes`,
    `${SITE_URL}/uk/type/elite-trainer-boxes`,
    `${SITE_URL}/uk/sets/chaos-rising`,
    `${SITE_URL}/uk/p/a-box`,
    `${SITE_URL}/uk/p/b-etb`,
  ]);
  assert.ok(entries.every((e) => e.lastModified === undefined));
});

test("region sitemap: nothing comparable → empty, never a guess", () => {
  assert.deepEqual(regionSitemap(REGIONS.sg, { typeLabels: [], setCodes: [], productSlugs: [], lastmod: null }), []);
});

test("static sitemap: every guide in each indexed region it is offered in, and nowhere else (the MSRP guide is US-only)", () => {
  const entries = staticSitemap({});
  onSite(entries);
  const urls = new Set(entries.map((e) => e.url));
  for (const g of GUIDES) {
    for (const r of REGION_LIST) {
      const u = `${SITE_URL}/${r.region}/guides/${g.slug}`;
      assert.equal(urls.has(u), guideHome(g) ? guideHome(g) === r.region : guideRegions(g).includes(r.region) && ["us", "au", "uk", "ca"].includes(r.region) && (!g.indexRegions || g.indexRegions.includes(r.region)), u);
    }
  }
  assert.ok(urls.has(`${SITE_URL}/us/guides/pokemon-tcg-msrp`));
  // Build & Battle: the same words everywhere, so its US copy alone (2026-12-25). And the one by-country page at its region-less URL.
  for (const r of REGION_LIST) assert.equal(urls.has(`${SITE_URL}/${r.region}/guides/pokemon-build-and-battle-box`), r.region === "us", r.region);
  // The country's own price is the answer, so each country keeps its copy.
  for (const r of ["us", "au", "uk", "ca"]) assert.ok(urls.has(`${SITE_URL}/${r}/guides/cheapest-pokemon-booster-box`), r);
  assert.equal(entries.filter((e) => e.url === `${SITE_URL}/guides/pokemon-booster-box-prices-by-country`).length, 1);
  assert.equal(`${SITE_URL}${COUNTRY_GUIDE.path}`, `${SITE_URL}/guides/pokemon-booster-box-prices-by-country`);
  assert.ok(!urls.has(`${SITE_URL}/au/guides/pokemon-tcg-msrp`));
  assert.ok(urls.has(`${SITE_URL}/us/guides/pokemon-center-etb-vs-elite-trainer-box`));
  assert.ok(!urls.has(`${SITE_URL}/au/guides/pokemon-center-etb-vs-elite-trainer-box`));
  // A ranked guide's list is redone at each import, so it carries the import's day (2026-12-23); every other guide has none.
  const read = new Date("2026-12-23T00:47:00Z");
  const dated = staticSitemap({ US: read, UK: read }).filter((e) => e.url.includes("/guides/") && e.lastModified);
  assert.deepEqual(
    dated.map((e) => e.url.replace(SITE_URL, "")).sort(),
    ["us", "uk"].flatMap((r) => GUIDES.filter((g) => g.ranked).map((g) => `/${r}/guides/${g.slug}`)).sort(),
  );
  const at = entries.find((e) => e.url === `${SITE_URL}/us/guides/how-many-packs-in-pokemon-products`)!;
  assert.deepEqual([at.changeFrequency, at.priority, at.lastModified], ["weekly", 0.6, undefined], "editorial: no import-time lastmod");
  assert.equal(urls.size, entries.length, "no duplicate URLs");
});

test("region sitemap: lastmod is the day a page last changed, the import time only where history has no date", () => {
  const imported = new Date("2026-11-17T06:00:00Z");
  const changed = sitemapChanges(
    [
      { slug: "a-box", setCode: "me4", productType: "Booster Box" },
      { slug: "b-etb", setCode: "me4", productType: "Elite Trainer Box" },
      { slug: "no-history", setCode: "me4", productType: "Booster Box" },
    ],
    { "a-box": [[20400, 15000, 3], [20405, 14000, 4]], "b-etb": [[20402, 6000, 2]] },
  );
  const entries = regionSitemap(REGIONS.uk, {
    typeLabels: ["Booster Box", "Elite Trainer Box"],
    setCodes: ["me4"],
    productSlugs: ["a-box", "b-etb", "no-history"],
    lastmod: imported,
    changed,
  });
  const at = (path: string) => entries.find((e) => e.url === `${SITE_URL}${path}`)?.lastModified;
  assert.deepEqual(at("/uk/p/a-box"), new Date(20405 * 86_400_000));
  assert.deepEqual(at("/uk/p/b-etb"), new Date(20402 * 86_400_000));
  assert.deepEqual(at("/uk/p/no-history"), imported);
  assert.deepEqual(at("/uk/sets/chaos-rising"), new Date(20405 * 86_400_000));
  assert.deepEqual(at("/uk/type/booster-boxes"), new Date(20405 * 86_400_000));
  assert.deepEqual(at("/uk/type/elite-trainer-boxes"), new Date(20402 * 86_400_000));
});

test("/sitemap.xml is ONE flat list, never an index of files (2026-12-25: Google never read the files an index named)", async () => {
  const { flatSitemapXml, MAX_SITEMAP_URLS } = await import("../src/lib/sitemap");
  const day = new Date("2026-12-25T00:00:00Z");
  const xml = flatSitemapXml([{ url: "https://x.test/low", priority: 0.3 }, { url: "https://x.test/a?b=1&c=2", priority: 0.9, lastModified: day }, { url: "https://x.test/low", priority: 0.3 }]);
  assert.match(xml, /<urlset /);
  assert.doesNotMatch(xml, /<sitemapindex|<sitemap>/);
  assert.deepEqual([...xml.matchAll(/<loc>([^<]+)/g)].map((m) => m[1]), ["https://x.test/a?b=1&amp;c=2", "https://x.test/low"], "most important first, each once");
  assert.match(xml, /<lastmod>2026-12-25T00:00:00\.000Z</);
  assert.throws(() => flatSitemapXml(Array.from({ length: MAX_SITEMAP_URLS + 1 }, (_, i) => ({ url: `https://x.test/${i}` }))), /one file may carry/);
  const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
  assert.match(file("src/app/sitemap.xml/route.ts"), /flatSitemapXml\(\[\.\.\.googleSitemap\(parts\.flat\(\), products\)/, "Google's short list (2026-12-27)");
  assert.match(file("src/app/all-pages.xml/route.ts"), /flatSitemapXml\(\[\.\.\.parts\.flat\(\), \.\.\.cards\]\)/, "every address, for the other engines");
  // Shrinking Google's list must never shrink what Bing is told, nor may Google be handed the long one.
  assert.match(file("scripts/indexnow-submit.ts"), /sitemapUrls\(`\$\{site\}\/all-pages\.xml`, get\)/);
  assert.doesNotMatch(file("src/app/robots.ts").replace(/^\/\/.*$/gm, ""), /all-pages/);
});

test("a guide with the same words in every country has ONE copy in the sitemap, and the others name it as their canonical (2026-12-25)", async () => {
  const { guideHome } = await import("../src/content/guides");
  const urls = staticSitemap({}).map((e) => e.url);
  let homes = 0;
  for (const g of GUIDES) {
    const home = guideHome(g);
    if (!home) continue;
    homes++;
    assert.ok(guideRegions(g).includes(home), g.slug);
    assert.deepEqual(urls.filter((u) => u.endsWith(`/guides/${g.slug}`)), [`${SITE_URL}/${home}/guides/${g.slug}`], g.slug);
  }
  assert.ok(homes >= 15, `${homes} guides have a home copy`);
  const page = readFileSync(new URL("../src/app/[region]/guides/[slug]/page.tsx", import.meta.url), "utf8");
  assert.match(page, /home \? \{ canonical: `\$\{SITE_URL\}\/\$\{home\}\/guides\/\$\{g\.slug\}` \}/);
  assert.match(page, /path: `\/\$\{guideHome\(g\) \?\? r\.region\}\/guides\/\$\{g\.slug\}`/, "the article's structured data names the same page");
});
