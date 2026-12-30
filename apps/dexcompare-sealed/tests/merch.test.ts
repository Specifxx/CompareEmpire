import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import path from "node:path";
import { test } from "node:test";
import { MERCH_CATEGORIES, MERCH_ITEMS, MERCH_ITEM_BY_SLUG } from "../src/content/merch";
import { PLACEMENTS } from "../src/lib/affiliate";
import { AMAZON_PLACEMENTS } from "../src/lib/amazon";
import { MERCH_AMAZON_BUILD_CALLS, MERCH_AMAZON_SEARCHES, MERCH_EBAY_CALLS, merchEbayRow, merchIndexable, merchTitleMatches, orderMerch, pickMerchRows, type MerchEbayRow } from "../src/lib/merch";
import { merchRows } from "../src/components/merch/merch-rows";
import { paidLinkProblem } from "../src/lib/tag-lint";
import { merchSearchTodo } from "../scripts/merch-amazon";

const item = (slug: string) => MERCH_ITEM_BY_SLUG.get(slug)!;

test("the catalogue: about 100 items, unique slugs, every category used, URL-safe slugs, no prices or dates written in", () => {
  assert.ok(MERCH_ITEMS.length >= 80 && MERCH_ITEMS.length <= 120, `${MERCH_ITEMS.length} items`);
  assert.equal(new Set(MERCH_ITEMS.map((i) => i.slug)).size, MERCH_ITEMS.length);
  for (const c of MERCH_CATEGORIES) assert.ok(MERCH_ITEMS.some((i) => i.cat === c.slug), c.slug);
  for (const i of MERCH_ITEMS) {
    assert.match(i.slug, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, i.slug);
    assert.ok(i.must.length > 0 && i.floorUsd > 0, i.slug);
    assert.ok(!/[$€£]\s?\d/.test(i.blurb + (i.check ?? "")), `${i.slug} writes a price`);
  }
});

test("matching: the item's own titles match; editions, bundles, used and fakes are refused", () => {
  const lego = MERCH_ITEMS.find((i) => i.cat === "lego" && i.must.includes("72151"))!;
  assert.ok(merchTitleMatches(lego, "LEGO Pokémon Eevee 72151 Building Set"));
  assert.ok(!merchTitleMatches(lego, "LEGO Pokémon Eevee 72152 Building Set"), "another set number");
  assert.ok(!merchTitleMatches(lego, "LEGO Pokemon Eevee 72151 USED complete"), "used");
  assert.ok(!merchTitleMatches(lego, "Custom MOC Eevee compatible with LEGO 72151"), "custom");
  const sleeves = item("ultra-pro-penny-sleeves-100");
  assert.ok(merchTitleMatches(sleeves, "Ultra PRO Penny Sleeves 100 Count Soft Card Sleeves"));
  assert.ok(!merchTitleMatches(sleeves, "Ultra PRO Toploaders + Penny Sleeves 100"));
  assert.ok(!merchTitleMatches({ must: ["snorlax"] }, "Snorlax beanbag"), "no Pokémon context");
  // Apostrophes fold away ("Let's" -> "lets"); eBay sellers also write "Lets Go" and "Let’s Go" (31 Dec read: both games had no row).
  const pika = item("pokemon-lets-go-pikachu");
  assert.ok(merchTitleMatches(pika, "Pokemon: Let's Go, Pikachu! - Nintendo Switch"));
  assert.ok(merchTitleMatches(pika, "Pokemon Lets Go Pikachu Nintendo Switch NEW Sealed"));
  assert.ok(merchTitleMatches(pika, "Pokémon: Let’s Go, Pikachu! Switch"));
  assert.ok(!merchTitleMatches(pika, "Pokemon Lets Go Eevee Nintendo Switch"), "the other edition");
});

test("eBay rows: new, over the floor, postage stated; cheapest three by price + postage, outliers under half the median dropped", () => {
  const it = item("ultra-pro-penny-sleeves-100");
  const l = (id: string, value: string, ship: string | null, condition = "New") => ({ id, title: "Ultra PRO Penny Sleeves 100 ct", imageUrl: "https://i.ebayimg.com/x.jpg", price: { value, currency: "USD" }, ship: ship == null ? { free: true } : { value: ship }, condition, url: "https://www.ebay.com/itm/1?campid=5339155912" });
  assert.equal(merchEbayRow(it, l("a", "3.00", null, "Used")), null);
  assert.equal(merchEbayRow(it, l("a", "0.50", null)), null, "under the floor");
  assert.equal(merchEbayRow(it, { ...l("a", "3", null), ship: {} }), null, "no postage stated");
  const rows = ["5", "4", "6", "7", "1.2"].map((v, i) => merchEbayRow(it, l(String(i), v, i === 1 ? "3" : null))!).filter(Boolean) as MerchEbayRow[];
  const picked = pickMerchRows(rows);
  assert.equal(picked.length, 3);
  assert.ok(!picked.some((r) => r.cents === 120), "under half the median");
  assert.deepEqual(picked.map((r) => r.cents + r.ship), [500, 600, 700]);
});

test("quota: small fixed slices of the existing allowances, never on top of them", () => {
  assert.ok(MERCH_EBAY_CALLS <= 120 && MERCH_AMAZON_SEARCHES <= 40 && MERCH_AMAZON_BUILD_CALLS <= 10);
  const s = readFileSync("scripts/merch-ebay.ts", "utf8");
  assert.match(s, /db\.reserve\(day, 1, cap\)/, "every call is reserved on the shared daily counter");
  assert.match(s, /Math\.min\(MAX_DAILY_CAP/, "the cap is never raised past the import's ceiling");
  assert.match(readFileSync("../../.github/workflows/dexcompare-ebay-import.yml", "utf8"), /scripts\/merch-ebay\.ts/);
  assert.match(readFileSync("scripts/amazon-asins.ts", "utf8"), /merchAsins\(r, budget - calls\)/);
  assert.match(readFileSync("scripts/fetch-amazon-prices.ts", "utf8"), /merchPrices\(r, buildCalls\(r\) - used\)/);
  const todo = merchSearchTodo({ [MERCH_ITEMS[0].slug]: { asin: null, checked: "2026-12-16" } }, "2026-12-17");
  assert.ok(!todo.includes(MERCH_ITEMS[0].slug), "a fresh miss waits a week");
  assert.equal(todo[0], MERCH_ITEMS[1].slug, "never-searched first");
});

test("links: every merch placement is registered and every row is tagged in every region", () => {
  for (const p of ["merch-ebay", "merch-quickview-ebay", "merch-tcgplayer", "merch-chase-tcgplayer", "merch-chase-ebay"]) assert.ok((PLACEMENTS as readonly string[]).includes(p), p);
  for (const p of ["merch-amazon", "merch-amazon-quickview"]) assert.ok((AMAZON_PLACEMENTS as readonly string[]).includes(p), p);
  for (const region of ["us", "au", "uk", "ca", "nz", "eu", "sg", "ae"] as const) {
    for (const i of MERCH_ITEMS) {
      for (const r of merchRows({ item: i, region, ebay: [], on: "page" })) {
        if (r.kind === "amazon") {
          assert.match(r.href, /[?&]tag=/, r.href);
          assert.match(r.href, new RegExp(`ascsubtag=dex-${region}-merch-amazon`));
        } else assert.equal(paidLinkProblem(r.href), null, r.href);
      }
    }
  }
});

test("Google sees the hub and categories only where Amazon prices them; item pages are noindex; Amazon prices stay on the item page", () => {
  assert.ok(merchIndexable("us") && merchIndexable("au") && !merchIndexable("sg") && !merchIndexable("nz"));
  assert.match(readFileSync("src/app/[region]/merch/[cat]/[slug]/page.tsx", "utf8"), /noindex: true/);
  const walk = (d: string): string[] => readdirSync(d).flatMap((f) => (statSync(path.join(d, f)).isDirectory() ? walk(path.join(d, f)) : [path.join(d, f)]));
  for (const f of [...walk("src/app"), ...walk("src/components"), ...walk("src/lib")].filter((f) => /\.tsx?$/.test(f))) {
    if (/lib\/merch-amazon"/.test(readFileSync(f, "utf8"))) assert.equal(f, "src/app/[region]/merch/[cat]/[slug]/page.tsx", `${f} reads merch Amazon prices`);
  }
  assert.ok(!/merch-amazon/.test(readFileSync("src/lib/sitemap.ts", "utf8")));
});

test("order: hype first, buy clicks lift an item", () => {
  const two = [item("ultra-pro-penny-sleeves-100"), item("bcw-800-count-card-storage-box")];
  assert.equal(orderMerch(two)[0].slug, "ultra-pro-penny-sleeves-100");
  assert.equal(orderMerch(two, (s) => (s === "bcw-800-count-card-storage-box" ? 20 : 0))[0].slug, "bcw-800-count-card-storage-box");
});
