import { test } from "node:test";
import assert from "node:assert/strict";
import { buildSearchUrl, type SearchSpec } from "../src/lib/ebay-api";
import { runImport } from "../src/lib/ebay-import";
import { relevantToProduct, typeFloor } from "../src/lib/ebay-normalise";
import {
  buildSweepIndex,
  HOT_SHARE,
  HOT_TYPE_QUERY,
  hotSetWords,
  hotSweepQueries,
  isFiller,
  marketplaceShares,
  SWEEP_SHARE,
  matchListing,
  refusedToday,
  setWordsIn,
  SWEEP_PAGE,
  SWEEP_QUERIES,
  SweepCollector,
  sweepMarketplace,
  sweepSignatureSets,
  sweepSpec,
  sweepVocabulary,
  sweepWithHot,
} from "../src/lib/ebay-sweep";
import type { PlanRow } from "../src/lib/ebay-store";
import { HOT_SET_QUERY, HOT_SETS } from "../src/lib/popular";
import { PRODUCT_TYPES } from "../src/lib/sealed-title";
import { fakeDb, harness, json, NOW, okToken, planRow, requestedReference, summary, withReference } from "./helpers/ebay-fakes";

// A small catalogue, as the store import files it (the real classifier makes the group keys).
function catalogue(): PlanRow[] {
  return [
    planRow("booster-box", "US", 16000, { name: "Surging Sparks Booster Box", productId: "bb" }),
    planRow("etb", "US", 5000, { name: "Surging Sparks Elite Trainer Box", productId: "etb" }),
    planRow("collection", "US", 4000, { name: "Charizard ex Premium Collection", productId: "chz" }),
    planRow("collection", "US", 12000, { name: "Charizard ex Super-Premium Collection", productId: "chz-super" }),
    planRow("tin", "US", 2000, { name: "151 - Mini Tin - Slowpoke & Sandshrew", productId: "tin-slow" }),
    planRow("tin", "US", 2000, { name: "151 - Mini Tin - Scyther & Weezing", productId: "tin-scy" }),
    planRow("blister", "US", 1500, { name: "Surging Sparks - 3 Pack Blister - Quagsire", productId: "bl-q" }),
    planRow("booster-pack", "US", 500, { name: "Surging Sparks Booster Pack", productId: "pack" }),
    planRow("etb", "AU", 9000, { name: "Surging Sparks Elite Trainer Box", productId: "etb" }),
  ];
}

const usIndex = () => {
  const rows = catalogue();
  return buildSweepIndex(rows, "EBAY_US", sweepVocabulary(rows));
};
const hit = (title: string) => {
  const m = matchListing(title, usIndex());
  return "product" in m ? m.product.productId : m.miss;
};

test("sweep matching: set products by their group key, whatever the seller adds", () => {
  assert.equal(hit("Pokemon TCG Surging Sparks Booster Box 36 Packs Factory Sealed FAST SHIP"), "bb");
  assert.equal(hit("IN HAND Pokemon Scarlet & Violet Surging Sparks Elite Trainer Box ETB Sealed"), "etb");
  assert.equal(hit("Pokemon Surging Sparks Sleeved Booster Pack Sealed"), "no-product", "a sleeved booster is not the plain pack product");
  assert.equal(hit("Pokemon Prismatic Evolutions Booster Bundle Sealed"), "no-product", "a product this marketplace does not list");
});

test("sweep matching: a collection, tin or blister needs all its words, and nothing that names another product", () => {
  assert.equal(hit("Pokemon TCG Charizard ex Premium Collection Box NEW SEALED"), "chz");
  assert.equal(hit("Pokemon Charizard ex Super Premium Collection Sealed"), "chz-super", "the most specific product wins");
  assert.equal(hit("Pokemon 151 Mini Tin Slowpoke Sandshrew Factory Sealed"), "tin-slow");
  assert.equal(hit("Pokemon TCG Scarlet & Violet 151 Mini Tin Scyther & Weezing 2 Packs"), "tin-scy");
  assert.equal(hit("Pokemon Surging Sparks 3 Pack Blister Quagsire Promo Coin Holo"), "bl-q", "promo-card words are filler");
  assert.equal(hit("Pokemon 151 Mini Tin Slowpoke Sandshrew Scyther"), "no-product", "a word that names another product makes it not this one");
  assert.equal(hit("Pokemon 151 Mini Tin"), "no-product", "no identifying word: which tin?");
});

test("sweep matching: a Special Collection listing never lands on the Premium Collection of the same Pokémon, whatever else it says", () => {
  const rows = [
    planRow("collection", "UK", 8500, { name: "Charizard ex Premium Collection", productId: "premium" }),
    planRow("collection", "UK", 5500, { name: "Charizard ex Special Collection", productId: "special" }),
  ];
  const ix = buildSweepIndex(rows, "EBAY_GB", sweepVocabulary(rows));
  const at = (t: string) => {
    const m = matchListing(t, ix);
    return "product" in m ? m.product.productId : m.miss;
  };
  for (const t of ["Pokemon TCG Charizard EX Special Collection Box - BNIB - Sealed", "BNIB Pokémon TCG - Charizard ex Special Collection Box #3", "Pokemon TCG: Charizard ex Special Collection Box - New Factory Sealed Ships Fast"]) assert.equal(at(t), "special", t);
  assert.notEqual(at("Pokémon Charizard ex Special Collection Kit Box w/ Oversized Card"), "premium");
  assert.equal(at("Pokemon TCG Charizard Ex Premium Collection, Sealed."), "premium");
});

test("stored rows today's rules refuse: neither matcher takes the title, or eBay's condition is not new; a row either one takes stays", () => {
  const rows = [
    planRow("etb", "US", 5900, { name: "Perfect Order Elite Trainer Box", productId: "etb" }),
    planRow("tin", "US", 1300, { name: "Kanto Power Mini Tin", productId: "tin" }),
    planRow("blister", "US", 1500, { name: "Surging Sparks - 3 Pack Blister - Quagsire", productId: "bl" }),
  ];
  const stored = (product: string, title: string, condition: string | null = "New/Factory Sealed") => ({ feed: `EBAY_US|item:${product}`, itemId: title, title, condition });
  const right = [
    stored("etb", "Pokémon TCG Mega Evolution Perfect Order Elite Trainer Box Unopened"),
    stored("etb", "Pokemon Perfect Order Elite Trainer Box ETB Sealed", "Ungraded"),
    stored("tin", "Pokemon TCG Kanto Power Mini Tin Factory Sealed", null),
    stored("bl", "Pokemon Surging Sparks 3 Pack Blister Quagsire Sealed"),
    stored("gone", "A product that has left the catalogue: the purge's"),
    { feed: "EBAY_US|chase", itemId: "c", title: "Charizard ex 199/165 PSA 10", condition: "Graded" },
  ];
  const wrong = [
    stored("etb", "Tyrunt Perfect Order Elite Trainer Box Perfect Order Elite Trainer Box Black Sta", "Graded"),
    stored("etb", "Pokemon Perfect Order: Tyrunt ETB Promo - Sealed", "Ungraded"),
    stored("tin", "Pokemon Kanto Power Mini Tin 5er Set Komplett Englisch NEU Sealed OVP", "Neu"),
    stored("bl", "Pokemon TCG Surging Sparks Elite Trainer Box Sealed"),
  ];
  assert.deepEqual(refusedToday([...right, ...wrong], rows).map((r) => r.title), wrong.map((r) => r.title));
});

test("sweep matching: lots, several units, random variants, Japanese naming and damage are never handed to a product", () => {
  for (const t of [
    "Pokemon TCG 151 Mini Tins (10-Pack) Slowpoke Sandshrew SEALED",
    "Pokemon 151 Mini Tin Slowpoke Sandshrew Full Set",
    "Pokemon 151 Mini Tin - One Variation Chosen At Random",
    "Pokemon Surging Sparks Booster Box x2 Sealed",
    "Pokemon Card Game MEGA Expansion Pack Surging Sparks Box",
    "Pokemon Surging Sparks Booster Box Sealed READ (DAMAGE)",
    "Pokemon Surging Sparks Booster Box Presale",
    "Japanese Pokemon Surging Sparks Booster Box",
    "Pokemon Surging Sparks Booster Box EMPTY",
  ])
    assert.equal(hit(t), "rejected", t);
});

test("filler: seller and shipping words are filler, set words only for a set the title names; product words never", () => {
  for (const w of ["fast", "nib", "coin", "holo", "express"]) assert.ok(isFiller(w), w);
  for (const w of ["mini", "super", "ex", "mega", "charizard", "pikachu", "slowpoke", "spc", "quick", "day", "moon", "ultra"]) assert.ok(!isFiller(w), w);
  const named = setWordsIn("Pokemon Victini Illustration Collection Black Bolt White Flare");
  for (const w of ["black", "bolt", "white", "flare"]) assert.ok(isFiller(w, named), w);
  assert.ok(!isFiller("moon", setWordsIn("Pokemon Moon Ball Tin")), "Moon Ball is not a set");
});

test("sweep matching: the reviewers' wrong matches stay refused (partials, multi-pack lots, case-fresh boxes, Japanese naming, other eras)", () => {
  const rows = [
    ...catalogue(),
    planRow("booster-box-case", "US", 90000, { name: "Surging Sparks Booster Box Case", productId: "bbcase" }),
    planRow("tin", "US", 60000, { name: "Mewtwo EX Tin 2012", productId: "mewtwo2012" }),
    planRow("tin", "US", 3000, { name: "Ultra Ball Tin", productId: "ultra" }),
    planRow("tin", "US", 3000, { name: "Pokemon GO - Ultra Ball Tin", productId: "ultra-go" }),
    planRow("etb", "US", 5000, { name: "Scarlet & Violet Elite Trainer Box", productId: "sv1etb" }),
    planRow("booster-pack", "US", 500, { name: "Scarlet & Violet 151 Booster Pack", productId: "151pack" }),
  ];
  const ix = buildSweepIndex(rows, "EBAY_US", sweepVocabulary(rows));
  const m = (t: string) => {
    const r = matchListing(t, ix);
    return "product" in r ? r.product.productId : r.miss;
  };
  for (const t of [
    "Pokemon Charizard ex Premium Collection Missing Promo",
    "Pokemon Charizard ex Premium Collection Without Packs",
    "Pokemon Charizard ex Premium Collection Coin Only",
    "Pokemon Charizard ex Premium Collection No Packs",
    "Pokemon 151 Mini Tins Lot Slowpoke Sandshrew",
    "Pokemon Surging Sparks 5 Booster Packs Sealed",
    "Pokemon Surging Sparks Booster Pack - 10 Packs",
    "Pokemon Surging Sparks Booster Packs (5 Packs)",
    "Pokemon Surging Sparks Booster Pack x10",
    "Pokemon Surging Sparks Booster Box Case Fresh",
    "Pokémon Card Game Scarlet & Violet 151 Booster Pack",
    "POKÉMON CARD GAME Scarlet & Violet Premium Trainer Box ex",
    "Pokemon Surging Sparks Booster Box - You Choose",
    "3 Promo Sealed Pokemon Surging Sparks Energy Packs From Elite Trainer Box",
    "Pokemon 151 Mini Tin Slowpoke Sandshrew - Choose Your Tin",
  ])
    assert.equal(m(t), "rejected", t);
  assert.notEqual(m("Pokemon Destined Rivals Mewtwo ex Tin"), "mewtwo2012", "a re-read that drops the year is not a signature");
  assert.notEqual(m("Pokemon Evolutions Charizard EX Box"), "chz", "a listing that names a set is only that set's product");
  assert.equal(m("Pokemon Ultra Ball Tin Sealed"), "ultra", "an unnamed listing takes the unnamed product, never the Pokémon GO one");
  const goOnly = rows.filter((r) => r.productId !== "ultra");
  const ix2 = buildSweepIndex(goOnly, "EBAY_US", sweepVocabulary(rows), sweepSignatureSets(rows)); // catalogue-wide, as the importer builds them
  const r2 = matchListing("Pokemon Ultra Ball Tin Sealed", ix2);
  assert.ok(!("product" in r2), "with only the GO tin listed here, an unnamed Ultra Ball tin is not assumed to be it (other sets share the words)");
  assert.equal(m("Pokemon Surging Sparks Booster Box (36 ct) Factory Sealed"), "bb", "a box's own pack count is not a lot");
  assert.equal(m("Pokemon Surging Sparks Booster Pack Sealed"), "pack");
});

test("collector: a 'New other' or 'Like New' condition is not a sealed product", () => {
  const c = new SweepCollector(usIndex(), NOW);
  c.addPage([
    summary("n1", "Pokemon Surging Sparks Booster Box", 150, "EBAY_US", { condition: "New other (see details)" }),
    summary("n2", "Pokemon Surging Sparks Booster Box", 150, "EBAY_US", { condition: "Like New" }),
    summary("n3", "Pokemon Surging Sparks Booster Box", 150, "EBAY_US", { condition: "Neu: Sonstige (siehe Arti" }),
  ]);
  assert.equal(c.stats.miss.condition, 3);
  assert.equal(c.feeds().size, 0);
});

test("collector: keeps lowest price first, de-duplicated, at most 8; refuses used, under-floor and unmatched listings; counts why", () => {
  const c = new SweepCollector(usIndex(), NOW);
  const page = [
    summary("1", "Pokemon Surging Sparks Booster Box Sealed", 150),
    summary("2", "Pokemon Surging Sparks Booster Box Sealed", 140),
    summary("2", "Pokemon Surging Sparks Booster Box Sealed", 140), // the same listing twice
    summary("3", "Pokemon Surging Sparks Booster Box Sealed", 20), // under the booster box floor
    summary("4", "Pokemon Surging Sparks Booster Box Sealed", 160, "EBAY_US", { condition: "Used" }),
    summary("5", "Pokemon Mystery Lot of cards", 50),
    summary("6", "Pokemon Charizard ex Premium Collection", 45),
  ];
  const gain = c.addPage(page);
  assert.equal(gain, 3);
  const feeds = c.feeds();
  assert.deepEqual(feeds.get("bb")!.map((i) => i.price.value), ["140.00", "150.00"]);
  assert.equal(feeds.get("chz")!.length, 1);
  assert.equal(c.stats.miss.floor, 1);
  assert.equal(c.stats.miss.condition, 1);
  assert.equal(c.stats.miss.rejected, 1);
  assert.equal(c.stats.matched, 3);
});

test("paging: 200 a page with the offset, round-robin across queries, stops at the end, when dry, at the budget and at eBay's depth", async () => {
  const spec = sweepSpec(SWEEP_QUERIES[0], "EBAY_US", 400);
  const u = new URL(buildSearchUrl(spec));
  assert.equal(u.searchParams.get("limit"), "200");
  assert.equal(u.searchParams.get("offset"), "400");
  assert.equal(u.searchParams.get("q"), "Pokemon elite trainer box");
  assert.equal(new URL(buildSearchUrl(sweepSpec(SWEEP_QUERIES[0], "EBAY_US", 0))).searchParams.get("offset"), null);

  // query A: two good pages then the end (a short page); query B: always the same listings (dry after its minimum); query C: errors
  const queries = [
    { key: "a", q: "booster box", types: ["booster-box"] as const },
    { key: "b", q: "elite trainer box", types: ["etb"] as const },
    { key: "c", q: "tin", types: ["tin"] as const },
  ];
  const seen: string[] = [];
  const c = new SweepCollector(usIndex(), NOW);
  const progress = await sweepMarketplace(
    c,
    50,
    async (s) => {
      seen.push(`${s.q}@${s.offset ?? 0}`);
      if (s.q.endsWith("tin")) throw new Error("boom");
      if (s.q.endsWith("booster box")) {
        const n = (s.offset ?? 0) / SWEEP_PAGE;
        const items = Array.from({ length: n < 2 ? SWEEP_PAGE : 3 }, (_, i) => summary(`a${n}-${i}`, "Pokemon Surging Sparks Booster Box Sealed", 150 + i));
        return { items, total: 403 };
      }
      return { items: Array.from({ length: SWEEP_PAGE }, () => summary("b-same", "Pokemon Surging Sparks Elite Trainer Box", 60)), total: 9000 };
    },
    { concurrency: 1, queries, isFatal: () => false },
  );
  const by = Object.fromEntries(progress.map((p) => [p.key, p]));
  assert.equal(by.a.stopped, "end");
  assert.equal(by.a.pages, 3);
  assert.equal(by.b.stopped, "dry");
  assert.equal(by.b.pages, 3, "page 1 gains; pages 2 and 3 gain nothing: dry after two");
  assert.equal(by.c.stopped, "error");
  assert.ok(seen.indexOf("Pokemon booster box@200") > seen.indexOf("Pokemon elite trainer box@0"), "round-robin: every query's first page before anyone's second");

  // the budget ends it
  const tight = await sweepMarketplace(new SweepCollector(usIndex(), NOW), 2, async () => ({ items: Array.from({ length: SWEEP_PAGE }, (_, i) => summary(`x${Math.random()}-${i}`, "Pokemon Surging Sparks Booster Box", 150)), total: 100000 }), {
    concurrency: 2,
    queries: [queries[0]],
  });
  assert.equal(tight[0].pages, 2);
  assert.equal(tight[0].stopped, "budget");
});

test("shares: the owner's fixed split (2026-11-10), the US first and largest, never more than the budget, unspent rolls forward", () => {
  const rows = [...catalogue(), ...Array.from({ length: 40 }, (_, i) => planRow("tin", "CA", 2000, { name: `Tin - Pikachu ${i}`, productId: `ca${i}` }))];
  const vocab = sweepVocabulary(rows);
  const ix = (["EBAY_US", "EBAY_AU", "EBAY_CA"] as const).map((m) => buildSweepIndex(rows, m, vocab));
  assert.deepEqual(ix.map((x) => x.products.length), [8, 1, 40]);
  // product counts no longer decide: Canada's 40 products do not outbid the US's 8
  const sh = marketplaceShares(ix, 1000);
  assert.ok([...sh.values()].reduce((a, b) => a + b, 0) <= 1000);
  assert.ok(sh.get("EBAY_US")! > sh.get("EBAY_AU")! && sh.get("EBAY_AU")! > sh.get("EBAY_CA")!, JSON.stringify([...sh]));
  // the default 2,100, asked again before each marketplace in MARKETPLACE_ORDER as the importer does: US 912 / UK 400 / EU 300 / AU 274 / CA 214
  const all = (["EBAY_US", "EBAY_GB", "EBAY_DE", "EBAY_AU", "EBAY_CA"] as const).map((marketplace) => ({ ...ix[0], marketplace }));
  assert.deepEqual(SWEEP_SHARE, { EBAY_US: 912, EBAY_GB: 400, EBAY_DE: 300, EBAY_AU: 274, EBAY_CA: 214 });
  const walk = (spentOf: (m: string, budget: number) => number) => {
    let left = 2100;
    const got: Record<string, number> = {};
    all.forEach((x, i) => {
      const b = marketplaceShares(all.slice(i), left).get(x.marketplace)!;
      got[x.marketplace] = b;
      left -= spentOf(x.marketplace, b);
    });
    return got;
  };
  assert.deepEqual(walk((_, b) => b), { EBAY_US: 912, EBAY_GB: 400, EBAY_DE: 300, EBAY_AU: 274, EBAY_CA: 214 });
  // eBay.de stops early: what it leaves goes on to Australia and Canada
  const short = walk((m, b) => (m === "EBAY_DE" ? 100 : b));
  assert.ok(short.EBAY_AU > 274 && short.EBAY_CA > 214, JSON.stringify(short));
});

// ─── hot sets (src/lib/popular.ts) ──────────────────────────────────────────────

function hotCatalogue(): PlanRow[] {
  return [
    planRow("etb", "US", 6000, { name: "30th Celebration Elite Trainer Box", productId: "c30-etb" }),
    planRow("pc-etb", "UK", 9000, { name: "30th Celebration Pokemon Center Elite Trainer Box", productId: "c30-pcetb" }),
    planRow("booster-pack", "US", 600, { name: "30th Celebration Booster Pack", productId: "c30-pack" }),
    planRow("upc", "US", 15000, { name: "30th Celebration Ultra-Premium Collection (Day)", productId: "c30-upc" }),
    planRow("collection", "US", 3000, { name: "30th Celebration Pikachu Premium Collection", productId: "c30-col" }),
    planRow("tin", "AU", 2000, { name: "30th Celebration Mini Tin - Pikachu", productId: "c30-tin" }), // an AU-only type still makes a query
    planRow("etb", "US", 5500, { name: "Pitch Black Elite Trainer Box", productId: "me5-etb" }),
    planRow("booster-box-case", "US", 90000, { name: "Pitch Black Booster Box Case", productId: "me5-case" }),
    planRow("booster-bundle", "US", 3000, { name: "Scarlet & Violet 151 Booster Bundle", productId: "151-bundle" }),
    planRow("booster-box", "US", 16000, { name: "Surging Sparks Booster Box", productId: "bb" }), // not a hot set
  ];
}

test("hot queries: per hot set in HOT_SETS order, one per product type the catalogue has for it; 30th Celebration is searched as '30th' and 151 as '151'", () => {
  assert.equal(HOT_SHARE, 0.5);
  assert.deepEqual(HOT_SETS.slice(0, 2), ["cel30", "me5"]);
  assert.equal(HOT_SET_QUERY.cel30, "30th");
  const qs = hotSweepQueries(hotCatalogue(), "2026-10-07");
  assert.deepEqual(
    qs.map((x) => [x.key, x.q, [...x.types]]),
    [
      ["hot-cel30-etb", "30th elite trainer box", ["etb", "pc-etb"]], // an ETB and a Pokémon Center ETB share one query
      ["hot-cel30-collection", "30th collection", ["upc", "collection"]],
      ["hot-cel30-tin", "30th tin", ["tin"]],
      ["hot-cel30-pack", "30th booster pack", ["booster-pack"]],
      ["hot-me5-etb", "pitch black elite trainer box", ["etb"]],
      ["hot-me5-box-case", "pitch black booster box case", ["booster-box-case"]],
      ["hot-sv3pt5-bundle", "151 booster bundle", ["booster-bundle"]],
    ],
  );
  assert.equal(new Set(qs.map((x) => x.q)).size, qs.length, "no query twice");
  assert.ok(!qs.some((x) => /surging/.test(x.q)), "only hot sets");
  // "Pokemon <words> <phrase>", 200 a page, the lowest floor of its types (the pack's for the pack query)
  const pack = qs.find((x) => x.key === "hot-cel30-pack")!;
  const u = new URL(buildSearchUrl(sweepSpec(pack, "EBAY_US", 0)));
  assert.equal(u.searchParams.get("q"), "Pokemon 30th booster pack");
  assert.equal(u.searchParams.get("limit"), "200");
  assert.equal(sweepSpec(qs[0], "EBAY_US", 0).minPrice, typeFloor("etb", "EBAY_US"), "the ETB's floor, lower than the Pokémon Center ETB's");
  // every phrase: a case is its box's phrase + "case"; collections and UPCs are "collection"; packs and sleeved boosters "booster pack"
  for (const t of PRODUCT_TYPES) assert.ok(HOT_TYPE_QUERY[t.key].phrase.length > 0, t.key);
  assert.equal(HOT_TYPE_QUERY["etb-case"].phrase, "elite trainer box case");
  assert.equal(HOT_TYPE_QUERY["booster-bundle-case"].phrase, "booster bundle case");
  assert.equal(HOT_TYPE_QUERY["sleeved-booster"].phrase, "booster pack");
  assert.equal(HOT_TYPE_QUERY["build-battle-stadium"].phrase, "build battle");
  // a hot set that is not out yet is skipped (30th Celebration came out on 2026-09-16)
  const before = hotSweepQueries(hotCatalogue(), "2026-09-01");
  assert.ok(!before.some((x) => x.key.startsWith("hot-cel30")));
  assert.equal(before[0].key, "hot-me5-etb");
  // an unknown code, or a hot set the catalogue has nothing of, makes no query
  assert.deepEqual(hotSweepQueries(hotCatalogue(), "2026-10-07", ["nope", "me4"]), []);
  assert.equal(hotSetWords("sv8pt5"), "prismatic evolutions");
  assert.equal(hotSetWords("pgo"), "pokemon go", "accents folded");
  assert.equal(hotSetWords("sv1"), "scarlet violet", "'&' dropped");
  assert.equal(hotSetWords("cel30"), "30th");
  assert.equal(hotSetWords("nope"), null);
});

test("the hot pass runs first, with at most half the marketplace's share; the general queries get the rest", async () => {
  const hot = hotSweepQueries(hotCatalogue(), "2026-10-07");
  const general = SWEEP_QUERIES.slice(0, 4);
  const seen: string[] = [];
  // a collector whose every page gains (no query runs dry): only the budget and the order are under test here
  const ix = () => ({ index: { marketplace: "EBAY_US" }, addPage: () => 1 }) as unknown as SweepCollector;
  const endless = async (s: SearchSpec) => {
    seen.push(s.q);
    return { items: Array.from({ length: SWEEP_PAGE }, () => ({})), total: 100_000 };
  };
  const hotQs = new Set(hot.map((x) => `Pokemon ${x.q}`));
  const r = await sweepWithHot(ix(), 41, endless, { concurrency: 3, hot, queries: general });
  const lastHot = seen.findLastIndex((q) => hotQs.has(q));
  const firstGeneral = seen.findIndex((q) => !hotQs.has(q));
  assert.ok(lastHot < firstGeneral, "every hot page before the first general one");
  assert.equal(r.hot.reduce((a, p) => a + p.pages, 0), 20, "half of 41, rounded down");
  assert.equal(r.general.reduce((a, p) => a + p.pages, 0), 21, "the rest");
  assert.equal(seen.length, 41, "never past the share");
  assert.equal(seen[0], "Pokemon 30th elite trainer box", "30th Celebration first");
  // round-robin inside the hot pass: every hot query's first page before any second page
  assert.deepEqual(seen.slice(0, hot.length).sort(), [...hotQs].sort());
  // a hot pass that ends early leaves the rest of the share to the general queries
  const short = async (s: SearchSpec) => (hotQs.has(s.q) ? { items: [], total: 0 } : endless(s));
  const r2 = await sweepWithHot(ix(), 41, short, { concurrency: 1, hot, queries: general });
  assert.equal(r2.hot.reduce((a, p) => a + p.pages, 0), hot.length);
  assert.equal(r2.general.reduce((a, p) => a + p.pages, 0), 41 - hot.length);
  // what the hot pass really cost (the importer's count, retries included) comes off the general pass
  let calls = 0;
  const retrying = async (s: SearchSpec) => {
    calls += hotQs.has(s.q) ? 2 : 1; // every hot page needed a retry
    return endless(s);
  };
  const r3 = await sweepWithHot(ix(), 40, retrying, { concurrency: 1, hot, queries: general, spent: () => calls });
  assert.equal(r3.hot.reduce((a, p) => a + p.pages, 0), 20);
  assert.equal(r3.general.reduce((a, p) => a + p.pages, 0), 0, "20 hot pages cost 40 calls: nothing left");
  assert.equal(calls, 40);
  // no hot query (no hot product in the catalogue): the whole share for the general queries
  const r4 = await sweepWithHot(ix(), 10, endless, { concurrency: 1, hot: [], queries: general });
  assert.deepEqual([r4.hot.length, r4.general.reduce((a, p) => a + p.pages, 0)], [0, 10]);
  // once the run is over (a 429 elsewhere), the general pass does not start
  const r5 = await sweepWithHot(ix(), 10, endless, { concurrency: 1, hot, queries: general, shouldStop: () => true });
  assert.deepEqual(r5.general, []);
});

test("run: the sweep writes an item feed for every product with two or more listings, then per-product searches fill only what it missed", async () => {
  const rows = catalogue();
  const db = fakeDb(rows);
  const h = harness((url, init) => {
    if (url.includes("/oauth2/token")) return okToken();
    const u = new URL(url);
    const q = u.searchParams.get("q") ?? "";
    const offset = Number(u.searchParams.get("offset") ?? 0);
    const ref = requestedReference(init);
    if (q === "Pokemon booster box" && offset === 0)
      return json({ total: 3, itemSummaries: withReference([summary("s1", "Pokemon Surging Sparks Booster Box Sealed", 150), summary("s2", "Pokemon Surging Sparks Booster Box", 145), summary("s3", "Pokemon Surging Sparks Booster Box 36 packs", 155)], ref) });
    if (q === "Pokemon tin" && offset === 0)
      return json({ total: 2, itemSummaries: withReference([summary("t1", "Pokemon 151 Mini Tin Slowpoke Sandshrew", 25), summary("t2", "Pokemon 151 Mini Tin Slowpoke & Sandshrew Sealed", 22)], ref) });
    if (q.startsWith("Pokemon Surging Sparks Elite Trainer Box"))
      return json({ total: 2, itemSummaries: withReference([summary("e1", "Pokemon Surging Sparks Elite Trainer Box", 60), summary("e2", "Pokemon Surging Sparks Elite Trainer Box ETB", 58)], ref) });
    return json({ total: 0, itemSummaries: [] });
  });
  const logs: string[] = [];
  const s = await runImport({ db, api: h.deps, env: { EBAY_SWEEP_CALLS: "200" }, log: (l) => logs.push(l) }, { only: ["sweep", "items"] });
  assert.equal(s.stopped, null, logs.join("\n"));
  // the sweep covered the booster box and the tin in the US
  assert.ok(db.feeds.has("EBAY_US|item:bb"));
  assert.deepEqual(db.feeds.get("EBAY_US|item:bb")!.items.map((i) => i.price.value), ["145.00", "150.00", "155.00"]);
  assert.ok(db.feeds.has("EBAY_US|item:tin-slow"));
  assert.ok(!db.feeds.has("EBAY_US|item:tin-scy"), "nothing found: no feed");
  // the per-product search ran for the eligible ETB the sweep did not cover, and never for the box it did
  const itemSearches = h.searches().map((c) => new URL(c.url).searchParams.get("q"));
  assert.ok(itemSearches.some((q) => q?.startsWith("Pokemon Surging Sparks Elite Trainer Box")));
  assert.ok(!itemSearches.some((q) => q === "Pokemon Surging Sparks Booster Box"));
  assert.ok(db.feeds.has("EBAY_US|item:etb"));
  assert.equal(s.buckets.items.covered >= 1, true);
  // every sweep link is eBay's own, tagged with the item feed's reference
  for (const it of db.feeds.get("EBAY_US|item:bb")!.items) assert.equal(new URL(it.url).searchParams.get("customid"), "dex-us-item");
  // budget: every search reserved, never more than the cap
  assert.equal([...db.days.values()].reduce((a, b) => a + b, 0), h.searches().length);
  assert.ok(s.sweep.some((m) => m.marketplace === "EBAY_US" && m.written >= 2));
});

test("run: a 429 during the sweep stops the run, keeps what the sweep already found, and buys no per-product search", async () => {
  const rows = catalogue();
  const db = fakeDb(rows);
  let n = 0;
  const h = harness((url, init) => {
    if (url.includes("/oauth2/token")) return okToken();
    n++;
    if (n === 1) return json({ total: 2, itemSummaries: withReference([summary("e1", "Pokemon Surging Sparks Elite Trainer Box", 60), summary("e2", "Pokemon Surging Sparks Elite Trainer Box ETB", 58)], requestedReference(init)) });
    return json({ errors: [] }, 429, { "retry-after": "60" });
  });
  const s = await runImport({ db, api: h.deps, env: { EBAY_SWEEP_CALLS: "100" }, log: () => {} }, { only: ["sweep", "items"], concurrency: 1 });
  assert.equal(s.stopped, "rate-limited");
  assert.ok(db.feeds.has("EBAY_US|item:etb"), "the page that came back is written");
  assert.equal(s.buckets.items.planned, 0);
});

test("sweep matching: a one-pack blister of a Pokémon we do not know is never the set's bare checklane blister", () => {
  const rows = [
    planRow("blister", "US", 900, { name: "Chaos Rising Premium Checklane Blister", productId: "bare" }),
    planRow("blister", "US", 700, { name: "Chaos Rising Checklane - Toxel", productId: "toxel" }),
  ];
  const ix = buildSweepIndex(rows, "EBAY_US", sweepVocabulary(rows));
  const at = (t: string) => {
    const m = matchListing(t, ix);
    return "product" in m ? m.product.productId : m.miss;
  };
  assert.equal(at("Pokemon Chaos Rising Single Pack Blister Toxel Sealed"), "toxel");
  assert.equal(at("Pokemon Chaos Rising Single Pack Blister Toxell"), "no-product");
  assert.equal(at("Pokemon Chaos Rising Premium Checklane Blister Sealed"), "bare");
});

test("sweep matching: a premium checklane blister is never the plain one", () => {
  const plain = planRow("blister", "US", 700, { name: "Pitch Black Checklane Blister", productId: "plain" });
  const premium = planRow("blister", "US", 1700, { name: "Pitch Black Premium Checklane Blister", productId: "premium" });
  const at = (rows: (typeof plain)[], t: string) => {
    const m = matchListing(t, buildSweepIndex(rows, "EBAY_US", sweepVocabulary(rows)));
    return "product" in m ? m.product.productId : m.miss;
  };
  const listing = "Pokemon TCG Pitch Black Premium Checklane Blister New Sealed";
  assert.equal(at([plain, premium], listing), "premium");
  assert.equal(at([plain], listing), "no-product");
  // Whatever else the title says, on a sweep and on the product's own search.
  for (const t of ["Pokemon Pitch Black Premium Checklane Blister Mint", "NEW SEALED Pokémon TCG Pitch Black Premium Checklane Blister Set A (See Details)"]) {
    assert.notEqual(at([plain, premium], t), "plain", t);
    assert.equal(relevantToProduct(t, { groupKey: plain.groupKey, type: "blister", setCode: "me5" }), false, t);
  }
  assert.equal(at([plain, premium], "Pokemon TCG Pitch Black Checklane Blister New Sealed"), "plain");
  assert.equal(at([plain, premium], "Pokemon TCG Pitch Black Single Pack Blister New Sealed"), "plain");
});
