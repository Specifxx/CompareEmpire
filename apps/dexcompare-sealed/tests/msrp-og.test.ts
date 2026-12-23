// The picture a link to /us/in-stock-at-msrp shows (app/og/msrp, lib/og/msrp-card.tsx): the day's own rows, one of each type, never a
// pre-order, a product nobody sells today or one without a photo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { decode } from "jpeg-js";
import React from "react";
import { msrpCard, msrpPicks, type MsrpPick } from "../src/lib/og/msrp-card";
import { NEAR_RETAIL_PCT } from "../src/lib/near-retail";
import { TYPE_BY_KEY } from "../src/lib/sealed-title";
import { SETS } from "../src/lib/sets";

// tsx compiles the card's JSX to React.createElement (Next uses the automatic runtime).
(globalThis as { React?: unknown }).React = React;

const read = (p: string) => readFileSync(join(process.cwd(), p), "utf8");
const [older, newer] = [...SETS].filter((s) => s.releaseDate).sort((a, b) => a.releaseDate!.localeCompare(b.releaseDate!)).slice(-2);
const row = (name: string, type: Parameters<typeof TYPE_BY_KEY.get>[0], over: Partial<MsrpPick> = {}, setCode = newer.code): MsrpPick => ({
  card: { slug: name, name, productType: TYPE_BY_KEY.get(type)!.label, setCode, imageUrl: "https://example.com/a.jpg" },
  msrpCents: 1000,
  preorder: false,
  best: { cents: 990 },
  ...over,
});

test("one of each type, the newest set's first, boxes before packs", () => {
  const rows = [row("old pack", "booster-pack", {}, older.code), row("new pack", "booster-pack"), row("old box", "booster-box", {}, older.code), row("new box", "booster-box"), row("bundle", "booster-bundle"), row("etb", "etb")];
  assert.deepEqual(msrpPicks(rows).map((r) => r.card.name), ["new box", "etb", "bundle", "new pack"]);
  assert.deepEqual(msrpPicks(rows.slice(0, 2)).map((r) => r.card.name), ["new pack", "old pack"], "few types: the page's next rows fill it");
});

test("nothing nobody can buy today: no pre-order, no row without a price, none without a photo", () => {
  const card = row("box", "booster-box").card;
  assert.deepEqual(msrpPicks([row("pre", "booster-box", { preorder: true }), row("gone", "etb", { best: null }), row("blank", "booster-pack", { card: { ...card, imageUrl: null } })]), []);
});

test("it draws a JPEG, with one product and with four", async () => {
  for (const n of [1, 4]) {
    const tiles = Array.from({ length: n }, (_, i) => ({ name: `Delta Reign Pokémon Center Elite Trainer Box ${i}`, imageUrl: null, price: "$149.99", msrp: "$161.64" }));
    const got = decode(Buffer.from(await (await msrpCard({ tiles, total: 13, day: "22 Dec 2026" })).arrayBuffer()), { useTArray: true });
    assert.deepEqual([got.width, got.height], [1200, 630]);
  }
});

test("the page names it with the day its prices were read, the CDN keeps it a day, and crawlers may fetch it", () => {
  assert.match(read("src/app/[region]/in-stock-at-msrp/page.tsx"), /\/og\/msrp\$\{checked \? `\?d=/);
  const route = read("src/app/og/msrp/route.tsx");
  assert.match(route, /export const dynamic = "force-dynamic"/);
  assert.match(route, /s-maxage=86400/);
  assert.match(read("src/app/robots.ts"), /"\/og\/"/);
  assert.match(read("src/lib/og/msrp-card.tsx"), /no more than \$\{NEAR_RETAIL_PCT\}% over/);
  assert.ok(NEAR_RETAIL_PCT > 0);
});
