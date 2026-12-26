import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { buildAlertFeed } from "../src/lib/alert-feed";
import { isLaunchDay } from "../src/lib/launch";
import { isPreorderProduct, PRODUCT_RELEASES, productCalendar, productRelease } from "../src/lib/product-releases";
import { preorderGuide } from "../src/lib/preorder-guides";
import { usMsrpCents } from "../src/lib/rrp";
import { SETS } from "../src/lib/sets";
import { launchReason } from "../scripts/launch-day";

const at = (d: string) => new Date(`${d}T12:00:00Z`);

test("a product outside a set is a pre-order until its own day", () => {
  const p = { slug: "pokemon-day-2027-collection", setCode: null };
  assert.equal(isPreorderProduct(p, at("2027-01-28")), true);
  assert.equal(isPreorderProduct(p, at("2027-01-29")), false);
  assert.equal(isPreorderProduct({ slug: "some-old-tin", setCode: null }, at("2027-01-01")), false);
});

test("a product's own day wins over its set's; every other product follows the set", () => {
  const kit = { slug: "flowing-fists-build-and-battle-box", setCode: "me7" };
  const box = { slug: "flowing-fists-booster-box", setCode: "me7" };
  assert.equal(isPreorderProduct(box, at("2027-02-05")), true);
  assert.equal(isPreorderProduct(box, at("2027-02-06")), false);
  assert.equal(isPreorderProduct(kit, at("2027-02-06")), true);
  assert.equal(isPreorderProduct(kit, at("2027-02-20")), false);
});

test("every entry has a real day, a source and slugs no other entry has", () => {
  const slugs = PRODUCT_RELEASES.flatMap((r) => r.slugs);
  assert.equal(new Set(slugs).size, slugs.length);
  for (const r of PRODUCT_RELEASES) {
    assert.equal(new Date(`${r.releaseDate}T00:00:00Z`).toISOString().slice(0, 10), r.releaseDate, r.key);
    assert.match(r.source.url, /^https:\/\//, r.key);
    assert.ok(r.source.label && r.slugs.length, r.key);
    assert.equal(productRelease(r.slugs[0]), r);
  }
});

test("the calendar lists what is coming soonest first and drops a product 45 days after its day", () => {
  const jan = productCalendar("2027-01-20");
  assert.deepEqual(jan.recent.map((r) => r.key), ["valentines-box-2027"]);
  assert.equal(jan.upcoming[0].key, "pokemon-day-2027-collection");
  assert.deepEqual(productCalendar("2027-06-01"), { upcoming: [], recent: [] });
});

test("no page or loader labels a product by its set alone", () => {
  // Every label that has a product in hand asks isPreorderProduct; isPreorderSet is for pages about a set.
  const walk = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : /\.tsx?$/.test(e.name) ? [`${d}/${e.name}`] : []));
  for (const f of walk("src").filter((x) => !x.endsWith("lib/product-releases.ts"))) assert.doesNotMatch(fs.readFileSync(f, "utf8"), /isPreorderSet\([\w.[\]]+\.setCode/, f);
});

test("launch days: the set's day and the next, and a product's own day", () => {
  assert.equal(isLaunchDay(SETS, at("2027-02-05")), false);
  assert.equal(isLaunchDay(SETS, at("2027-02-06")), true);
  assert.equal(isLaunchDay(SETS, at("2027-02-07")), true);
  assert.equal(isLaunchDay(SETS, at("2027-02-08")), false);
  assert.equal(launchReason(at("2027-01-29")), "Pokémon Day 2027 Collection");
  assert.equal(launchReason(at("2027-01-30")), null);
  assert.equal(buildAlertFeed(undefined, at("2027-02-06")).launchDay, true);
  assert.equal(buildAlertFeed(undefined, at("2027-02-09")).launchDay, undefined);
});

test("Flowing Fists has a written guide, and its Build & Battle Box its own list price", () => {
  const g = preorderGuide("me7");
  assert.ok(g && g.sources.length >= 3 && g.products.length >= 8);
  assert.equal(usMsrpCents("build-battle", "me7"), 2199);
  assert.equal(usMsrpCents("etb", "me7"), 4999);
});
