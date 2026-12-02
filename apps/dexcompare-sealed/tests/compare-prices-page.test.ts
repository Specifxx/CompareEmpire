// The "Compare Pokémon Card Prices" landing page (lib/compare-prices-page.ts): its title and description, in every region.
// Pure copy only; the loader itself is covered by the page render (homeRails / dealsInMarket / regionOverview are the home
// page's own loaders, tested there).
import { test } from "node:test";
import assert from "node:assert/strict";
import { REGION_LIST } from "../src/lib/regions";
import { comparePageDescription, comparePageTitle } from "../src/lib/compare-prices-page";
import { findBannedCopy } from "../src/lib/copy-rules";
import { fitTitle } from "../src/lib/deals";

test("compare page title and description: one intent, under 65 / 175 characters, says today, no banned copy", () => {
  for (const r of REGION_LIST) {
    const title = comparePageTitle(r);
    const desc = comparePageDescription(r, 68, 1591, r.market);
    assert.match(title, /^Compare Pokémon card prices in /);
    const shown = fitTitle(title);
    assert.ok(typeof shown === "string" ? `${shown} | DexCompare`.length <= 65 : title.length + 13 > 65, `${r.region}: ${title}`);
    assert.ok(desc.length <= 175, `${r.region}: ${desc}`);
    assert.match(desc, /today/, `${r.region}: the description says today`);
    assert.equal(findBannedCopy(title), null, title);
    assert.equal(findBannedCopy(desc), null, desc);
    assert.doesNotMatch(desc, /United States|\bin United Kingdom|Europe \(eurozone\)/, `${r.region}: uses inName`);
  }
});
