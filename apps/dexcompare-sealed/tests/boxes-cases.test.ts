import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// Boxes and cases everywhere (owner, 2026-12-18; DECISIONS.md): the shared ranking file, the 80/20 holdout and their wiring here.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");

test("rails: the popular set first, then case, box (an ETB counts as a box), the rest only to fill", async () => {
  const { boxFirstTiles } = await import("../src/lib/data");
  const t = (slug: string, set: string, type: string, pop: number) => ({ slug, name: slug, imageUrl: "x", priceCents: 100, url: "u", setSlug: set, type, pop });
  const out = boxFirstTiles([t("a-pack", "a", "Booster Pack", 90), t("a-etb", "a", "Elite Trainer Box", 10), t("b-box", "b", "Booster Box", 5), t("a-case", "a", "Booster Box Case", 1)], 4);
  assert.deepEqual(out.map((x) => x.slug), ["a-case", "a-etb", "b-box", "a-pack"]);
});

test("search: a query about one set leads with its case and box from the whole index, from 22 Dec only", async () => {
  const { boxFirstProducts } = await import("../src/lib/search-box-first");
  const p = (slug: string, setCode: string, productType: string, open = true) => ({ slug, name: slug, productType, setCode, marketplaceOpen: open, inStockStores: 1 });
  const results = [p("s-pack", "S", "Booster Pack"), p("s-bundle", "S", "Booster Bundle"), p("s-tin", "S", "Tin")];
  const all = [...results, p("s-case", "S", "Booster Box Case"), p("s-box", "S", "Booster Box"), p("s-dead", "S", "Elite Trainer Box Case", false)];
  const after = Date.parse("2026-12-23T00:00:00Z");
  assert.deepEqual(boxFirstProducts(results, all, "stellar", 8, after).products.map((x) => x.slug), ["s-case", "s-box", "s-pack", "s-bundle", "s-tin"]);
  assert.deepEqual(boxFirstProducts(results, all, "stellar", 8, Date.parse("2026-12-20T00:00:00Z")).products.map((x) => x.slug), ["s-pack", "s-bundle", "s-tin"]);
});

test("the holdout boots in <head>, hides bx-only blocks, and buy clicks carry their tier", () => {
  assert.match(read("src/app/layout.tsx"), /BX_BOOT_SCRIPT/);
  assert.match(read("src/app/layout.tsx"), /<BxTracker \/>/);
  assert.match(read("src/app/globals.css"), /html:not\(\[data-bx="on"\]\) \.bx-only \{ display: none !important; \}/);
  const link = read("src/components/OutboundLink.tsx");
  assert.match(link, /track\("buy_tier", \{ k: tier, placement \}\)/);
  assert.match(link, /bxClick\(/);
  assert.match(read("src/components/GuideSetBox.tsx"), /className="bx-only/);
  // The takeover keeps its own popularity pool; only the rails are box-first.
  // Singles in the ads (owner, 2026-12-19): one tile in three a single card, dealt in after the boxes-first order.
  assert.match(read("src/app/api/ad-tiles/route.ts"), /const rail = withSingles\(boxFirstTiles\(sealedPool, 20\), singles\);[\s\S]*\{ tiles, rail, pool \}/);
});

test("alert feed: a box points at its same-set case (RiftCompare's alert email adds the case line)", async () => {
  const { buildAlertFeed } = await import("../src/lib/alert-feed");
  const f = buildAlertFeed();
  const linked = Object.values(f.items).filter((it) => it.c);
  assert.ok(linked.length > 0);
  for (const it of linked) assert.match(f.items[it.c!].n, /case/i);
});

test("cm1: the case line test is registered for 2-15 Jan and drawn under the paid rows for the line arm only", async () => {
  const { XP_TESTS } = await import("../src/lib/xp");
  const t = XP_TESTS.find((x) => x.id === "cm1");
  assert.deepEqual(t?.arms, ["off", "line"]);
  assert.equal(t?.start, "2027-01-02T00:00:00Z");
  const line = readFileSync(new URL("../src/components/CaseLine.tsx", import.meta.url), "utf8");
  assert.match(line, /<XpShow id="cm1" arm="line">/);
  assert.match(line, /xpSeen\("cm1"\)/);
  assert.match(line, /placement="case-line"/);
  const strip = readFileSync(new URL("../src/components/EbayStrip.tsx", import.meta.url), "utf8");
  assert.match(strip, /\{caseLine && !preorder && <CaseLine data=\{caseLine\} \/>\}/);
  const lib = readFileSync(new URL("../src/lib/case-line.ts", import.meta.url), "utf8");
  assert.match(lib, /perBox: maths\?\.count && maths\.perBoxCents/);
});
