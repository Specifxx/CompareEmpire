// Rising and falling cards (lib/card-movers.ts, DECISIONS.md 2026-12-27).
import test from "node:test";
import assert from "node:assert/strict";
import { cardMovers, compareDays, moversFile, recentSets, snapshotOf } from "../src/lib/card-movers";
import { readMovers } from "../src/lib/card-prices-data";
import type { CardRow } from "../src/lib/card-prices";

const card = (id: number, p: Record<string, number>): CardRow => ({ id, s: `c${id}`, n: `Card ${id}`, no: "", r: null, p });

test("a printing is compared with itself, cheap cards and doubtful jumps are left out", () => {
  const now = [
    card(1, { Holofoil: 1200, "Reverse Holofoil": 900 }), // up 20%; the reverse holo has no before
    card(2, { Normal: 800 }), // down 20%
    card(3, { Normal: 400 }), // under the floor
    card(4, { Holofoil: 9000 }), // ten times: one sale, not a trend
    card(5, { Holofoil: 1000 }), // unchanged
    card(6, { Holofoil: 5000 }), // no before
  ];
  const { up, down } = cardMovers([{ set: "s", cards: now }], { 1: { Holofoil: 1000 }, 2: { Normal: 1000 }, 3: { Normal: 800 }, 4: { Holofoil: 900 }, 5: { Holofoil: 1000 } });
  assert.deepEqual(up.map((m) => [m.id, m.f, m.from, m.v, m.pct]), [[1, "Holofoil", 1000, 1200, 20]]);
  assert.deepEqual(down.map((m) => [m.id, m.pct]), [[2, -20]]);
});

test("the days compared: yesterday, and about a week; never a stale day called today's", () => {
  const days = ["2026-12-19", "2026-12-20", "2026-12-21", "2026-12-26", "2026-12-27"];
  assert.deepEqual(compareDays(days, "2026-12-27"), { d1: "2026-12-26", d7: "2026-12-20" });
  assert.deepEqual(compareDays(["2026-12-23"], "2026-12-27"), { d1: "", d7: "2026-12-23" });
  assert.deepEqual(compareDays([], "2026-12-27"), { d1: "", d7: "" });
});

test("only recent sets are compared, and a missing snapshot gives empty lists", () => {
  const sets = [{ set: "new", released: "2026-11-01", cards: [card(1, { Holofoil: 1200 })] }, { set: "old", released: "2003-01-01", cards: [card(2, { Holofoil: 1200 })] }, { set: "none", released: null, cards: [] }];
  assert.deepEqual(recentSets(sets, "2026-12-27").map((s) => s.set), ["new"]);
  const then = { 1: { Holofoil: 1000 }, 2: { Holofoil: 1000 } };
  const f = moversFile(sets, "2026-12-27", ["2026-12-20", "2026-12-26", "2026-12-27"], (d) => (d === "2026-12-20" ? then : null));
  assert.deepEqual(f.d7.up.map((m) => m.set), ["new"]);
  assert.deepEqual(f.d1.up, []);
  assert.deepEqual(Object.keys(snapshotOf([card(1, { Normal: 199 }), card(2, { Normal: 10, Holofoil: 200 })])), ["2"]);
});

test("the committed lists read, and every row says what it moved from", () => {
  const m = readMovers();
  assert.ok(m);
  for (const x of [...m.d7.up, ...m.d1.up]) assert.ok(x.pct > 0 && x.v > x.from, x.n);
  for (const x of [...m.d7.down, ...m.d1.down]) assert.ok(x.pct < 0 && x.v < x.from, x.n);
});
