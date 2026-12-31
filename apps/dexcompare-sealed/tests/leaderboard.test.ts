import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LB_TILES, leaderboardOn, leaderboardTiles } from "../src/lib/leaderboard";
import { XP_TESTS } from "../src/lib/xp";

// The leaderboard, test lb1 (owner, 2026-12-29: "a leaderboard ad to either eBay or TCGPlayer that's nicely designed and do some testing to
// see if it actually earns money"). lib/leaderboard.ts, components/Leaderboard.tsx.
const read = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const t = (slug: string, set: string | null = null) => ({ slug, set, name: slug.replace(/-/g, " ") });

test("the bar is on the shopping pages only: never home, a guide, a tool, Premium, merch or an account", () => {
  for (const p of ["/us/p/x", "/us/sets", "/au/sets/x", "/uk/type/etb", "/us/preorders", "/us/deals", "/us/stores/x"]) assert.ok(leaderboardOn(p), p);
  for (const p of ["/", "/us", "/us/guides/x", "/us/tools/x", "/us/premium", "/us/merch", "/us/january-sales", "/blog/x", "/account", "/us/px"]) assert.ok(!leaderboardOn(p), p);
});

test("three arms, the first one none", () => {
  assert.deepEqual(XP_TESTS.find((x) => x.id === "lb1")?.arms, ["off", "ebay", "tcg"]);
});

test("the page's set first, never its own product, cases first with a box between (owner, 2026-12-31)", () => {
  const pool = [t("pitch-black-booster-box-case", "pitch-black"), t("chaos-rising-booster-box", "chaos-rising"), t("delta-reign-booster-box-case", "delta-reign"), t("delta-reign-booster-box", "delta-reign"), t("delta-reign-elite-trainer-box", "delta-reign")];
  const set = leaderboardTiles(pool, "/us/sets/delta-reign");
  assert.deepEqual(set.items.map((x) => x.slug), ["delta-reign-booster-box-case", "delta-reign-booster-box", "delta-reign-elite-trainer-box"]);
  assert.equal(set.near, true);
  const product = leaderboardTiles(pool, "/us/p/delta-reign-booster-box");
  assert.deepEqual(product.items.map((x) => x.slug), ["delta-reign-booster-box-case", "delta-reign-elite-trainer-box", "pitch-black-booster-box-case"]);
  assert.equal(product.near, false, "one of another set: the words don't claim the set");
  const listing = leaderboardTiles([t("delta-reign-booster-box-factory-sealed"), t("delta-reign-booster-bundle-new")], "/us/p/delta-reign-booster-box");
  assert.deepEqual(listing.items.map((x) => x.slug), ["delta-reign-booster-bundle-new"], "a listing of the page's own product");
  const list = leaderboardTiles(pool, "/us/deals");
  assert.equal(list.items.length, LB_TILES);
  assert.equal(list.items[0].slug, "pitch-black-booster-box-case");
  const dear = leaderboardTiles(pool, "/us/deals", (x) => (x.slug.startsWith("pitch") ? 500_000 : null));
  assert.equal(dear.items[0].slug, "delta-reign-booster-box-case", "a case past US$4,000 waits");
  assert.deepEqual(leaderboardTiles([], "/us/deals"), { items: [], near: false });
});

test("the box is held by CSS from the boot script's stamp, and every arm is counted before it draws", () => {
  const css = read("src/components/leaderboard.css");
  assert.match(css, /\.lb \{ display: none; height: 5\.75rem;/);
  assert.match(css, /:is\(\[data-xp-lb1="tcg"\], \[data-xp-lb1="ebay"\]\):not\(\.capacitor-native\) \.lb \{ display: flex; \}/);
  const src = read("src/components/Leaderboard.tsx");
  assert.ok(src.indexOf('xpSeen("lb1")') < src.indexOf('xpArm("lb1")'));
  const code = src.replace(/^\s*\/\/.*$/gm, "");
  assert.doesNotMatch(code, /amazon|setInterval|setTimeout|window\.open|fixed|sticky/i);
  assert.match(code, /REL_SPONSORED/);
});

test("TCGplayer's pool carries cases of its own, so both shops can lead with one (owner, 2026-12-31)", () => {
  assert.match(read("src/app/api/ad-tiles/route.ts"), /Response\.json\(\{ tiles, rail, pool, cases \}/);
  assert.match(read("src/components/SuggestedForYou.tsx"), /\.\.\.\(j\?\.cases \?\? \[\]\)/);
});
