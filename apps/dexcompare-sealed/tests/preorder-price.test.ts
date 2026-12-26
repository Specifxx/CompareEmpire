import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findBannedCopy } from "../src/lib/copy-rules";
import { preorderMove, preorderMoveLine } from "../src/lib/preorder-price";
import type { DayValue } from "../src/lib/price-history-days";

const days = (cents: (number | null)[]): DayValue[] => cents.map((c, i) => ({ day: 20777 + i, cents: c, stores: 1 }));

test("the line gives the first and the newest reading with their days", () => {
  const m = preorderMove(days([null, 26683, 26086, 25485, 24908, 23549, 20000, 16504, null]))!;
  assert.equal(m.pct, -38);
  assert.equal(preorderMoveLine("Flowing Fists Booster Box", m), "The Flowing Fists Booster Box is 38% cheaper on TCGplayer than on 21 November 2026: $266.83 then, $165.04 on 27 November 2026.");
});

test("a rise and a flat price are said plainly, and no wording claims more than two readings show", () => {
  const up = preorderMove(days([10000, 10100, 10200, 10300, 10400, 10500, 12000]))!;
  const flat = preorderMove(days([10000, 10100, 10200, 10300, 10400, 10500, 10200]))!;
  const down = preorderMove(days([12000, 10100, 10200, 10300, 10400, 10500, 9000]))!;
  assert.match(preorderMoveLine("Box", up), /20% dearer/);
  assert.match(preorderMoveLine("Box", flat), /about the same/);
  for (const m of [up, flat, down]) assert.equal(findBannedCopy(preorderMoveLine("Box", m)), null);
});

test("under a week of prices there is no line and no chart", () => {
  assert.equal(preorderMove(days([100, 100, 100, 100, 100, 100])), null);
  assert.equal(preorderMove([]), null);
});

test("the pre-order page draws it in the US only, never converted", () => {
  const s = readFileSync("src/app/[region]/preorders/[set]/page.tsx", "utf8");
  assert.match(s, /const box = us && /);
  assert.doesNotMatch(s, /convertUsd/);
});
