// /us/in-stock-at-msrp (lib/near-retail.ts, lib/near-retail-data.ts; DECISIONS.md "In stock at MSRP", 2026-12-19).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import type { ProductCardData } from "../src/lib/data";
import { isNearRetail, msrpGapText, nearRetailCeiling, NEAR_RETAIL_PLACEMENT, pickNearRetail, pickWatch, vsMsrp } from "../src/lib/near-retail";
import { PLACEMENTS } from "../src/lib/affiliate";
import { popularLinks } from "../src/components/home/PopularPages";
import { SETS } from "../src/lib/sets";

const require = createRequire(import.meta.url);
(globalThis as { React?: unknown }).React = React;
const read = (p: string) => readFileSync(new URL(p, import.meta.url), "utf8");
const sv = SETS.find((s) => s.series === "Scarlet & Violet" && !s.noBoosterBox)!.code; // one that had every product below
const old = SETS.find((s) => s.series !== "Scarlet & Violet" && s.series !== "Mega Evolution")?.code ?? null;

const card = (o: Partial<ProductCardData>): ProductCardData => ({
  id: o.slug ?? "x",
  slug: "x",
  name: "X",
  productType: "Elite Trainer Box",
  setCode: sv,
  imageUrl: null,
  lowestPriceCents: 4999,
  inStockStores: 3,
  listedStores: 5,
  marketplaceOpen: false,
  medianOpenCents: null,
  releaseDate: null,
  ...o,
});

test("the ceiling is MSRP + 10%, and the gap reads in whole percent", () => {
  assert.equal(nearRetailCeiling(4999), 5498);
  assert.equal(nearRetailCeiling(16164), 17780);
  assert.equal(vsMsrp(4799, 4999), -4);
  assert.equal(msrpGapText(4999, 4999), "at MSRP");
  assert.equal(msrpGapText(5299, 4999), "6% over MSRP");
  assert.equal(msrpGapText(4499, 4999), "10% under MSRP");
});

test("near retail: open, a published MSRP, at most 10% over it, never a misread listing", () => {
  assert.ok(isNearRetail(card({ lowestPriceCents: 5498 })));
  assert.ok(!isNearRetail(card({ lowestPriceCents: 5499 })), "one cent over the ceiling");
  assert.ok(isNearRetail(card({ lowestPriceCents: 4499 })), "under MSRP counts");
  assert.ok(!isNearRetail(card({ lowestPriceCents: 2000 })), "under half MSRP is a misread listing");
  assert.ok(!isNearRetail(card({ inStockStores: 0, marketplaceOpen: false })), "sold out");
  assert.ok(isNearRetail(card({ inStockStores: 0, marketplaceOpen: true })), "TCGplayer has it: buyable");
  assert.ok(!isNearRetail(card({ inStockStores: 1 })), "one shop's lone listing is not enough");
  const boxless = SETS.find((s) => s.noBoosterBox && (s.series === "Scarlet & Violet" || s.series === "Mega Evolution"));
  if (boxless) assert.ok(!isNearRetail(card({ productType: "Booster Box", setCode: boxless.code, lowestPriceCents: 15000 })), "a box of a set that had none");
  assert.ok(!isNearRetail(card({ productType: "Ultra-Premium Collection" })), "no published MSRP for the type");
  if (old) assert.ok(!isNearRetail(card({ setCode: old })), "no published MSRP for an older series");
});

test("picker groups by type, closest to MSRP first, each product once; the alert list is what is NOT near retail", () => {
  const cards = [
    card({ slug: "etb-over", lowestPriceCents: 5400 }),
    card({ slug: "etb-under", lowestPriceCents: 4500 }),
    card({ slug: "etb-under", lowestPriceCents: 4500 }),
    card({ slug: "box", productType: "Booster Box", lowestPriceCents: 15999 }),
    card({ slug: "bundle", productType: "Booster Bundle", lowestPriceCents: 2694 }),
    card({ slug: "etb-dear", lowestPriceCents: 7999 }),
    card({ slug: "etb-gone", inStockStores: 0, lowestPriceCents: null }),
    card({ slug: "etb-one-store", inStockStores: 0, listedStores: 1, lowestPriceCents: null }),
  ];
  const groups = pickNearRetail(cards);
  assert.deepEqual(groups.map((g) => g.group.id), ["boxes", "bundles", "packs"]);
  assert.deepEqual(groups[0].items.map((c) => c.slug), ["etb-under", "box", "etb-over"]);
  assert.deepEqual(groups[1].items.map((c) => c.slug), ["bundle"]);
  const watch = pickWatch(cards, (c) => c);
  assert.deepEqual(watch.map((c) => c.slug), ["etb-dear", "etb-gone"], "two stores must list it; near-retail ones are left out");
});

test("the page: US only, CDN-held, its own placement, alerts through the shared service; linked from the home, the US shelf, sold-out pages and the sitemap", () => {
  const page = read("../src/app/[region]/in-stock-at-msrp/page.tsx");
  assert.match(page, /r\.region !== "us"\) redirect\(NEAR_RETAIL_PATH\)/);
  assert.match(page, /export const dynamic = "force-dynamic"/);
  assert.doesNotMatch(page, /revalidate|generateStaticParams|cookies\(|headers\(/);
  assert.doesNotMatch(page, /OutboundLink/, "a card opens the product's price rows, never one store (owner, 2026-12-30)");
  assert.doesNotMatch(page, /amazon/i, "no Amazon price on this page");
  assert.ok((PLACEMENTS as readonly string[]).includes(NEAR_RETAIL_PLACEMENT));
  const alert = read("../src/components/NearRetailAlert.tsx");
  assert.match(alert, /ALERT_SERVICE/);
  assert.match(alert, /restock: true/);
  assert.match(alert, /track\("near_retail_alert"/);
  assert.match(read("../src/lib/sitemap.ts"), /"\/us\/in-stock-at-msrp"/);
  assert.ok(popularLinks("2026-12-19").some((l) => l.href === "/us/in-stock-at-msrp"));
  assert.match(read("../src/app/(site)/page.tsx"), /<MsrpLink \/>/);
  assert.match(read("../src/app/[region]/page.tsx"), /href: NEAR_RETAIL_PATH/);
  assert.match(read("../src/app/[region]/p/[slug]/page.tsx"), /data-near-retail=""/);
});

test("the products come first: what explains the page is below them, and nothing that draws itself after loading sits above the first one", async () => {
  const src = read("../src/app/[region]/in-stock-at-msrp/page.tsx");
  assert.ok(src.indexOf("{i === 0 && push}") > src.indexOf("<NearRow row={row}"), "the notification button follows the first group");
  assert.match(src, /<ul className="scroller /, "the groups are one row that scrolls sideways on a phone");
  const before = process.env.PUBLIC_DATA_MODE;
  process.env.PUBLIC_DATA_MODE = "files";
  const R = require("react") as { cache?: unknown };
  if (typeof R.cache !== "function") R.cache = (fn: unknown) => fn;
  try {
    const mod = (await import("../src/app/[region]/in-stock-at-msrp/page")) as { default: (a: { params: { region: string } }) => Promise<React.ReactElement> };
    const html = renderToStaticMarkup(await mod.default({ params: { region: "us" } }));
    const buy = html.indexOf('aria-label="Buy ');
    if (buy < 0) return; // nothing near MSRP today
    assert.ok(html.indexOf("Near retail means") > buy && html.indexOf('id="alerts"') > buy);
    // A store's whole name is on its button: the link beside it is one word on a phone.
    assert.match(html, />Compare<span class="max-sm:sr-only"> (\d+ stores|prices)<\/span>/);
  } finally {
    if (before === undefined) delete process.env.PUBLIC_DATA_MODE;
    else process.env.PUBLIC_DATA_MODE = before;
  }
});
