import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { gzipSync } from "node:zlib";
import { BOX_ODDS } from "../src/content/box-odds";
import { SET_BY_CODE } from "../src/lib/sets";
import { resolveSetBoxes } from "../src/lib/box-ev/load";
import { boxEv } from "../src/lib/box-ev/model";
import { packData } from "../src/lib/box-ev/opener";
import { packSource, viewSource, withEdits } from "../src/lib/box-ev/rip";
import { asBooster } from "../src/lib/box-ev/shared";
import { boxView } from "../src/lib/box-ev/view";
import { applied, change, copies, deal, editable, packValue, rng } from "../src/components/rip/kit";

// The pack opener and Edit values on the box-worth page: counted rates, real cards, one set of numbers for both.

const sets = BOX_ODDS.map((o) => {
  const set = SET_BY_CODE.get(o.code)!;
  const boxes = resolveSetBoxes(o)!.boxes;
  return { code: o.code, slug: set.slug, name: set.name, kinds: o.kinds, boxes, products: o.kinds.map((k) => ({ kind: k, packs: boxes[k]!.packs, price: null })) };
});

test("the opener's average is the page's own, for every box and bundle we can value", () => {
  for (const s of sets) {
    const d = packData(s.code)!;
    const src = packSource(s.slug, d, s.products);
    const a = applied(src, null);
    for (const p of a.products) assert.ok(Math.abs(packValue(src, a.slots, 100) * p.packs - boxEv(s.boxes[p.key as "box"]!, 100)) < 1, `${s.code} ${p.key}`);
    for (const x of src.slots) assert.ok(Math.abs(x.picks.reduce((t, p) => t + p.w, 0) - 1) < 1e-6, `${s.code} ${x.label}`);
    assert.ok(d.cards.every((c) => c[0] > 0 && c[1] && c[2].includes("/")), "every card has a photo, a name and a page");
    assert.ok(gzipSync(JSON.stringify(d)).length < 40_000, "small enough to fetch");
    assert.equal(deal(src, src.slots, rng(5)).length, src.slots.length);
  }
});

test("the calculator and the opener are one source, so one set of edits fits both", () => {
  for (const s of sets)
    for (const kind of s.kinds) {
      const v = boxView(kind, s.boxes[kind]!);
      const calc = viewSource(s.slug, s.name, v, s.products);
      const open = packSource(s.slug, packData(s.code)!, s.products);
      assert.equal(calc.src.id, open.id);
      assert.deepEqual(calc.src.slots, open.slots);
      assert.equal(withEdits(v, calc, null), v, "ours is untouched");
      assert.deepEqual(withEdits(v, calc, change(null, "packs", kind, v.packs)).hits, v.hits, "the same packs give the same pulls");
      const k = "Double Rare";
      assert.ok(editable(open.slots).includes(k));
      let e = change(null, "odds", k, copies(open.slots)[k] * 2);
      e = change(e, "packs", kind, 10);
      const mine = withEdits(v, calc, e);
      assert.equal(mine.packs, 10);
      const was = v.hits.find((h) => h.label === k)!.perBox / v.packs;
      assert.ok(Math.abs(mine.hits.find((h) => h.label === k)!.perBox / 10 - was * 2) < 1e-6, "what you pull follows");
      assert.ok(Math.abs(boxEv(asBooster(mine), 100) - packValue(open, applied(open, e).slots, 100) * 10) < 1, `${s.code} ${kind}: the page follows the edit`);
    }
});

test("the cards are never in the page's HTML", () => {
  assert.doesNotMatch(readFileSync("src/app/[region]/box-value/[set]/page.tsx", "utf8"), /packData|packSource/);
  assert.match(readFileSync("src/components/box-worth/OpenPacks.tsx", "utf8"), /IntersectionObserver/);
});
