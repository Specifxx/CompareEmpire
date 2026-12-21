import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALERT_SITE_KEY, buildAlertFeed } from "../src/lib/alert-feed";
import { inLaunchWindow, launchAlertId, LAUNCH_WINDOW_DAYS } from "../src/lib/launch";
import { LAUNCH_SITE_KEY } from "../src/components/LaunchAlert";
import { launchRows } from "../src/components/LaunchBoard";
import type { PokemonSet } from "../src/lib/sets";

// Launch fortnight (owner, 2026-12-21).
const SET: PokemonSet = { code: "me7", name: "Flowing Fists", slug: "flowing-fists", series: "Mega Evolution", releaseDate: "2027-02-06", logo: null } as PokemonSet;

test("the launch alert's site key is the feed's", () => assert.equal(LAUNCH_SITE_KEY, ALERT_SITE_KEY));

test("launch window: from the street date for LAUNCH_WINDOW_DAYS", () => {
  assert.equal(inLaunchWindow(SET, new Date("2027-02-05T23:00:00Z")), false);
  assert.equal(inLaunchWindow(SET, new Date("2027-02-06T00:00:00Z")), true);
  assert.equal(inLaunchWindow(SET, new Date(Date.parse("2027-02-06T00:00:00Z") + LAUNCH_WINDOW_DAYS * 86_400_000)), false);
});

test("the feed carries launch:<set>:<product> only after release, from the cheapest in-stock ETB / Booster Box", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "launchfeed-"));
  fs.writeFileSync(path.join(dir, "products.json"), JSON.stringify([
    { id: "e", slug: "ff-etb", name: "Flowing Fists Elite Trainer Box", productType: "Elite Trainer Box", setCode: "me7" },
    { id: "b", slug: "ff-box", name: "Flowing Fists Booster Box", productType: "Booster Box", setCode: "me7" },
    { id: "x", slug: "ff-bundle", name: "Flowing Fists Booster Bundle", productType: "Booster Bundle", setCode: "me7" },
  ]));
  fs.writeFileSync(path.join(dir, "product-stats.json"), JSON.stringify([
    { productId: "e", market: "US", lowestPriceCents: 4999, inStockStores: 3, listedStores: 5, marketplaceOpen: false, medianOpenCents: null },
    { productId: "b", market: "US", lowestPriceCents: 15999, inStockStores: 0, listedStores: 2, marketplaceOpen: false, medianOpenCents: null },
    { productId: "x", market: "US", lowestPriceCents: 2999, inStockStores: 4, listedStores: 4, marketplaceOpen: false, medianOpenCents: null },
  ]));
  assert.equal(buildAlertFeed(dir, new Date("2027-01-20T00:00:00Z"), [SET]).items[launchAlertId("me7", "etb")], undefined, "pre-orders never fire it");
  const feed = buildAlertFeed(dir, new Date("2027-02-06T00:00:00Z"), [SET]);
  assert.deepEqual(feed.items[launchAlertId("me7", "etb")], {
    n: "Flowing Fists Elite Trainer Box (in stock after release)",
    u: "/{r}/preorders/flowing-fists",
    p: { US: 4999 },
  });
  assert.equal(feed.items[launchAlertId("me7", "box")], undefined, "a box no store has in stock is absent");
});

test("launch board: stores in the counts, a marketplace never counted as a store", () => {
  const now = Date.parse("2027-02-05T12:00:00Z");
  const seen = new Date(now - 3600_000).toISOString();
  const o = (store: string, priceCents: number, inStock: boolean, marketplace = false) => ({ store, storeName: store, storeHost: store, title: "", url: "https://x", priceCents, inStock, lastSeen: seen, marketplace });
  const rows = launchRows(
    [{ product: { slug: "ff-box", name: "Flowing Fists Booster Box", productType: "Booster Box" } as never, offers: [o("tcgplayer", 13000, true, true), o("a", 15000, true), o("b", 14000, false)] }],
    () => null,
    now,
  );
  assert.deepEqual(rows, [{ slug: "ff-box", name: "Flowing Fists Booster Box", inStock: 1, soldOut: 1, lowestCents: 13000, msrpCents: null }]);
});
