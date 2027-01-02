// The rules PikaCompare must keep: static and cheap, not in Google yet, every paid link tagged as ours, no eBay call, no Amazon
// price, no converted price, one family link in the footer.
import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { amazonUrl, ebaySearchUrl, retagListing, tcgplayerUrl, tcgplayerSearchUrl } from "../src/lib/links";
import { buildCatalogue, EBAY_MIN_SHARE, kindOf } from "../src/lib/data";
import { PRODUCT_PAGES_IN_GOOGLE, SITE } from "../src/lib/site";
import { inTier, picksFor } from "../src/lib/gifts";

const root = path.resolve(__dirname, "..");
const src = (rel: string) => fs.readFileSync(path.join(root, rel), "utf8");
function walk(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? walk(path.join(dir, d.name)) : [path.join(dir, d.name)]));
}
const files = walk(path.join(root, "src")).filter((f) => /\.(ts|tsx)$/.test(f));

test("static export only: no functions, no ISR, no request reads, no middleware", () => {
  assert.match(src("next.config.js"), /output:\s*"export"/);
  assert.ok(!fs.existsSync(path.join(root, "src/middleware.ts")));
  for (const f of files) {
    const s = fs.readFileSync(f, "utf8");
    assert.doesNotMatch(s, /export const revalidate|force-dynamic|from "next\/headers"|route\.ts/, f);
  }
  assert.ok(!files.some((f) => /[\\/]route\.tsx?$/.test(f)), "no route handlers");
});

test("Google: own writing indexed and in the sitemap; product pages and the finder stay noindex", () => {
  assert.equal(SITE.indexable, true);
  assert.equal(PRODUCT_PAGES_IN_GOOGLE, false, "product pages mirror Dex: on only with the owner");
  assert.match(src("src/app/layout.tsx"), /index: true, follow: true/);
  assert.match(src("src/app/p/[slug]/page.tsx"), /PRODUCT_PAGES_IN_GOOGLE \? undefined : \{ index: false, follow: true \}/);
  assert.match(src("src/app/find/page.tsx"), /index: false, follow: true/);
  assert.match(src("src/app/list/page.tsx"), /index: false, follow: true/);
  const sm = src("src/app/sitemap.ts");
  assert.doesNotMatch(sm, /\/p\/|\/find|\/list/, "no product or finder URL in the sitemap");
  assert.match(src("public/robots.txt"), /Sitemap: https:\/\/pikacompare\.com\/sitemap\.xml/);
  assert.doesNotMatch(src("public/robots.txt"), /Disallow: \//);
});

test("no eBay API: nothing calls eBay or holds an eBay key", () => {
  for (const f of files) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /api\.ebay\.com|EBAY_CLIENT|process\.env\.EBAY/, f);
});

test("eBay links: one campaign, pika customid; a Dex listing is retagged, anything odd is refused", () => {
  const s = new URL(ebaySearchUrl("Delta Reign Elite Trainer Box", "uk", "product-table"));
  assert.equal(s.hostname, "www.ebay.co.uk");
  assert.equal(s.searchParams.get("campid"), "5339155912");
  assert.equal(s.searchParams.get("customid"), "pika-uk-product-table");
  const dex = "https://www.ebay.com/itm/123456789012?hash=x&mkevt=1&mkcid=1&mkrid=711-53200-19255-0&campid=5339155912&customid=dex-us-item&toolid=10049";
  const r = new URL(retagListing(dex, "us", "home-ebay")!);
  assert.equal(r.searchParams.get("customid"), "pika-us-home-ebay");
  assert.equal(r.searchParams.get("campid"), "5339155912");
  assert.equal(retagListing(dex.replace("5339155912", "999"), "us", "tile"), null, "someone else's campaign");
  assert.equal(retagListing("https://www.ebay.com.evil.com/itm/1?campid=5339155912", "us", "tile"), null);
  assert.equal(retagListing("https://www.ebay.com/signin?campid=5339155912", "us", "tile"), null);
});

test("TCGplayer through Impact, Amazon tagged and price-free", () => {
  const t = tcgplayerUrl("https://www.tcgplayer.com/product/1/x", "us", "product-table")!;
  assert.match(t, /^https:\/\/partner\.tcgplayer\.com\/c\/7385758\//);
  assert.match(t, /sharedid=pika-us-product-table/);
  assert.equal(tcgplayerUrl("https://tcgplayer.com.evil.com/x", "us", "tile"), null);
  assert.match(tcgplayerSearchUrl("Delta Reign", "au", "guide-search"), /sharedid=pika-au-guide-search/);
  const a = new URL(amazonUrl("au", "Delta Reign Elite Trainer Box", "B0ABCDEFGH", "product-table"));
  assert.equal(a.hostname, "www.amazon.com.au");
  assert.equal(a.pathname, "/dp/B0ABCDEFGH");
  assert.equal(a.searchParams.get("tag"), "dexcompare-22");
  assert.equal(a.searchParams.get("ascsubtag"), "pika-au-product-table");
  assert.match(src("src/components/PriceTable.tsx"), /price="" check="Amazon"/, "the Amazon row never shows a number");
});

test("one link to another Compare Empire site, in the footer", () => {
  const all = files.map((f) => fs.readFileSync(f, "utf8")).join("\n");
  const sisters = all.match(/https:\/\/(?:www\.)?(?:dexcompare|riftcompare|mtgcompare|opcompare|tcgprices|lorcanacompare|gundamcompare)\.[a-z]+/g) ?? [];
  const outsideAbout = files.filter((f) => !/about[\\/]page\.tsx$/.test(f)).flatMap((f) => fs.readFileSync(f, "utf8").match(/https:\/\/dexcompare\.io/g) ?? []);
  assert.equal(outsideAbout.length, 1, "the footer's source credit only");
  assert.ok(sisters.every((u) => u.includes("dexcompare.io")));
});

test("what is a gift: no Japanese product, no cases, no displays", () => {
  assert.equal(kindOf("Japanese Booster Box", "Mega Brave Japanese Booster Box"), null);
  assert.equal(kindOf("Booster Box Case", "Delta Reign Booster Box Case"), null);
  assert.equal(kindOf("Tin", "1 Mini Tin Arcanine (no sealed displays)"), "mini-tin");
  assert.equal(kindOf("Tin", "151 Mini Tin Display"), null);
  assert.equal(kindOf("Elite Trainer Box", "Delta Reign Elite Trainer Box"), "etb");
  assert.equal(kindOf("Collection", "Battle Academy 2024"), "deck");
});

test("budgets are in each region's own money", () => {
  assert.ok(inTier(1499, "stocking-stuffers", "us"));
  assert.ok(!inTier(1600, "stocking-stuffers", "us"));
  assert.ok(inTier(2400, "stocking-stuffers", "au"), "A$24 is a stocking stuffer in Australia");
  assert.ok(inTier(15000, "wow-gifts", "us"));
});

test("the catalogue from Dex's files: in-stock store rows only, sane eBay rows, never converted", { skip: !fs.existsSync(path.resolve(root, "../dexcompare-sealed/data/public/products.json")) }, () => {
  const c = buildCatalogue(Date.parse(JSON.parse(fs.readFileSync(path.resolve(root, "../dexcompare-sealed/data/public/meta.json"), "utf8")).generatedAt));
  assert.ok(c.products.length > 100);
  for (const p of c.products) {
    assert.ok(!/japanese/i.test(p.type));
    for (const [r, v] of Object.entries(p.regions)) {
      for (const o of v!.offers) assert.notEqual(o.store, "tcgplayer", `${p.slug} ${r}: TCGplayer is a paid row, not a store`);
      const sorted = [...v!.offers].sort((a, b) => a.cents - b.cents);
      assert.deepEqual(v!.offers.map((o) => o.cents), sorted.map((o) => o.cents));
      for (const e of v!.ebay) {
        const ref = v!.cheapest ?? p.tcg?.cents;
        assert.ok(ref && e.cents + (e.shipCents ?? 0) >= ref * EBAY_MIN_SHARE, `${p.slug} ${r}: eBay listing too cheap to trust`);
      }
    }
  }
  const picks = picksFor(c.products, "us", Date.now(), () => true, 8, 2);
  const kinds = new Map<string, number>();
  for (const p of picks) kinds.set(p.kind, (kinds.get(p.kind) ?? 0) + 1);
  assert.ok([...kinds.values()].every((n) => n <= 2), "today's picks are a mix");
});

test("deploys ride DexCompare's release: [deploy] subject only, previews off", () => {
  const s = src("scripts/vercel-ignore-build.sh");
  assert.match(s, /DEPLOY_MARKER='\[deploy\]'/);
  assert.match(s, /\.\.\/dexcompare-sealed\/data\/public/);
  assert.match(src("vercel.json"), /"\*\*": false/);
});
