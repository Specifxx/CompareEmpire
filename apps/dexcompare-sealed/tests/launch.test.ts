import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { ALERT_SITE_KEY, buildAlertFeed } from "../src/lib/alert-feed";
import { guideLaunchSet, HOME_ROW_DAYS, inLaunchWindow, launchAlertId, launchAlertMet, launchRowSet, LAUNCH_WINDOW_DAYS } from "../src/lib/launch";
import { LAUNCH_SITE_KEY } from "../src/components/LaunchAlert";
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

// The board itself is the pre-order page's price list: tests/set-price-list.test.ts.
test("after release the alert is offered only while what it waits for is not already on the board", () => {
  assert.equal(launchAlertMet(undefined, 4999), false, "no store has it: worth an email");
  assert.equal(launchAlertMet(6995, 4999), false, "in stock, still over MSRP");
  assert.equal(launchAlertMet(4999, 4999), true);
  assert.equal(launchAlertMet(6995, null), true, "no MSRP published here: any store with it in stock is what the alert promises");
});

test("the sign-up row stands on the home page, a coming set's guides and its set page, until release day", () => {
  const day = (n: number) => new Date(Date.parse("2027-02-06T00:00:00Z") - n * 86_400_000);
  for (const place of ["home", "guide", "set"] as const) {
    assert.equal(launchRowSet("me7", place, day(20))?.code, "me7");
    assert.equal(launchRowSet("me7", place, day(0)), null, "the pre-order page has it from release day");
  }
  assert.equal(launchRowSet("me7", "home", day(HOME_ROW_DAYS + 2)), null, "too far off for the home page");
  assert.equal(launchRowSet(null, "home", day(20)), null);
  assert.equal(guideLaunchSet("flowing-fists-card-gallery", day(20), [SET]), "me7");
  assert.equal(guideLaunchSet("flowing-fists-card-gallery", day(0), [SET]), null);
  assert.equal(guideLaunchSet("best-boxes-to-buy", day(20), [SET]), null);
  const src = (f: string) => fs.readFileSync(f, "utf8");
  const home = src("src/app/[region]/page.tsx");
  assert.ok(home.indexOf("<LaunchAlertRow") > home.indexOf("<HomeMoving"), "under the prices, never above them");
  assert.match(src("src/app/[region]/guides/[slug]/page.tsx"), /<LaunchAlertRow setCode=\{guideLaunchSet\(g\.slug\)\} r=\{r\} place="guide"/);
  assert.match(src("src/app/[region]/sets/[set]/page.tsx"), /<LaunchAlertRow setCode=\{s\.code\} r=\{r\} place="set"/);
});
