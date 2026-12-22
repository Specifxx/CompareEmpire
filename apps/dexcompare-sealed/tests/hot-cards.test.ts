import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { hotCardSets, type ChaseFile } from "../src/lib/chase-cards";
import { ebayGradedCardUrl, PLACEMENTS } from "../src/lib/affiliate";
import { navGroups } from "../src/lib/nav";
import { SETS } from "../src/lib/sets";

// Singles back (owner, 2026-12-19; DECISIONS.md): PSA 10 copies on every chase table and the hottest cards page.

const card = (id: number, v: number) => ({ id, n: `Card ${id}`, no: String(id), r: "SIR", v });

test("hot cards: the newest RELEASED sets with three or more fresh cards, newest first, at most n", () => {
  const released = SETS.filter((s) => s.releaseDate <= "2026-12-19");
  const upcoming = SETS.find((s) => s.releaseDate > "2026-12-19");
  const sets: ChaseFile["sets"] = {};
  if (upcoming) sets[upcoming.slug] = [card(1, 9000), card(2, 8000), card(3, 7000)];
  sets[released[0].slug] = [card(4, 5000), card(5, 4000)]; // two cards: left out
  for (const s of released.slice(1, 5)) sets[s.slug] = [card(10, 3000), card(11, 2000), card(12, 1000)];
  const file: ChaseFile = { generatedAt: "2026-12-19T00:00:00Z", source: "test", sets };
  const out = hotCardSets(3, file, "2026-12-19", Date.parse("2026-12-19T12:00:00Z"));
  assert.deepEqual(out.map((x) => x.set.slug), released.slice(1, 4).map((s) => s.slug));
  assert.deepEqual([...new Set(out.map((x) => x.read))], ["2026-12-19T00:00:00Z"], "each set says when its prices were read");
  assert.equal(hotCardSets(3, file, "2026-12-19", Date.parse("2027-01-19T00:00:00Z")).length, 0, "stale prices: nothing");
});

test("PSA 10: eBay US is graded CCG cards; other eBay sites the search alone", () => {
  const us = new URL(ebayGradedCardUrl("Umbreon ex Prismatic Evolutions 161", "us", "product-chase-graded"));
  assert.equal(us.searchParams.get("_sacat"), "183454");
  assert.equal(us.searchParams.get("Graded"), "Yes");
  assert.match(us.searchParams.get("_nkw") ?? "", /PSA 10/);
  const au = new URL(ebayGradedCardUrl("Umbreon ex Prismatic Evolutions 161", "au", "product-chase-graded"));
  assert.equal(au.hostname, "www.ebay.com.au");
  assert.equal(au.searchParams.get("_sacat"), null);
});

test("every chase placement exists, the table carries PSA 10 for US$20+, the page is kept from Google and in the menu", () => {
  for (const p of ["set-chase-graded", "product-chase-graded", "merch-chase-graded", "hot-cards-tcgplayer", "hot-cards-ebay", "hot-cards-graded"]) assert.ok((PLACEMENTS as readonly string[]).includes(p), p);
  const comp = fs.readFileSync("src/components/ChaseCards.tsx", "utf8");
  assert.match(comp, /CHASE_GRADED_MIN_CENTS = 2000/);
  assert.match(comp, /PSA 10 \(Ad\)/);
  const page = fs.readFileSync("src/app/[region]/chase-cards/page.tsx", "utf8");
  // Until the owner lets Google have it, only Googlebot is told; the other regions repeat the same US-dollar cards, so no engine lists them.
  assert.match(page, /noindex: r\.region === "us" \? "google" : true/);
  assert.ok(navGroups("us", "2026-12-19").flatMap((g) => g.links).some((l) => l.href === "/us/chase-cards"));
});
