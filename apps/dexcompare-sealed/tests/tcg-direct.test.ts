import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DIRECT_ABROAD, directNote, withSharedId } from "../src/lib/tcg-direct";

test("TCGplayer Direct: Canada, the UK and Australia each get their own flat rate and shared id, nobody else a line", () => {
  assert.deepEqual(Object.keys(DIRECT_ABROAD).sort(), ["au", "ca", "uk"]);
  assert.match(directNote(null, "America/Toronto")!.note, /Canada.*US\$7\.99 flat/);
  assert.match(directNote(null, "Europe/London")!.note, /UK.*US\$9\.99 flat/);
  assert.match(directNote("au", "America/New_York")!.note, /Australia.*US\$15\.99 flat/);
  assert.equal(directNote("us", "Europe/London"), null);
  assert.equal(directNote(null, "Europe/Paris"), null);
  assert.equal(directNote(null, undefined), null);
  assert.equal(new Set(Object.values(DIRECT_ABROAD).map((d) => d!.sharedId)).size, 3);
});

test("only the Impact shared id changes", () => {
  const out = new URL(withSharedId("https://partner.tcgplayer.com/c/1/2/3?u=https%3A%2F%2Fwww.tcgplayer.com%2Fproduct%2F1&sharedid=dex-us-card-tcgplayer", "dex-ca-card-tcgplayer-direct"));
  assert.equal(out.searchParams.get("u"), "https://www.tcgplayer.com/product/1");
  assert.equal(out.searchParams.get("sharedid"), "dex-ca-card-tcgplayer-direct");
  assert.equal(withSharedId("https://www.ebay.com/sch/i.html?_nkw=x", "y"), "https://www.ebay.com/sch/i.html?_nkw=x");
});

test("the line is on single-card pages only: Direct ships no sealed product abroad", () => {
  assert.match(readFileSync("src/app/(site)/card-prices/[set]/[card]/page.tsx", "utf8"), /TcgDirectRow/);
  for (const f of ["src/app/[region]/p/[slug]/page.tsx", "src/app/[region]/preorders/[set]/page.tsx"]) assert.doesNotMatch(readFileSync(f, "utf8"), /TcgDirect|tcg-direct/);
});
