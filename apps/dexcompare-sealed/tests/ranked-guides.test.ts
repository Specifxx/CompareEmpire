// The ranked guides' rules (src/content/guides/ranked.ts, 2026-12-23): what is ranked and in which order, the picks, whose price is
// named, and the title that carries the country and the month of the last read of the prices.
import { test } from "node:test";
import assert from "node:assert/strict";
import * as React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { GUIDE_BY_SLUG, guidePageTitle, rankedGuideFor } from "../src/content/guides";
import { emptyGuideData } from "../src/content/guides/data";
import { GUIDE_MODULES } from "../src/content/guides/modules";
import { BOX, bestFacts, cardName, dearest, ETB, FEW_STORES, MIN_STORES, namedSlugs, offTypical, PC_ETB, rankedPlan, rankedRows, sellerOf, type RankedInput } from "../src/content/guides/ranked";
import type { ProductCardData } from "../src/lib/data";
import { REGIONS } from "../src/lib/regions";
import { SET_BY_CODE } from "../src/lib/sets";

(globalThis as unknown as { React: typeof React }).React = React; // the guides' JSX, under tsx's classic runtime

const TODAY = "2026-12-23";
const card = (setCode: string, productType: string, cents: number | null, stores: number, more: Partial<ProductCardData> = {}): ProductCardData => ({
  slug: `${SET_BY_CODE.get(setCode)!.slug}-${productType.toLowerCase().replace(/[^a-z]+/g, "-")}`,
  name: `${SET_BY_CODE.get(setCode)!.name} ${productType}`,
  productType,
  setCode,
  imageUrl: null,
  lowestPriceCents: cents,
  inStockStores: stores,
  listedStores: stores,
  marketplaceOpen: false,
  medianOpenCents: cents ? Math.round(cents * 1.1) : null,
  releaseDate: SET_BY_CODE.get(setCode)!.releaseDate,
  ...more,
});
const input = (cards: ProductCardData[], more: Partial<RankedInput> = {}): RankedInput => ({ cards, today: TODAY, ...more });
const slugs = (rows: readonly { p: ProductCardData }[]) => rows.map((x) => x.p.slug);
const pickOf = (d: RankedInput, kind: "box" | "etb" = "box") => Object.fromEntries(rankedPlan(kind, d).picks.map((k) => [k.key, k.x.p.slug]));

/** The US on 23 December 2026: its real booster boxes, prices and store counts. */
const US_BOXES = [
  card("me6", BOX, 14999, 92),
  card("me3", BOX, 14999, 75),
  card("me4", BOX, 15999, 69),
  card("me5", BOX, 16499, 81),
  card("sv9", BOX, 18499, 51),
  card("swsh5", BOX, 26999, 9),
  card("me1", BOX, 27999, 15),
  card("sv4", BOX, 28299, 10),
  card("sv8", BOX, 28799, 28),
  card("me2", BOX, 33000, 20, { marketplaceOpen: true }),
  card("me7", BOX, 15995, 13),
];
const CHASE = {
  "phantasmal-flames": [{ id: 1, n: "Mega Charizard X ex - 125/094", no: "125/094", r: null, v: 51627 }],
  "delta-reign": [{ id: 2, n: "Mega Rayquaza ex - 138/103", no: "138/103", r: null, v: 24772 }],
  "surging-sparks": [{ id: 3, n: "Pikachu ex - 238/191", no: "238/191", r: null, v: 20800 }],
};

test("the ranking is price per pack among released boxes plenty of stores have; a tie goes to the one more stores have", () => {
  const plan = rankedPlan("box", input(US_BOXES));
  assert.equal(plan.need, MIN_STORES);
  assert.deepEqual(slugs(plan.ranking).slice(0, 4), ["delta-reign-booster-box", "perfect-order-booster-box", "chaos-rising-booster-box", "pitch-black-booster-box"]);
  assert.equal(plan.ranking[0].packs, 36);
  assert.ok(!slugs(plan.ranking).includes("flowing-fists-booster-box"), "a pre-order is never ranked against a box you can have now");
  assert.deepEqual(slugs(plan.preorders), ["flowing-fists-booster-box"]);
  // Elite Trainer Boxes hold different numbers of packs: 8 packs at $56 are dearer than 9 at $60.
  const etb = rankedPlan("etb", input([card("swsh5", ETB, 5600, 6), card("me5", ETB, 6000, 6)]));
  assert.deepEqual(slugs(etb.ranking), ["pitch-black-elite-trainer-box", "battle-styles-elite-trainer-box"]);
});

test("one shop's odd price can't top the list; where few boxes reach five stores, three are enough", () => {
  const odd = card("swsh12", BOX, 9900, 1);
  assert.equal(slugs(rankedRows([...US_BOXES, odd], BOX, TODAY))[0], odd.slug, "the lowest price of all");
  assert.ok(!slugs(rankedPlan("box", input([...US_BOXES, odd])).ranking).includes(odd.slug));
  const uk = rankedPlan("box", input([card("me6", BOX, 15000, 13), card("me3", BOX, 16500, 5), card("sv9", BOX, 19500, 4), card("me1", BOX, 12000, 2)]));
  assert.equal(uk.need, FEW_STORES);
  assert.deepEqual(slugs(uk.ranking), ["delta-reign-booster-box", "perfect-order-booster-box", "journey-together-booster-box"]);
});

test("a price far below what the middle store asks tops nothing, however many stores have the box", () => {
  // One of 40 stores lists a half box, or the wrong product: US$79.99 where the middle store asks US$259.
  const wrong = card("sv6", BOX, 7999, 40, { medianOpenCents: 25900 });
  assert.ok(!slugs(rankedPlan("box", input([...US_BOXES, wrong])).ranking).includes(wrong.slug));
  const early = card("me7", BOX, 7999, 13, { medianOpenCents: 17999 });
  assert.equal(pickOf(input([...US_BOXES.slice(0, 10), early])).preorder, undefined);
  // A real one of 23 December: Destined Rivals in Europe, €268.45 against €399.99 at the middle store.
  const sale = card("sv10", BOX, 26845, 15, { medianOpenCents: 39999 });
  assert.ok(slugs(rankedPlan("box", input([...US_BOXES, sale])).ranking).includes(sale.slug));
});

test("a product with no set, no known pack count or no price is not ranked", () => {
  assert.deepEqual(rankedRows([card("me6", BOX, null, 9), card("me6", BOX, 15000, 9, { setCode: null }), card("me6", "Tin", 2000, 30)], BOX, TODAY), []);
});

test("the picks: each by its own rule, never the same box twice", () => {
  const d = input(US_BOXES, { chase: CHASE, typical: { "surging-sparks-booster-box": 33000 } });
  assert.deepEqual(pickOf(d), {
    best: "delta-reign-booster-box",
    next: "perfect-order-booster-box",
    chase: "phantasmal-flames-booster-box",
    older: "journey-together-booster-box",
    under: "surging-sparks-booster-box",
    preorder: "flowing-fists-booster-box",
  });
  // Australia the same day: the newest set is not among the two cheapest, so it gets a line of its own.
  const au = input([card("me3", BOX, 25195, 27), card("me4", BOX, 26995, 32), card("me6", BOX, 29999, 31)]);
  assert.equal(pickOf(au).newest, "delta-reign-booster-box");
  const seen = rankedPlan("box", d).picks.map((k) => k.x.p.slug);
  assert.equal(new Set(seen).size, seen.length);
});

test("the pick far under its typical price: not a likely wrong listing, not a collector's box", () => {
  const typical = { "surging-sparks-booster-box": 60000 };
  assert.equal(pickOf(input(US_BOXES, { typical })).under, "surging-sparks-booster-box");
  // Under three quarters of the middle store: the likeliest wrong listing.
  const odd = US_BOXES.map((p) => (p.slug === "surging-sparks-booster-box" ? { ...p, medianOpenCents: 40000 } : p));
  assert.equal(pickOf(input(odd, { typical })).under, undefined);
  // Canada, 23 December 2026: Ultra Prism at C$2,236, 11% under its typical price, was the pick. It is far outside the table's ten.
  const old = card("sm5", BOX, 223622, 6);
  const alone = { typical: { [old.slug]: 249999 } };
  assert.equal(pickOf(input([...US_BOXES.slice(0, 5), old], alone)).under, old.slug);
  const more = ["sv1", "sv2", "sv6"].map((c, i) => card(c, BOX, 40000 + i, 9));
  assert.equal(pickOf(input([...US_BOXES, ...more, old], alone)).under, undefined);
});

test("Elite Trainer Boxes: a set with no booster box and the Pokémon Center version have their own picks", () => {
  const d = input([
    card("me4", ETB, 5800, 67, { marketplaceOpen: true }),
    card("me3", ETB, 5901, 62),
    card("me6", ETB, 5998, 101),
    card("cel30", ETB, 9895, 57),
    card("sv8pt5", ETB, 11900, 55),
    card("me3", PC_ETB, 9997, 31),
    card("me7", ETB, 6995, 10),
  ], { chase: { "prismatic-evolutions": [{ id: 4, n: "Umbreon ex - 161/131", no: "161/131", r: null, v: 101154 }] } });
  const picks = pickOf(d, "etb");
  assert.equal(picks.newest, "delta-reign-elite-trainer-box");
  assert.equal(picks.noBox, "30th-celebration-elite-trainer-box");
  assert.equal(picks.chase, "prismatic-evolutions-elite-trainer-box");
  assert.equal(picks.center, "perfect-order-pok-mon-center-elite-trainer-box");
  assert.equal(picks.older, undefined, "that one is the booster box guide's");
});

test("a store is named only when its price explains the lowest one; TCGplayer only in the US", () => {
  const [x] = rankedRows([card("me4", ETB, 5800, 67, { marketplaceOpen: true })], ETB, TODAY);
  const at = (cents: number) => input([], { cheapestAt: { "chaos-rising-elite-trainer-box": { store: "Time Travelers Online", cents } } });
  assert.deepEqual(sellerOf(x, at(5800), "US"), { store: { name: "Time Travelers Online", cents: 5800 }, tcgplayer: false });
  assert.deepEqual(sellerOf(x, at(6499), "US"), { store: { name: "Time Travelers Online", cents: 6499 }, tcgplayer: true });
  assert.deepEqual(sellerOf(x, at(6499), "CA"), { store: null, tcgplayer: false });
  assert.deepEqual(sellerOf(x, input([]), "US"), { store: null, tcgplayer: false });
  const plan = rankedPlan("box", input(US_BOXES));
  assert.deepEqual(bestFacts(plan, input([], { cheapestAt: { "delta-reign-booster-box": { store: "Black Vault Gaming", cents: 14999 } } }), "US", 1), [
    { name: "Delta Reign", cents: 14999, perPack: 417, stores: 92, store: { name: "Black Vault Gaming", cents: 14999 }, tcgplayer: false },
  ]);
  assert.ok(namedSlugs(plan).length <= 12);
  assert.ok(namedSlugs(plan).includes("flowing-fists-booster-box"));
});

test("prices away from typical: 5% or more, furthest under first, furthest over last", () => {
  const typical = { "delta-reign-booster-box": 16179, "perfect-order-booster-box": 15000, "paradox-rift-booster-box": 26738, "phantasmal-flames-booster-box": 34900, "battle-styles-booster-box": 20000 };
  const plan = rankedPlan("box", input(US_BOXES));
  assert.deepEqual(
    offTypical(plan, input(US_BOXES, { typical })).map((o) => [o.x.set.name, o.pct]),
    [["Delta Reign", -7], ["Phantasmal Flames", -5], ["Paradox Rift", 6], ["Battle Styles", 35]],
  );
});

test("a pick says when its box has been cheaper lately", () => {
  // The UK, 23 December 2026: the first Elite Trainer Box costs £69.95 and its typical price over the last 30 days is £59.99.
  const page = (typical: number) =>
    renderToStaticMarkup(
      React.createElement(GUIDE_MODULES["best-pokemon-elite-trainer-boxes-to-buy"].Body, {
        r: REGIONS.uk,
        data: { ...emptyGuideData(TODAY, `${TODAY}T01:26:00.000Z`), cards: [card("me6", ETB, 6995, 4), card("sv10", ETB, 7999, 6), card("me4", ETB, 8000, 5)], typical: { "delta-reign-elite-trainer-box": typical } },
      }),
    ).replace(/<[^>]+>/g, "");
  assert.match(page(5999), /out since 6 November 2026\. It has been cheaper lately: its 30-day typical price here is £59\.99\./);
  assert.doesNotMatch(page(6700), /cheaper lately/, "a few percent over is no news");
});

test("card names as people say them, each once", () => {
  assert.equal(cardName("Mega Rayquaza ex - 138/103"), "Mega Rayquaza ex");
  assert.equal(cardName("Tyranitar V (Alternate Full Art)"), "Tyranitar V");
  assert.equal(cardName("Ho-Oh ex"), "Ho-Oh ex");
  const chase = { "delta-reign": [{ id: 1, n: "Mega Rayquaza ex - 138/103", no: "", r: null, v: 24772 }, { id: 2, n: "Mega Rayquaza ex - 120/103", no: "", r: null, v: 11000 }, { id: 3, n: "Raikou ex", no: "", r: null, v: 9225 }] };
  assert.deepEqual(dearest(input([], { chase }), { slug: "delta-reign" }, 2), [{ name: "Mega Rayquaza ex", cents: 24772 }, { name: "Raikou ex", cents: 9225 }]);
});

test("the title names the country and the month the prices were read, and fits a <title>", () => {
  const g = GUIDE_BY_SLUG.get("best-pokemon-booster-boxes-to-buy")!;
  const etb = GUIDE_BY_SLUG.get("best-pokemon-elite-trainer-boxes-to-buy")!;
  const read = "2026-12-23T00:47:00.000Z";
  assert.equal(guidePageTitle(g, REGIONS.us, read), "Best Pokémon Booster Boxes to Buy Right Now (December 2026)");
  assert.equal(guidePageTitle(g, REGIONS.uk, read), "Best Pokémon Booster Boxes to Buy in the UK (December 2026)");
  assert.equal(guidePageTitle(g, REGIONS.nz, "2027-01-02T00:47:00.000Z"), "Best Pokémon Booster Boxes to Buy in New Zealand (January 2027)");
  assert.equal(guidePageTitle(g, REGIONS.us, null), g.title, "no read yet: no month");
  for (const x of [g, etb])
    for (const region of x.regions === "all" ? [] : x.regions)
      for (const month of ["2026-09-10", "2027-02-10"]) {
        const t = guidePageTitle(x, REGIONS[region], `${month}T00:00:00.000Z`);
        assert.ok(t.length <= 65, `${t.length}: ${t}`);
        assert.match(t, /\((Sep|September|Feb|February) 202[67]\)$/);
      }
  // Every other guide keeps the title it has: no month, whatever the prices' date.
  const other = GUIDE_BY_SLUG.get("cheapest-pokemon-booster-box")!;
  assert.doesNotMatch(guidePageTitle(other, REGIONS.us, read), /2026/);
});

test("a type's page links the guide that ranks it, where there is one", () => {
  assert.equal(rankedGuideFor("booster-box", "au")?.slug, "best-pokemon-booster-boxes-to-buy");
  assert.equal(rankedGuideFor("etb", "uk")?.slug, "best-pokemon-elite-trainer-boxes-to-buy");
  assert.equal(rankedGuideFor("etb", "au"), null, "Australia has its own guide");
  assert.equal(rankedGuideFor("booster-box", "ae"), null, "no store there has a booster box");
  assert.equal(rankedGuideFor("tin", "us"), null);
});
