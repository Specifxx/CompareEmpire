// Is a box worth opening (lib/box-ev, content/box-odds.ts, DECISIONS.md 2026-12-27): every rate has a source, every slot adds up, every
// rarity a set prints is priced or named as left out, and the sums and the simulation agree.
import test from "node:test";
import assert from "node:assert/strict";
import { BOX_ODDS } from "../src/content/box-odds";
import { boxWorthAnswer, boxValueAnswer, partsText } from "../src/lib/answer-lines";
import { boxKindOf, boxValuePaths } from "../src/lib/box-ev/links";
import { KIND_PACKS, resolveSetBoxes } from "../src/lib/box-ev/load";
import { boxEv, counted, simulate } from "../src/lib/box-ev/model";
import { asBooster, KIND_LABEL, perBoxText, typedPrice } from "../src/lib/box-ev/shared";
import { boxView } from "../src/lib/box-ev/view";
import { packsForLabel } from "../src/lib/packs";
import { readSet } from "../src/lib/card-prices-data";
import { SET_BY_CODE } from "../src/lib/sets";

test("every set's rates have a source, a count and slots that add up to a whole card", () => {
  for (const o of BOX_ODDS) {
    assert.ok(SET_BY_CODE.get(o.code), `${o.code} is a set of ours`);
    assert.match(o.source, /^https:\/\//);
    assert.match(o.packs, /\d/);
    assert.match(o.read, /^\d{4}-\d\d-\d\d$/);
    for (const s of o.slots) {
      const sum = s.outcomes.reduce((t, x) => t + x.pct, 0);
      assert.ok(Math.abs(sum - 100) < 1e-6, `${o.code} ${s.label}: ${sum}`);
      for (const x of s.outcomes) {
        assert.ok(x.pct >= 0, `${o.code} ${x.label}`);
        if (!x.pick) assert.equal(x.pct, 0, `${o.code} ${x.label}: an uncounted rarity adds nothing`);
      }
    }
  }
});

test("every counted rarity finds its cards, and every rarity the set prints is counted or named as left out", () => {
  for (const o of BOX_ODDS) {
    const b = Object.values(resolveSetBoxes(o)!.boxes)[0]!;
    for (const s of b.slots) for (const x of s.outcomes) if (x.p) assert.ok(x.cards.length > 0, `${o.code} ${x.label} has cards`);
    const known = new Set(o.slots.flatMap((s) => s.outcomes.flatMap((x) => (x.pick ? x.pick.r : [x.label]))));
    const printed = new Set(readSet(o.group).filter((c) => c.r && /^\d+\/\d+$/.test(c.no ?? "")).map((c) => c.r!));
    for (const r of printed) assert.ok(known.has(r) || /promo|code card/i.test(r), `${o.code}: ${r} is neither counted nor named`);
  }
});

test("a box holds the packs lib/packs.ts says it does", () => {
  for (const o of BOX_ODDS) for (const k of o.kinds) assert.equal(packsForLabel(KIND_LABEL[k], o.code), KIND_PACKS[k], `${o.code} ${k}`);
});

test("the average, the simulation and the browser's copy agree", () => {
  const b = resolveSetBoxes(BOX_ODDS.find((o) => o.code === "me3")!)!.boxes.box!;
  const ev = boxEv(b, 100);
  const sim = simulate(b, 4000, 7, 100);
  const mean = sim.reduce((t, x) => t + x, 0) / sim.length;
  assert.ok(Math.abs(mean - ev) / ev < 0.08, `${mean} against ${ev}`);
  assert.ok(Math.abs(boxEv(asBooster(boxView("box", b)), 100) - ev) < 1);
  assert.ok(boxEv(b, 500) < ev && ev < boxEv(b, 0));
  assert.equal(counted(99, 100), 0);
});

test("a typed price reads the way people write one", () => {
  assert.equal(typedPrice("$159.99"), 15999);
  assert.equal(typedPrice("159,99"), 15999);
  assert.equal(typedPrice("1,200"), 120000);
  for (const x of ["", "abc", "0", "-"]) assert.equal(typedPrice(x), null);
});

test("words: pulls per box, the answer lines, the links", () => {
  assert.equal(perBoxText(7.56, "box"), "7.6 in a box");
  assert.equal(perBoxText(0.05, "bundle"), "1 in 20 bundles");
  assert.match(partsText(boxValueAnswer({ name: "X Booster Box", ev: 9700, price: 16000 }, "2026-12-27")), /^None pays for itself on average\. The closest on 27 Dec 2026: X Booster Box, with US\$97 .* US\$160 \(61% back\)\.$/);
  assert.match(partsText(boxWorthAnswer("X Booster Box", 20000, 16000, "2026-12-27")), /^On average, yes: /);
  assert.equal(boxKindOf("me3", "Booster Box"), "box");
  assert.equal(boxKindOf("me3", "Elite Trainer Box"), null);
  assert.equal(boxKindOf("me2pt5", "Booster Box"), null);
  assert.equal(boxValuePaths().length, BOX_ODDS.length + 1);
});
