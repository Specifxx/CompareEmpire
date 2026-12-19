import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { revealsFor, revealsOfGroup, type ChaseFile } from "../src/lib/chase-cards";

const prod = (productId: number, name: string, no: string | null, r: string | null) => ({
  productId,
  name,
  extendedData: [...(no ? [{ name: "Number", value: no }] : []), ...(r ? [{ name: "Rarity", value: r }] : [])],
});

test("reveal hub: every card of the group, no price floor, sealed products left out; first day kept, new cards today, newest first", () => {
  const products = [prod(1, "Mega Lucario ex", "120/100", "Special Illustration Rare"), prod(2, "Riolu", "040/100", "Common"), prod(3, "Booster Box", null, null), prod(4, "Code Card", "", "Code Card")];
  const prices = [{ productId: 1, marketPrice: 88.5 }, { productId: 2, marketPrice: null }];
  const rv = revealsOfGroup(products, prices, [{ id: 1, n: "Mega Lucario ex", no: "120/100", r: "Special Illustration Rare", v: 9000, since: "2026-12-01" }], "2026-12-19");
  assert.deepEqual(rv.map((c) => [c.id, c.since, c.v]), [[2, "2026-12-19", 0], [1, "2026-12-01", 8850]]);
});

test("reveal hub: nothing from a missing or stale file", () => {
  const file: ChaseFile = { generatedAt: "2026-12-19T00:00:00Z", source: "", sets: {}, reveals: { "flowing-fists": [{ id: 1, n: "A", no: "1", r: null, v: 0, since: "2026-12-19" }] } };
  assert.equal(revealsFor("flowing-fists", file, Date.parse("2026-12-20T00:00:00Z")).length, 1);
  assert.equal(revealsFor("flowing-fists", file, Date.parse("2027-01-20T00:00:00Z")).length, 0);
  assert.equal(revealsFor("flowing-fists", null).length, 0);
});

test("reveal hub: the import writes reveals for upcoming sets and the pre-order page draws them", () => {
  const imp = fs.readFileSync("scripts/chase-import.ts", "utf8");
  assert.match(imp, /revealsOfGroup\(/);
  assert.match(imp, /s\.releaseDate > today/);
  const page = fs.readFileSync("src/app/[region]/preorders/[set]/page.tsx", "utf8");
  assert.match(page, /pre \? revealsFor\(set\.slug\) : \[\]/);
  assert.match(page, /<RevealedCards /);
});
