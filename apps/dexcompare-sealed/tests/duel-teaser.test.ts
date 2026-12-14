import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { teaserPairs, upcomingPuzzles, type DailyItem } from "../src/lib/daily";
import { XP_TESTS } from "../src/lib/xp";

// The test kit's d1 (15-29 Dec 2026): the daily Price Duel's card on the home and product pages, half of the visitors.

const items: DailyItem[] = Array.from({ length: 60 }, (_, i) => ({
  slug: `p${i}`,
  name: `Product ${i}`,
  type: "Booster Box",
  image: `https://example.com/${i}.jpg`,
  cents: 800 + i * 900,
}));

test("one teaser pair per upcoming puzzle, the puzzle's own first pair", () => {
  const puzzles = upcomingPuzzles(items, "2026-12-15");
  const pairs = teaserPairs(puzzles);
  assert.equal(pairs.length, puzzles.length);
  for (let i = 0; i < pairs.length; i++) {
    assert.equal(pairs[i].day, puzzles[i].day);
    assert.equal(pairs[i].n, puzzles[i].n);
    assert.equal(pairs[i].a.name, puzzles[i].rounds[0][0].name);
    assert.equal(pairs[i].b.name, puzzles[i].rounds[0][1].name);
    assert.equal(JSON.stringify(pairs[i]).includes("cents"), false, "the card never gives the answer away");
  }
  assert.deepEqual(teaserPairs([]), []);
});

test("d1 is a dated 50/50 holdout, 14 days at most, on the home and product pages", () => {
  const d1 = XP_TESTS.find((t) => t.id === "d1");
  assert.ok(d1);
  assert.deepEqual(d1.arms, ["off", "on"]);
  assert.equal(d1.start, "2026-12-15T00:00:00Z");
  assert.ok(Date.parse(d1.end) - Date.parse(d1.start) <= 14 * 86400_000);
  for (const f of ["src/app/[region]/page.tsx", "src/app/[region]/p/[slug]/page.tsx"]) {
    const s = readFileSync(f, "utf8");
    assert.match(s, /<XpShow id="d1" arm="on">\s*<DuelTeaser/, f);
    assert.match(s, /<XpSeen id="d1" \/>/, f);
  }
  const card = readFileSync("src/components/DuelTeaser.tsx", "utf8");
  assert.match(card, /prefetch=\{false\}/, "no prefetch (cost rules)");
  assert.match(card, /\/daily/);
});
