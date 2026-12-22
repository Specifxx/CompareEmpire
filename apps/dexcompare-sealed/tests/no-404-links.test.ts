// Technical SEO audit, 2026-12-21 (DECISIONS.md): no internal link, sitemap URL or hreflang points at a page that 404s.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { renderToStaticMarkup } from "react-dom/server";
import * as React from "react";
import { GoesWith } from "../src/components/GoesWith";
import { GuideSetBox } from "../src/components/GuideSetBox";
import type { TcgplayerTile } from "../src/lib/data";

(globalThis as unknown as { React: typeof React }).React = React;
const createElement = React.createElement;

const src = (p: string) => readFileSync(new URL(`../src/${p}`, import.meta.url), "utf8");

test("a set with nothing priced is not listed anywhere: it has no page", () => {
  // The page's own rule: no priced product, no page (its URL goes to the region's sets, tests/nearest-page.test.ts).
  assert.match(src("app/[region]/sets/[set]/page.tsx"), /if \(!products\.some\(\(p\) => p\.lowestPriceCents != null\)\) redirect\(/);
  // Every list that decides which set pages are linked, listed in the sitemap or named in hreflang follows it.
  assert.match(src("lib/data.ts"), /if \(r\.lowestPriceCents != null\) priced\.add\(code\);[\s\S]*if \(!priced\.has\(code\)\) out\.delete\(code\);/);
  const hub = src("lib/hub-data.ts");
  assert.match(hub, /\.filter\(\(a\) => priced\.has\(a\.setCode\)\)/);
  assert.match(hub, /HAVING count\(\*\) FILTER \(WHERE s\."lowestPriceCents" IS NOT NULL\) > 0/);
  assert.match(hub, /if \(!priced\) n\.delete\(m\);/);
  assert.match(hub, /HAVING COUNT\(\*\) FILTER \(WHERE s\."lowestPriceCents" IS NOT NULL\) > 0/);
  const sitemap = src("app/sitemap.ts");
  assert.match(sitemap, /routeRaw\(\(\) => setKeysFromFiles\(market\)/);
  assert.match(sitemap, /AND COUNT\(\*\) FILTER \(WHERE s\."lowestPriceCents" IS NOT NULL\) > 0/);
});

const tile = (slug: string, name: string): TcgplayerTile =>
  ({ slug, name, imageUrl: "https://tcgplayer-cdn.tcgplayer.com/product/1_in_200x200.jpg", priceCents: 10000, url: "https://www.tcgplayer.com/product/1" }) as TcgplayerTile;

test("TCGplayer tiles link a product page only where it exists in the region", () => {
  const picks = [tile("x-booster-box-case", "X Booster Box Case"), tile("x-booster-box", "X Booster Box")];
  const linkable = new Set(["x-booster-box"]);
  for (const html of [
    renderToStaticMarkup(createElement(GoesWith, { region: "au", setName: "X", picks, linkable })),
    renderToStaticMarkup(createElement(GuideSetBox, { region: "au", setName: "X", tiles: picks, linkable })),
  ]) {
    assert.match(html, /href="\/au\/p\/x-booster-box"/);
    assert.doesNotMatch(html, /href="\/au\/p\/x-booster-box-case"/);
    assert.match(html, /X Booster Box Case/, "the name is still shown, as text");
  }
});
