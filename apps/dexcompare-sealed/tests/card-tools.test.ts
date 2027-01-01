// The card value lookup and the set checklist (owner, 2027-01-01: "we need to be offering more valuable resources for Pokemon"):
// src/lib/set-cost.ts, /api/cards/find, /api/cards/set/<slug>. Fixed rows, then a look at the committed files.
import { test } from "node:test";
import assert from "node:assert/strict";
import { findCards, readSetCosts, readSets } from "../src/lib/card-prices-data";
import type { SearchRow } from "../src/lib/card-prices";
import { byPrintedNumber, checklist, costOf, hasItem, printedTotal, setCost, setInHash, toggleItem, type CheckRow } from "../src/lib/set-cost";
import { GET as find } from "../src/app/api/cards/find/route";
import { GET as setRoute } from "../src/app/api/cards/set/[set]/route";

const ROWS: CheckRow[] = [
  [1, "Bulbasaur", "001/003", "Common", { Normal: 10, "Reverse Holofoil": 30 }],
  [2, "Ivysaur", "002/003", "Uncommon", { Normal: 20 }],
  [3, "Ivysaur (Master Ball Pattern)", "002/003", "Uncommon", { Holofoil: 900 }],
  [4, "Venusaur ex", "003/003", "Double Rare", {}],
  [5, "Venusaur ex", "004/003", "Special Illustration Rare", { Holofoil: 5000 }],
];

test("three totals: the main set, every number at its cheapest printing, every printing; a card with no price is counted, never guessed", () => {
  assert.equal(printedTotal(ROWS), 3);
  assert.deepEqual(costOf(checklist(ROWS, "main")), { cards: 3, cents: 30, unpriced: 1 });
  assert.deepEqual(costOf(checklist(ROWS, "every")), { cards: 4, cents: 5030, unpriced: 1 });
  assert.deepEqual(costOf(checklist(ROWS, "master")), { cards: 6, cents: 5960, unpriced: 1 });
  assert.equal(setCost({ slug: "x", name: "X", released: null }, ROWS), null, "too small and too unpriced for the table");
});

test("promos share no printed total: every card is its own line", () => {
  const promos: CheckRow[] = [[1, "A", "", null, { Normal: 5 }], [2, "B", "", null, { Normal: 6 }], [3, "C", "SWSH001", null, { Normal: 7 }]];
  assert.equal(printedTotal(promos), null);
  assert.equal(checklist(promos, "every").length, 3);
  assert.equal(checklist(promos, "main").length, 0);
});

test("a tick: any printing of a number counts for the set, each printing for itself in a master set; unticking forgets them all", () => {
  const ivy = checklist(ROWS, "every")[1];
  const ball = checklist(ROWS, "master").find((i) => i.id === 3)!;
  const have = toggleItem(new Set(), ball);
  assert.deepEqual([...have], ["3|Holofoil"]);
  assert.ok(hasItem(have, ivy));
  assert.ok(!hasItem(have, checklist(ROWS, "master").find((i) => i.id === 2)!));
  assert.equal(toggleItem(have, ivy).size, 0);
  const bare = checklist(ROWS, "every")[2];
  assert.ok(hasItem(toggleItem(new Set(), bare), bare), "a card with no price can be ticked");
});

test("a printed number matches both halves, so the set is the right one", () => {
  const s: SearchRow[] = [["base", "a", "Charizard", "004/102", 500, 1], ["other", "b", "Charmander", "004/165", 9, 2], ["tg", "c", "Pikachu", "TG05/TG30", 7, 3]];
  assert.deepEqual(byPrintedNumber(s, "4/102")!.map((r) => r[5]), [1]);
  assert.deepEqual(byPrintedNumber(s, "#004/165")!.map((r) => r[5]), [2]);
  assert.deepEqual(byPrintedNumber(s, "pikachu tg5/tg30")!.map((r) => r[5]), [3]);
  assert.deepEqual(byPrintedNumber(s, "pikachu 4/102"), []);
  assert.equal(byPrintedNumber(s, "charizard"), null);
  assert.equal(setInHash("#me06-delta-reign"), "me06-delta-reign");
  assert.equal(setInHash("#../x"), null);
});

test("the committed files: 4/102 is the Base Set Charizard, the table holds real expansions only, in date order, with sane totals", () => {
  const r = findCards("4/102", 24);
  assert.ok(r.cards.length && r.cards.every((c) => /^0*4\/102$/.test(c.no)), JSON.stringify(r.cards.map((c) => c.no)));
  assert.ok(r.cards.some((c) => c.n.startsWith("Charizard")));
  assert.ok(findCards("charizard", 24).cards.length > 5, "a name alone still works");
  const t = readSetCosts();
  assert.ok(t.length >= 40, `${t.length} sets`);
  assert.ok(!t.some((s) => /promo|prize pack|battle academy|trading card game classic/i.test(s.name)), "no promo lists");
  for (const s of t) assert.ok(s.main.cents > 0 && s.main.cents <= s.every.cents && s.every.cents <= s.master.cents, s.name);
  const days = t.map((s) => s.released ?? "");
  assert.deepEqual(days, [...days].sort().reverse(), "newest first");
});

test("the two routes: kept by the CDN, noindex, 404 for a set that does not exist", async () => {
  const a = await find(new Request("https://x.test/api/cards/find?q=199/165"));
  assert.match(a.headers.get("Vercel-CDN-Cache-Control") ?? "", /s-maxage=86400/);
  assert.equal(a.headers.get("X-Robots-Tag"), "noindex");
  assert.ok((await a.json()).cards.length > 0);
  assert.deepEqual(await (await find(new Request("https://x.test/api/cards/find?q=a"))).json(), { cards: [], total: 0 });
  assert.equal((await setRoute(new Request("https://x.test"), { params: { set: "nope" } })).status, 404);
  assert.equal((await setRoute(new Request("https://x.test"), { params: { set: readSets().sets[0].slug } })).status, 200);
});
