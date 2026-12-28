import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { boxesTitledAsPacks, demotePlaceholderPrices, demoteSuspectStores, distrustRead, dormantStores, dropHighOutliers, dropLowOutliers, dropUnlistedOptions, floorReport, isBorrowedPhoto, joinedName, nextPhoto, offerRef, photoOwner, pickName, planMoves, priceOf, rankImages, refuseOtherCurrency, rowsFromReads, sourcesFor, tcgPhotoKeys, type ImportRow, type StoreRead, type UnderFloor } from "../src/lib/importer";
import { readShopifyCollection } from "../src/lib/feeds";
import { headlineOffer, offerStock, openStoreCount, rankOffers, OFFER_STALE_MS } from "../src/lib/sealed-offers";
import type { FeedProduct } from "../src/lib/feeds";
import { regionFromCountry } from "../src/lib/regions";
import { feedCountry, STORES, STORE_BY_KEY, TCGPLAYER, type StoreConfig } from "../src/lib/stores";
import { boxOfPack, identify, isIdentity, type SealedIdentity } from "../src/lib/sealed-title";

const store: StoreConfig = { key: "s1", name: "Store One", base: "https://s1.example", market: "AU", platform: "shopify", country: "AU", collections: ["pokemon"] };

function prod(id: string, title: string, variants: [number, boolean][]): FeedProduct {
  return { id, title, url: `https://s1.example/products/${id}`, imageUrl: null, currency: null, variants: variants.map(([priceCents, available]) => ({ priceCents, available })) };
}

const BOOSTER_BOX = identify("Pokemon Surging Sparks Booster Box") as SealedIdentity;

test("price: cheapest AVAILABLE variant, never a sub-floor deposit variant", () => {
  const p = prod("a", "Surging Sparks Booster Box", [[100, true], [26995, true], [24995, false]]);
  assert.deepEqual(priceOf(p, 10500, BOOSTER_BOX), { priceCents: 26995, inStock: true });
  const sold = prod("b", "Surging Sparks Booster Box", [[26995, false], [25995, false]]);
  assert.deepEqual(priceOf(sold, 10500, BOOSTER_BOX), { priceCents: 25995, inStock: false });
  assert.equal(priceOf(prod("c", "x", [[500, true]]), 10500, BOOSTER_BOX), null);
});

test("price: a multi-unit option is never the product's price", () => {
  const tin = prod("t", "Pokemon 30th Celebration Mini Tin", []);
  tin.variants = [
    { priceCents: 2995, available: false, title: "Single Tin" },
    { priceCents: 27999, available: true, title: "Display (10 Tins)" },
  ];
  assert.deepEqual(priceOf(tin, 600, { ...BOOSTER_BOX, type: "tin", groupKey: "tin|cel30|mini" }), { priceCents: 2995, inStock: false });
  const one = prod("o", "Pokemon Surging Sparks Booster Box", []);
  one.variants = [{ priceCents: 26995, available: true, title: "Default Title" }];
  assert.deepEqual(priceOf(one, 10500, BOOSTER_BOX), { priceCents: 26995, inStock: true });
});

test("price: a damaged-box variant is never the product's price", () => {
  const etb = prod("d", "Pokémon Destined Rivals Elite Trainer Box", []);
  etb.variants = [
    { priceCents: 21995, available: true, title: "Damaged Box" },
    { priceCents: 24995, available: true, title: "Standard" },
  ];
  assert.deepEqual(priceOf(etb, 10500, { ...BOOSTER_BOX, type: "etb", groupKey: "sv10|etb" }), { priceCents: 24995, inStock: true });
  etb.variants = [{ priceCents: 21995, available: true, title: "Minor box damage" }, { priceCents: 22995, available: true, title: "Dented" }];
  assert.equal(priceOf(etb, 10500, { ...BOOSTER_BOX, type: "etb", groupKey: "sv10|etb" }), null);
});

test("what sells for less than its kind has a floor of its own; what is far too cheap is still no price", () => {
  const cents = (title: string, priceCents: number, market: "US" | "CA" = "US") => rowsFromReads({ ...store, market }, [{ handle: "pokemon", ok: true, products: [prod("x", title, [[priceCents, true]])] }]).map((r) => [r.identity.groupKey, r.priceCents]);
  assert.deepEqual(cents("Pokemon TCG: 2026 Deck Crafter's Collection", 599), [["collection|-|crafter", 599]]);
  assert.deepEqual(cents("Pokemon Deck Crafter's Collection [Meowth ex]", 500), [["collection|-|crafter-ex-meowth", 500]]);
  assert.deepEqual(cents("Pokemon: Deck Crafter's Collection (Meowth)", 699), [["collection|-|crafter-ex-meowth", 699]]);
  assert.deepEqual(cents("Pokémon TCG: Mega Evolution - Pitch Black - Deck Crafter's Collection", 999), [["collection|-|crafter", 999]]);
  assert.deepEqual(cents("Pokemon Deck Crafter's Collection", 100), []);
  assert.deepEqual(cents("Pokemon TCG: Charizard ex Special Collection", 599), []);
  assert.deepEqual(cents("Pokemon ME07 Flowing Fists Checklane Blister", 598, "CA"), [["blister|me7|checklane", 598]]);
  assert.deepEqual(cents("Pokemon TCG: Mega Evolution Pitch Black Checklane Bister ME05", 499), [["blister|me5|checklane", 499]]);
  assert.deepEqual(cents("Pokemon Flowing Fists Checklane", 100, "CA"), []);
  assert.deepEqual(cents("Pokemon Flowing Fists Premium Checklane Blister", 499), []);
});

test("the run's log says which prices the type floors kept off the pages, product by product", () => {
  const blister = "Pokemon TCG: Mega Evolution - Delta Reign 3-Pack Blister";
  const shop = (key: string, products: FeedProduct[]): StoreRead => {
    const ca = { ...store, key, market: "CA" as const };
    const underFloor: UnderFloor[] = [];
    return { store: ca, ok: true, error: null, rows: rowsFromReads(ca, [{ handle: "pokemon", ok: true, products }], {}, underFloor), underFloor, products: products.length, rediscovered: false, ms: 0 };
  };
  const box = prod("ssp", "Pokemon Surging Sparks Booster Box", [[26995, true]]);
  const key = (identify(blister) as SealedIdentity).groupKey;
  const reads = [
    shop("a", [prod("v", blister, [[599, true]])]),
    shop("b", [prod("v", blister, [[649, true]])]),
    // Two prices: the page keeps the one over the floor, and the log still says the cheaper one.
    shop("c", [prod("v", blister, [[625, true], [899, true]])]),
    shop("d", [prod("v", blister, [[499, false]]), box]),
  ];
  assert.deepEqual(reads.map((r) => r.rows.map((x) => x.priceCents)), [[], [], [899], [26995]]);
  assert.deepEqual(floorReport(reads), [
    "priced under their type's floor, so not shown at that price: 4 listings of 1 products, 3 of them in stock",
    `  ${key}: 4 listings, 3 in stock`,
    "::group::every listing under its floor",
    `  ${key} | CA a | 599 | ${blister}`,
    `  ${key} | CA b | 649 | ${blister}`,
    `  ${key} | CA c | 625 | ${blister}`,
    `  ${key} | CA d | 499 sold out | ${blister}`,
    "::endgroup::",
  ]);
  assert.deepEqual(floorReport([shop("e", [box])]), [], "nothing under a floor: nothing to say");
});

test("a listing that sells the pack and the box is a row on both pages, each opening its own option", () => {
  // pastimesports.ca, 2026-12-22.
  const listing = prod("pokemon-sword-shield-vivid-voltage-booster-box", "Pokemon Vivid Voltage Booster Pack/Box", []);
  listing.imageUrl = "https://cdn.shopify.com/vivid-voltage.jpg";
  listing.variants = [
    { id: 40000000011, priceCents: 39999, available: true, title: "Box" },
    { id: 40000000012, priceCents: 1299, available: true, title: "Pack" },
    { id: 40000000013, priceCents: 1299, available: false, title: "Sleeved Booster Pack" },
    { id: 40000000014, priceCents: 139999, available: false, title: "Sleeved Booster Pack Case (144 packs)" },
  ];
  const tally = {};
  const read = (products: FeedProduct[]) => rowsFromReads({ ...store, market: "CA", country: "CA" }, [{ handle: "pokemon", ok: true, products }], tally);
  const seen = (products: FeedProduct[]) => read(products).map((r) => [r.identity.groupKey, r.title, r.priceCents, r.inStock, r.url.split("/products/")[1], r.imageUrl && "photo"]);
  assert.deepEqual(seen([listing]), [
    ["swsh4|booster-pack", "Pokemon Vivid Voltage Booster Pack/Box", 1299, true, "pokemon-sword-shield-vivid-voltage-booster-box?variant=40000000012", "photo"],
    // One photo for both: it is only sure to show what the title says.
    ["swsh4|booster-box", "Vivid Voltage Booster Box", 39999, true, "pokemon-sword-shield-vivid-voltage-booster-box?variant=40000000011", null],
    ["swsh4|sleeved-booster", "Vivid Voltage Sleeved Booster", 1299, false, "pokemon-sword-shield-vivid-voltage-booster-box", null],
  ]);
  assert.deepEqual(tally, { other: 3, placed: 2 }); // nobody else sells 144 sleeved packs as one product
  // The shop's own listing of the box is cheaper: one row a product.
  assert.deepEqual(seen([listing, prod("vv-box", "Pokemon Vivid Voltage Booster Box", [[38999, true]])]).map((r) => [r[0], r[2]]), [["swsh4|booster-pack", 1299], ["swsh4|booster-box", 38999], ["swsh4|sleeved-booster", 1299]]);
  // At the same price the shop's own listing of it wins: that one has its photo.
  const own = { ...prod("vv-box", "Pokemon Vivid Voltage Booster Box", [[39999, true]]), imageUrl: "https://cdn.shopify.com/vv-box.jpg" };
  for (const products of [[listing, own], [own, listing]]) assert.deepEqual(seen(products).find((r) => r[0] === "swsh4|booster-box"), ["swsh4|booster-box", "Pokemon Vivid Voltage Booster Box", 39999, true, "vv-box", "photo"]);
  // Nobody can order from it: no page.
  assert.deepEqual(read([{ ...listing, pickupOnly: true }]), []);
});

test("a sold-out option is a row on a page we have, never the start of one", () => {
  // bananagames.ca sold its last Unified Minds case years ago; the box's listing still has the option.
  const read = (key: string, title: string, options: [title: string, cents: number, available: boolean][]): StoreRead => {
    const p = prod("p", title, []);
    p.variants = options.map(([t, priceCents, available], i) => ({ id: 40000000021 + i, title: t, priceCents, available }));
    const s: StoreConfig = { ...store, key, market: "CA", country: "CA" };
    return { store: s, ok: true, error: null, products: 1, rediscovered: false, ms: 0, rows: rowsFromReads(s, [{ handle: "pokemon", ok: true, products: [p] }]) };
  };
  const box = "Pokemon Unified Minds Booster Box";
  const soldOut = () => read("a", box, [["Unit", 576495, false], ["Case", 3458970, false]]);
  const keys = (reads: StoreRead[]) => reads.map((r) => r.rows.map((row) => row.identity.groupKey));
  const both = ["sm11|booster-box", "sm11|booster-box-case"];

  let reads = [soldOut()];
  assert.deepEqual(keys(reads), [both]);
  assert.equal(dropUnlistedOptions(reads, new Set()), 1);
  assert.deepEqual(keys(reads), [["sm11|booster-box"]]); // the box is the listing's own product, sold out or not
  // Not when we list the case already, when another shop lists it on its own, or when a shop has it.
  assert.equal(dropUnlistedOptions([soldOut()], new Set(["sm11|booster-box-case"])), 0);
  reads = [soldOut(), read("b", "Pokemon Unified Minds Booster Box Case", [["Default Title", 2999970, false]])];
  assert.equal(dropUnlistedOptions(reads, new Set()), 0);
  assert.deepEqual(keys(reads), [both, ["sm11|booster-box-case"]]);
  assert.equal(dropUnlistedOptions([soldOut(), read("b", box, [["Unit", 599999, true], ["Case", 2999970, true]])], new Set()), 0);
});

test("a store keeps its best listing per product: in stock beats cheaper-but-sold-out", () => {
  const rows = rowsFromReads(store, [
    {
      handle: "pokemon",
      ok: true,
      products: [
        prod("etb-1", "Pokémon Surging Sparks Elite Trainer Box", [[7995, false]]),
        prod("etb-2", "Surging Sparks ETB (Pikachu)", [[8995, true]]),
        prod("single", "Pikachu ex 238/191 Surging Sparks", [[5000, true]]),
      ],
    },
  ]);
  assert.equal(rows.length, 1);
  assert.equal(rows[0].identity.groupKey, "sv8|etb");
  assert.equal(rows[0].priceCents, 8995);
  assert.equal(rows[0].inStock, true);
});

test("titles in a non-Pokémon collection must say Pokémon", () => {
  const rows = rowsFromReads(store, [
    { handle: "pre-orders", ok: true, products: [prod("x", "Surging Sparks Booster Box", [[26995, true]]), prod("y", "Pokemon Surging Sparks Booster Box", [[26995, true]])] },
  ]);
  assert.deepEqual(rows.map((r) => r.title), ["Pokemon Surging Sparks Booster Box"]);
});

test("a hand-checked Pokémon-only collection is read like a Pokémon one; another game named outright is still refused", () => {
  // Real titles from Elite4TCG's "booster-boxes" collection (probed 2026-11-21): the shop drops "Pokémon" from its own names.
  const products = [
    prod("a", "Delta Reign Booster Box", [[19000, true]]),
    prod("b", "Chaos Rising Booster Box", [[17025, true]]),
    prod("c", "Yu-Gi-Oh! Magnificent Monsters Box", [[2900, true]]),
    prod("d", "Shard Bugs TCG: Infestation Booster Box", [[6000, true]]),
    prod("e", "Palworld Legends Awaken Booster Box", [[3800, true]]),
  ];
  const read = { handle: "booster-boxes", ok: true, products };
  assert.deepEqual(rowsFromReads({ ...store, market: "US", country: "US" }, [read]), []);
  const checked = rowsFromReads({ ...store, market: "US", country: "US", collections: ["booster-boxes"], pokemonCollections: ["booster-boxes"] }, [read]);
  assert.deepEqual(checked.map((r) => r.identity.groupKey).sort(), ["me4|booster-box", "me6|booster-box"]);
});

test("pokemonCollections only names collections the store reads", () => {
  for (const s of STORES) for (const h of s.pokemonCollections ?? []) assert.ok(s.collections.includes(h), `${s.key}: ${h}`);
});

test("in-stock listings far below the market median are dropped", () => {
  const mk = (key: string, price: number): StoreRead => ({
    store: { ...store, key },
    ok: true,
    error: null,
    products: 1,
    rediscovered: false,
    ms: 0,
    rows: rowsFromReads({ ...store, key }, [{ handle: "pokemon", ok: true, products: [prod("p", "Pokemon Charizard Ultra-Premium Collection", [[price, true]])] }]),
  });
  // A$89.95 against A$600+ for the same UPC: a mislisting. A$299.95 is a big
  // discount, but stores do sell old stock at old prices, so it stays.
  const reads = [mk("a", 59995), mk("b", 61995), mk("c", 64995), mk("d", 8995), mk("e", 29995)];
  assert.equal(dropLowOutliers(reads), 1);
  assert.equal(reads[3].rows.length, 0);
  assert.equal(reads[4].rows.length, 1);
});

/** A store read of one in-stock listing per title. */
function readOf(key: string, items: { title: string; cents: number; inStock?: boolean; market?: string }[]): StoreRead {
  const s = { ...store, key, market: (items[0]?.market ?? "AU") as StoreConfig["market"] };
  const products = items.map((it, i) => prod(`${key}-${i}`, it.title, [[it.cents, it.inStock ?? true]]));
  const packs: ImportRow[] = [];
  const rows = rowsFromReads(s, [{ handle: "pokemon", ok: true, products }], {}, [], packs);
  return { store: s, ok: true, error: null, products: products.length, rediscovered: false, ms: 0, rows, packs };
}

test("in-stock listings far above the market median are dropped: packs, blisters and bundles at 4x, boxes and ETBs of recent sets at 3x", () => {
  const today = new Date("2026-09-28T00:00:00Z");
  const reads = [
    // "Perfect Order Booster Pack x 50 (LIVE)" is refused by identify(); a plain pack at 50x the median is the same lot in disguise.
    readOf("a", [{ title: "Perfect Order Booster Pack", cents: 599 }, { title: "Pitch Black Booster Box", cents: 27000 }, { title: "Evolving Skies Booster Box", cents: 90000 }]),
    readOf("b", [{ title: "Perfect Order Booster Pack", cents: 649 }, { title: "Pitch Black Booster Box", cents: 28000 }, { title: "Evolving Skies Booster Box", cents: 95000 }]),
    readOf("c", [{ title: "Perfect Order Booster Pack", cents: 699 }, { title: "Pitch Black Booster Box", cents: 29000 }, { title: "Evolving Skies Booster Box", cents: 100000 }]),
    readOf("d", [
      { title: "Perfect Order Booster Pack", cents: 29999 }, // 46x: dropped
      { title: "Pitch Black Booster Box", cents: 99000 }, // 3.5x, set released 2026-07: dropped
      { title: "Evolving Skies Booster Box", cents: 350000 }, // 3.7x, but Evolving Skies is from 2021: kept
    ]),
    readOf("e", [{ title: "Perfect Order Booster Pack", cents: 2300 }]), // 3.5x a pack: under the 4x bar, kept
  ];
  assert.equal(dropHighOutliers(reads, today), 2);
  assert.deepEqual(reads[3].rows.map((r) => r.identity.groupKey), ["swsh7|booster-box"]);
  assert.equal(reads[4].rows.length, 1);
  // Sold-out asks are not judged (and don't make the median).
  const sold = [readOf("x", [{ title: "Perfect Order Booster Pack", cents: 29999, inStock: false }]), ...reads.slice(0, 3)];
  assert.equal(dropHighOutliers(sold, today), 0);
});

test("a store with five or more in-stock prices under half the market median is written as sold out", () => {
  const items = ["Surging Sparks Elite Trainer Box", "Paradox Rift Elite Trainer Box", "Obsidian Flames Elite Trainer Box", "Paldea Evolved Elite Trainer Box", "Temporal Forces Elite Trainer Box", "Twilight Masquerade Elite Trainer Box"];
  const market = (key: string, cents: number) => readOf(key, items.map((title) => ({ title, cents })));
  const reads = [market("a", 12000), market("b", 13000), market("c", 14000), market("depot", 5000), readOf("once", [{ title: "Surging Sparks Elite Trainer Box", cents: 5000 }])];
  assert.deepEqual(demoteSuspectStores(reads), [{ store: "depot", low: 6 }]);
  assert.ok(reads[3].rows.every((r) => !r.inStock), "its rows stay, as sold out");
  assert.ok(reads[4].rows.every((r) => r.inStock), "one cheap listing is a deal, not a pattern");
  assert.ok(reads[0].rows.every((r) => r.inStock));
});

test("a cheap store is not a suspect store: 5 low prices among many ordinary ones", () => {
  const sets = ["Surging Sparks", "Paradox Rift", "Obsidian Flames", "Paldea Evolved", "Temporal Forces", "Twilight Masquerade", "Stellar Crown", "Silver Tempest", "Journey Together", "Destined Rivals"];
  const items = sets.flatMap((s) => [`${s} Elite Trainer Box`, `${s} Booster Box`, `${s} Booster Bundle`]);
  const market = (key: string, cents: number) => readOf(key, items.map((title) => ({ title, cents })));
  const cheap = readOf(
    "discounter",
    items.map((title, k) => ({ title, cents: k < 5 ? 14000 : 30000 })),
  );
  const reads = [market("a", 30000), market("b", 31000), market("c", 32000), cheap];
  assert.equal(cheap.rows.length, 30);
  assert.deepEqual(demoteSuspectStores(reads), []);
  assert.ok(cheap.rows.every((r) => r.inStock));
});

test("a store is asked for its prices in a country that pays in its market's currency", () => {
  for (const s of STORES.filter((x) => x.platform === "shopify")) {
    const region = regionFromCountry(feedCountry(s));
    assert.equal(region?.toUpperCase(), s.market, `${s.key} (${s.market}) is asked for ${feedCountry(s)}`);
  }
  // Homes in złoty and Danish crowns: asked for Germany, shown under their own country.
  assert.equal(feedCountry(STORE_BY_KEY.get("cardhorizon")!), "DE");
  assert.equal(STORE_BY_KEY.get("cardhorizon")!.country, "PL");
  assert.equal(feedCountry({ market: "EU", country: "DK" }), "DE");
  assert.equal(feedCountry({ market: "EU", country: "IT" }), "IT");
  assert.equal(feedCountry({ market: "UK", country: "GB" }), "GB");
  assert.equal(feedCountry({ market: "AE", country: "AE" }), "AE");
});

test("a store whose prices are all several times everyone else's was read in another currency: its read is refused", () => {
  // Card Horizon, 2026-12-22: the euro price times 3.7, in złoty.
  const items = [
    { title: "Surging Sparks Booster Bundle", cents: 4500 },
    { title: "Prismatic Evolutions Elite Trainer Box", cents: 12000 },
    { title: "Destined Rivals Booster Box", cents: 25000 },
    { title: "Journey Together Elite Trainer Box", cents: 6500 },
    { title: "Perfect Order Booster Pack", cents: 599 },
    { title: "Pitch Black Booster Box", cents: 17000 },
  ];
  const shop = (key: string, times: number) => ({ ...readOf(key, items.map((i) => ({ title: i.title, cents: Math.round(i.cents * times), market: "EU" }))) });
  const reads = [shop("a", 1), shop("b", 1.1), shop("zloty", 3.7), shop("dear", 2.1)];
  const refused = refuseOtherCurrency(reads);
  assert.deepEqual(refused.map((r) => r.store), ["zloty"]);
  assert.equal(reads[2].ok, false);
  assert.deepEqual(reads[2].rows, []);
  assert.match(reads[2].error!, /another currency than EUR/);
  assert.ok(reads[3].ok && reads[3].rows.length === items.length, "a dear store is only dear");
  // Five old boxes at a collector's price among a normal stock are not another currency.
  const more = ["Surging Sparks", "Paradox Rift", "Obsidian Flames", "Paldea Evolved", "Temporal Forces", "Twilight Masquerade", "Stellar Crown", "Silver Tempest", "Journey Together", "Destined Rivals", "Lost Origin"].map((x) => `${x} Elite Trainer Box`);
  const plain = (key: string, cents: (i: number) => number) => readOf(key, more.map((title, i) => ({ title, cents: cents(i), market: "EU" })));
  const mixed = [plain("a", () => 6000), plain("b", () => 6500), plain("collector", (i) => (i < 5 ? 30000 : 6200))];
  assert.deepEqual(refuseOtherCurrency(mixed), []);
  // Two stores alone settle nothing.
  assert.deepEqual(refuseOtherCurrency([shop("a", 1), shop("zloty", 3.7)]), []);
});

test("dormant: 20+ listings and none in stock; small or selling stores and TCGplayer are not", () => {
  const counts = new Map([
    ["gatheringgames", { listed: 285, inStock: 0 }],
    ["cardtribe", { listed: 21, inStock: 0 }],
    ["tiny", { listed: 19, inStock: 0 }],
    ["busy", { listed: 300, inStock: 1 }],
    ["tcgplayer", { listed: 1500, inStock: 0 }],
  ]);
  assert.deepEqual([...dormantStores(counts)].sort(), ["cardtribe", "gatheringgames"].filter((k) => STORES.some((s) => s.key === k)).sort());
});

test("images: TCGplayer's photo first, then a store photo named for the product, then the largest", () => {
  const words = ["surging", "sparks", "pikachu"];
  const generic = { url: "https://cdn.shopify.com/s/files/1/pokemon-banner.jpg", marketplace: false, area: 4_000_000, words };
  const named = { url: "https://cdn.shopify.com/s/files/1/Surging-Sparks-ETB_pikachu.png?v=1", marketplace: false, area: 500_000, words };
  const small = { url: "https://cdn.shopify.com/s/files/1/etb.jpg", marketplace: false, area: 90_000, words };
  const unknown = { url: "https://woo.example/wp-content/uploads/x.jpg", marketplace: false, area: 0, words };
  const tcg = { url: "https://tcgplayer-cdn.tcgplayer.com/product/1_in_1000x1000.jpg", marketplace: true, area: 0, words };
  assert.deepEqual(rankImages([unknown, small, generic, named, tcg]), [tcg.url, named.url, generic.url, small.url, unknown.url]);
  assert.deepEqual(rankImages([small, small, generic]), [generic.url, small.url]);
});

test("images: a page doesn't keep TCGplayer's photo of a product that stands on another page", () => {
  const photo = (id: number) => `https://tcgplayer-cdn.tcgplayer.com/product/${id}_in_1000x1000.jpg`;
  const of = (title: string) => {
    const id = identify(title);
    assert.ok(isIdentity(id), title);
    return id;
  };
  const four = of("Pokémon 30th Celebration Mini Tin 4-Pack (Sam's Club)");
  const one = of("Pokemon 30th Celebration Mini Tin");
  const box = of("Pokemon Delta Reign Booster Box");
  assert.notEqual(four.groupKey, one.groupKey);
  const row = (identity: SealedIdentity, imageUrl: string) => ({ identity, title: identity.name, url: "https://x.example/p", priceCents: 5291, inStock: true, imageUrl });
  const read = (s: StoreConfig, rows: StoreRead["rows"], photos?: StoreRead["photos"]): StoreRead => ({ store: s, ok: true, error: null, rows, products: rows.length, rediscovered: false, ms: 0, photos });
  const keys = tcgPhotoKeys([
    // A shop that hotlinks TCGplayer's photo doesn't say whose it is.
    read(store, [row(one, photo(735958)), row(one, "https://cdn.shopify.com/s/files/1/mini-tin.jpg")]),
    read(TCGPLAYER, [row(four, photo(735958))], [{ identity: box, imageUrl: photo(712094) }, { identity: box, imageUrl: photo(735958) }]),
  ]);
  assert.deepEqual([...keys], [[photo(735958), four.groupKey], [photo(712094), box.groupKey]]);

  assert.equal(isBorrowedPhoto({ groupKey: one.groupKey, imageUrl: photo(735958) }, keys), true); // the four-pack's, on the page of one tin
  assert.equal(isBorrowedPhoto({ groupKey: four.groupKey, imageUrl: photo(735958) }, keys), false);
  // A photo this run knows nothing of (TCGplayer's row was not read), a shop's, or none: the page keeps what it has.
  assert.equal(isBorrowedPhoto({ groupKey: one.groupKey, imageUrl: photo(1) }, keys), false);
  assert.equal(isBorrowedPhoto({ groupKey: one.groupKey, imageUrl: "https://cdn.shopify.com/s/files/1/mini-tin.jpg" }, keys), false);
  assert.equal(isBorrowedPhoto({ groupKey: one.groupKey, imageUrl: null }, keys), false);
});

// Real addresses of 23 December: a Canadian shop's stand-in for Flowing Fists' three-pack blister (a blank white pack with the set's
// name on it), the real picture it put up later, and another shop's.
const CDN = "https://cdn.shopify.com/s/files/1";
const BLANK = `${CDN}/0936/4737/2569/files/PokemonSealed_2_4_f406ae6e-173c-4501-8199-dd16ee39bf6c.png?v=1792604446`;
const REAL = `${CDN}/0936/4737/2569/files/PokemonSealed_2_27.png?v=1795466156`;
const OTHER = `${CDN}/0507/8083/1907/files/Pokemon-TCG-Mega-Evolution_Flowing-Fists-Three-Booster-Blister_EN_5641e8ca-c0f4-4a75-8e6e-e875aa916338.jpg?v=1795135457`;
const shot = (url: string, more: { marketplace?: boolean; area?: number; words?: string[] } = {}) => ({ url, marketplace: false, area: 1500 * 1500, words: ["flowing", "fists"], ...more });

test("images: whose photo it is, by the shop's folder on its CDN", () => {
  assert.equal(photoOwner(BLANK), "1/0936/4737/2569");
  assert.equal(photoOwner(REAL), photoOwner(BLANK));
  assert.notEqual(photoOwner(OTHER), photoOwner(BLANK));
  // BigCommerce's shops share a host and WordPress's image proxy names the shop first; a shop's own host is its own.
  assert.equal(photoOwner("https://cdn11.bigcommerce.com/s-ab12/images/stencil/1280x1280/products/9/17/box.jpg?c=2"), "cdn11.bigcommerce.com/s-ab12");
  assert.notEqual(photoOwner("https://i0.wp.com/one.example/wp-content/uploads/box.jpg"), photoOwner("https://i0.wp.com/two.example/wp-content/uploads/box.jpg"));
  assert.equal(photoOwner("https://www.shop.example/wp-content/uploads/2026/11/box.jpg"), photoOwner("https://shop.example/wp-content/uploads/2026/12/box-2.jpg"));
  assert.doesNotThrow(() => photoOwner("not an address"));
});

test("images: a shop's photo follows its shop, and only a dead one makes way for another shop's", async () => {
  const there = async () => true;
  const gone = async () => false;
  const tcg = "https://tcgplayer-cdn.tcgplayer.com/product/735046_in_1000x1000.jpg";
  // The shop has put the real picture up: its page takes it, though another shop's names the set in its file.
  assert.equal(await nextPhoto(BLANK, [shot(OTHER), shot(REAL)], there), REAL);
  // The same file uploaded again is the same photo; and one the shop still shows (in its other country's list) is not old.
  assert.equal(await nextPhoto(BLANK, [shot(BLANK.replace("1792604446", "1795466156")), shot(OTHER)], there), null);
  assert.equal(await nextPhoto(BLANK, [shot(REAL), shot(BLANK)], there), null);
  // The shop no longer lists the product: the photo stays while it loads, and makes way for the best there is once it is gone.
  assert.equal(await nextPhoto(BLANK, [shot(OTHER)], there), null);
  assert.equal(await nextPhoto(BLANK, [shot(OTHER)], gone), OTHER);
  // TCGplayer's takes a shop's place when its CDN has it, and stays for good.
  assert.equal(await nextPhoto(BLANK, [shot(REAL), shot(tcg, { marketplace: true, area: 0 })], there), tcg);
  assert.equal(await nextPhoto(BLANK, [shot(REAL), shot(tcg, { marketplace: true, area: 0 })], gone), REAL);
  assert.equal(await nextPhoto(tcg, [shot(REAL), shot(OTHER)], gone), null);
  // A page with no photo takes the best on offer, as before.
  assert.equal(await nextPhoto(null, [shot(REAL), shot(OTHER)], there), OTHER);
  assert.equal(await nextPhoto(null, [], there), null);
});

test("stock states: stale rows are unknown and never the headline", () => {
  const now = Date.parse("2026-09-25T12:00:00Z");
  const fresh = new Date(now - 3600_000).toISOString();
  const stale = new Date(now - OFFER_STALE_MS - 1).toISOString();
  const offers = [
    { store: "a", priceCents: 100, inStock: true, lastSeen: stale },
    { store: "b", priceCents: 300, inStock: true, lastSeen: fresh },
    { store: "c", priceCents: 200, inStock: false, lastSeen: fresh },
  ];
  assert.equal(offerStock(offers[0], now), "unknown");
  assert.equal(headlineOffer(offers, now)?.store, "b");
  assert.equal(openStoreCount(offers, now), 1);
  assert.deepEqual(rankOffers(offers, now).map((o) => o.store), ["b", "a", "c"]);
});

test("a run reads TCGplayer too, first; --only tcgplayer and --only US include it", () => {
  const all = sourcesFor();
  assert.equal(all.length, STORES.length + 1);
  assert.equal(all[0].key, "tcgplayer");
  assert.deepEqual(sourcesFor(["tcgplayer"]).map((s) => s.key), ["tcgplayer"]);
  const us = sourcesFor(["US"]);
  assert.equal(us[0].key, "tcgplayer");
  assert.equal(us.length, STORES.filter((s) => s.market === "US").length + 1);
  assert.ok(!sourcesFor(["AU"]).some((s) => s.key === "tcgplayer"));
});

// ── products follow their listings to a new key (planMoves) ──────────────────

/** Stored offers: product id → its listings' refs ("unread…" refs are from a store not read this run). */
function stored(offers: Record<string, string[]>) {
  return Object.entries(offers).flatMap(([productId, refs]) => refs.map((ref) => ({ productId, ref, store: ref.startsWith("unread") ? "down" : "up" })));
}
const READ = new Set(["up"]);
/** What this run read: a listing's ref, and the key of each product it sells. */
const sells = (listings: [ref: string, ...keys: string[]][]) => new Map(listings.map(([ref, ...keys]) => [ref, keys]));

test("moves: a product follows most of its listings to a key no product holds", () => {
  const existing = [{ id: "P", groupKey: "blister|-|2pack-discovery-neo" }];
  const prev = stored({ P: ["a", "b", "c"] });
  const now = sells([["a", "blister|-|2pack-discovery-neo-unlimited"], ["b", "blister|-|2pack-discovery-neo-unlimited"], ["c", "blister|-|2pack-discovery-neo"]]);
  assert.deepEqual(planMoves(existing, prev, now, READ), [{ id: "P", from: "blister|-|2pack-discovery-neo", to: "blister|-|2pack-discovery-neo-unlimited" }]);
  // Half is not most; nor are listings of stores that weren't read this run.
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "c", "d"] }), now, READ), []);
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "unread1", "unread2", "unread3"] }), now, READ), []);
});

test("moves: a product whose listings all leave, split several ways, follows them instead of dying", () => {
  // The merged "First Partner Illustration Collection" splits into Series 1, 2 and 3.
  const existing = [{ id: "P", groupKey: "fpic", nameKey: "fpic-series3" }];
  const now = sells([["a", "fpic-series1"], ["b", "fpic-series1"], ["c", "fpic-series3"], ["d", "fpic-series2"]]);
  // To the series its own name says, though Series 1 got more of its listings.
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "c", "d"] }), now, READ), [{ id: "P", from: "fpic", to: "fpic-series3" }]);
  // A name that says none of them: where most went.
  assert.deepEqual(planMoves([{ id: "P", groupKey: "fpic", nameKey: "fpic" }], stored({ P: ["a", "b", "c", "d"] }), now, READ), [{ id: "P", from: "fpic", to: "fpic-series1" }]);
  // Most of its listings went to a key another product holds: it keeps the rest, as its name says.
  assert.deepEqual(
    planMoves(
      [
        { id: "P", groupKey: "blister|-|espathra", nameKey: "blister|-|2pack-espathra" },
        { id: "T", groupKey: "blister|-|1pack-espathra" },
      ],
      stored({ P: ["s1", "s2", "s3", "d1", "d2"], T: ["t"] }),
      sells([["s1", "blister|-|1pack-espathra"], ["s2", "blister|-|1pack-espathra"], ["s3", "blister|-|1pack-espathra"], ["d1", "blister|-|2pack-espathra"], ["d2", "blister|-|2pack-espathra"], ["t", "blister|-|1pack-espathra"]]),
      READ,
    ),
    [{ id: "P", from: "blister|-|espathra", to: "blister|-|2pack-espathra" }],
  );
  // Not to a key one listing in six went to: that is another product, and the page ends instead.
  assert.deepEqual(
    planMoves(
      [
        { id: "P", groupKey: "blister|sv6|1pack", nameKey: "blister|sv6|checklane" },
        { id: "T", groupKey: "blister|sv6|checklane" },
      ],
      stored({ P: ["1", "2", "3", "4", "5", "6"], T: ["t1", "t2", "t3", "t4", "t5", "t6", "t7"] }),
      sells([...["1", "2", "3", "4", "5", "t1", "t2", "t3", "t4", "t5", "t6", "t7"].map((r): [string, string] => [r, "blister|sv6|checklane"]), ["6", "blister|sv6|checklane-premium"]]),
      READ,
    ),
    [],
  );
  // Also when a listing vanished from a store that was read: it goes with the rest.
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "c", "d", "gone"] }), now, READ), [{ id: "P", from: "fpic", to: "fpic-series3" }]);
  // Not when a listing stays, or when a store that lists it wasn't read this run (it isn't dying).
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "c", "d", "e"] }), new Map([...now, ...sells([["e", "fpic"]])]), READ), []);
  assert.deepEqual(planMoves(existing, stored({ P: ["a", "b", "c", "d", "unread"] }), now, READ), []);
});

test("moves: two products after the same free key — exactly one moves", () => {
  const existing = [
    { id: "A", groupKey: "k-a" },
    { id: "B", groupKey: "k-b" },
  ];
  const now = sells([["a1", "K"], ["a2", "K"], ["b1", "K"]]);
  const moves = planMoves(existing, stored({ A: ["a1", "a2"], B: ["b1"] }), now, READ);
  assert.deepEqual(moves, [{ id: "A", from: "k-a", to: "K" }]);
});

test("moves: a swap blocks itself; a chain resolves whatever the order", () => {
  const swap = planMoves(
    [
      { id: "A", groupKey: "k1" },
      { id: "B", groupKey: "k2" },
    ],
    stored({ A: ["a"], B: ["b"] }),
    sells([["a", "k2"], ["b", "k1"]]), READ);
  assert.deepEqual(swap, []);
  // A wants B's key; B wants a free one. A is visited first but moves second.
  const chain = planMoves(
    [
      { id: "A", groupKey: "k1" },
      { id: "B", groupKey: "k2" },
    ],
    stored({ A: ["a"], B: ["b"] }),
    sells([["a", "k2"], ["b", "k3"]]), READ);
  assert.deepEqual(chain, [
    { id: "B", from: "k2", to: "k3" },
    { id: "A", from: "k1", to: "k2" },
  ]);
  // Written in that order, no two products ever hold one key; run again on
  // the moved state, nothing moves.
  const after = [
    { id: "A", groupKey: "k2" },
    { id: "B", groupKey: "k3" },
  ];
  assert.deepEqual(planMoves(after, stored({ A: ["a"], B: ["b"] }), sells([["a", "k2"], ["b", "k3"]]), READ), []);
});

test("moves: two pages that turn out to be one product are the bigger one's, whichever wording was right", () => {
  const X = "tin|-|charizard-ex-mega"; // 69 listings on 22 December 2026
  const Y = "tin|-|charizard-mega"; // 118, and the page Google knew
  const existing = [
    { id: "small", groupKey: X },
    { id: "big", groupKey: Y },
  ];
  const now = sells([["s1", X], ["s2", X], ["b1", X], ["b2", X], ["b3", X]]);
  assert.deepEqual(planMoves(existing, stored({ small: ["s1", "s2"], big: ["b1", "b2", "b3"] }), now, READ), [{ id: "big", from: Y, to: X, over: "small" }]);
  // The bigger page has the key already, or they are the same size: it stays, and the other's listings join it.
  assert.deepEqual(planMoves(existing, stored({ small: ["s1", "s2"], big: ["b1"] }), now, READ), []);
  assert.deepEqual(planMoves(existing, stored({ small: ["s1", "s2"], big: ["b1", "b2"] }), now, READ), []);
  // Offers of a store that wasn't read this run may still be on the old key's side: only what is known to have left counts.
  assert.deepEqual(planMoves(existing, stored({ small: ["s1", "s2"], big: ["b1", "unread1", "unread2"] }), now, READ), []);
  // A bigger page with a listing left on its own key is still a product.
  assert.deepEqual(planMoves(existing, stored({ small: ["s1"], big: ["b1", "b2", "b3"] }), sells([["s1", X], ["b1", X], ["b2", X], ["b3", Y]]), READ), []);
});

test("moves: a page takes a free key before another page's, and never one whose holder is leaving it", () => {
  // SMALL leaves the key BIG is after for a free one, so nobody's page ends, whatever the order.
  const existing = [
    { id: "BIG", groupKey: "k1" },
    { id: "SMALL", groupKey: "k2" },
  ];
  assert.deepEqual(planMoves(existing, stored({ BIG: ["a", "b", "c"], SMALL: ["d"] }), sells([["a", "k2"], ["b", "k2"], ["c", "k2"], ["d", "k3"]]), READ), [
    { id: "SMALL", from: "k2", to: "k3" },
    { id: "BIG", from: "k1", to: "k2" },
  ]);
  // Three wordings of one product: the biggest takes it, once.
  const three = [
    { id: "A", groupKey: "a" },
    { id: "B", groupKey: "b" },
    { id: "C", groupKey: "c" },
  ];
  const prev = stored({ A: ["a1"], B: ["b1", "b2"], C: ["c1", "c2", "c3"] });
  assert.deepEqual(planMoves(three, prev, sells([["a1", "a"], ["b1", "a"], ["b2", "a"], ["c1", "a"], ["c2", "a"], ["c3", "a"]]), READ), [{ id: "C", from: "c", to: "a", over: "A" }]);
  // A swap of two pages of different sizes is still a swap.
  assert.deepEqual(planMoves(existing, stored({ BIG: ["a", "b"], SMALL: ["c"] }), sells([["a", "k2"], ["b", "k2"], ["c", "k1"]]), READ), []);
});

test("moves: a listing that sells the box and the case holds both pages, and moves each to its own new key", () => {
  const existing = [
    { id: "BOX", groupKey: "me6|booster-box" },
    { id: "CASE", groupKey: "me6|booster-box-case" },
  ];
  const prev = stored({ BOX: ["both"], CASE: ["both"] });
  // Whichever is read first.
  assert.deepEqual(planMoves(existing, prev, sells([["both", "me6|booster-box", "me6|booster-box-case"]]), READ), []);
  assert.deepEqual(planMoves(existing, prev, sells([["both", "me6|booster-box-case", "me6|booster-box"]]), READ), []);
  // The set's code changed: the case's page is the case's, not the box's.
  assert.deepEqual(planMoves(existing, prev, sells([["both", "dlr|booster-box", "dlr|booster-box-case"]]), READ), [
    { id: "BOX", from: "me6|booster-box", to: "dlr|booster-box" },
    { id: "CASE", from: "me6|booster-box-case", to: "dlr|booster-box-case" },
  ]);
});

test("offer refs: the same hash the database computes (md5 of 'store url', 16 hex)", () => {
  // Postgres: SELECT left(md5('pokebox https://pokebox.example/products/x'), 16)
  assert.equal(offerRef("pokebox", "https://pokebox.example/products/x"), "7be11a29113a75c4");
  assert.match(offerRef("tcgplayer", "https://www.tcgplayer.com/product/1/x"), /^[0-9a-f]{16}$/);
  assert.notEqual(offerRef("a", "https://x"), offerRef("b", "https://x"));
});

test("renames: TCGplayer's name if it has one, else the name most listings give", () => {
  assert.equal(pickName([{ name: "30th Celebration 1x Mini Tin", marketplace: false }, { name: "30th Celebration Mini Tin", marketplace: true }]), "30th Celebration Mini Tin");
  assert.equal(
    pickName([
      { name: "Checklane Blister (Drifloon) | ME01", marketplace: false },
      { name: "Mega Evolution Checklane Blister Drifloon", marketplace: false },
      { name: "Mega Evolution Checklane Blister Drifloon", marketplace: false },
    ]),
    "Mega Evolution Checklane Blister Drifloon",
  );
  assert.equal(pickName([]), null);
});

test("a feed that fails after page 1 is marked cut off, not read as a small catalogue", async () => {
  const realFetch = globalThis.fetch;
  const page = (n: number) => ({ products: Array.from({ length: n }, (_, i) => ({ handle: `p${i}`, title: `Box ${i}`, variants: [{ price: "10.00", available: true }] })) });
  try {
    globalThis.fetch = (async (url: string) => {
      const u = new URL(url);
      if (u.pathname === "/robots.txt") return new Response("", { status: 404 });
      if (u.searchParams.get("page") === "1") return new Response(JSON.stringify(page(250)), { status: 200 });
      return new Response("upstream timeout", { status: 504 });
    }) as typeof fetch;
    const r = await readShopifyCollection("https://cut.example", "pokemon-sealed", { country: "AU" });
    assert.equal(r.ok, true);
    assert.equal(r.products.length, 250);
    assert.equal(r.truncatedAtPage, 2);
  } finally {
    globalThis.fetch = realFetch;
  }
});

test("short reads: refused the first time, accepted for a store when the last run saw the same", () => {
  const rows = (n: number) => Array.from({ length: n }, () => ({}) as StoreRead["rows"][number]);
  const cut = { store, rows: rows(180), partial: "feed cut off at page 2 of pokemon" };
  assert.deepEqual(distrustRead(cut, 400, null), { reason: cut.partial, accept: false });
  assert.equal(distrustRead(cut, 400, "feed cut off at page 2 of pokemon; kept the previous rows")?.accept, true);
  assert.equal(distrustRead(cut, 400, "coverage dropped from 400 to 150 offers; kept the previous rows")?.accept, false);

  // A store's main collection failed and only a side collection read: 243 → 16.
  assert.equal(distrustRead({ store, rows: rows(16) }, 243, null)?.accept, false);
  assert.equal(distrustRead({ store, rows: rows(16) }, 243, "coverage dropped from 243 to 17 offers; kept the previous rows")?.accept, true);
  assert.equal(distrustRead({ store, rows: rows(130) }, 243, null), null); // a real sell-out, not a broken read
  assert.equal(distrustRead({ store, rows: rows(3) }, 15, null), null); // too small to judge
  assert.equal(distrustRead({ store, rows: rows(0) }, 0, null), null); // a new store

  // A marketplace's short read is never waved through: its rows are kept until pruned.
  const tcg = { store: TCGPLAYER, rows: rows(14) };
  assert.equal(distrustRead(tcg, 1578, null)?.accept, false);
  assert.equal(distrustRead(tcg, 1578, "coverage dropped from 1578 to 14 offers; kept the previous rows")?.accept, false);
});

// Beaches TCG's whole Pokémon collection as its live feed served it on 2026-10-19
// (/collections/pokemon-tcg/products.json, trimmed to handle, title and variants),
// through the importer's own read and rowsFromReads: the store's dry run.
test("a new store's live feed: Beaches TCG lists its English and Japanese sealed product and nothing else", async () => {
  const store = STORE_BY_KEY.get("beachestcg")!;
  assert.deepEqual(store, {
    key: "beachestcg",
    name: "Beaches TCG",
    base: "https://beachestcg.com.au",
    market: "AU",
    platform: "shopify",
    country: "AU",
    collections: ["pokemon-tcg"],
  });
  const feed = readFileSync(new URL("./fixtures/beachestcg-pokemon-tcg-2026-10-19.json", import.meta.url), "utf8");
  const realFetch = globalThis.fetch;
  const asked: string[] = [];
  globalThis.fetch = (async (url: string) => {
    const u = new URL(url);
    if (u.pathname === "/robots.txt") return new Response("", { status: 404 });
    asked.push(`${u.pathname}?${u.searchParams}`);
    return new Response(feed, { status: 200 });
  }) as typeof fetch;
  const read = await readShopifyCollection(store.base, store.collections[0], { country: store.country }).finally(() => {
    globalThis.fetch = realFetch;
  });
  // One page (54 products, under 250), in A$ (?country=AU).
  assert.deepEqual(asked, ["/collections/pokemon-tcg/products.json?limit=250&page=1&country=AU"]);
  assert.equal(read.products.length, 54);

  const rows = rowsFromReads(store, [read]);
  assert.deepEqual(Object.fromEntries(rows.map((r) => [r.title, r.identity.groupKey])), {
    "Chaos rising toxel blister": "blister|me4|toxel",
    "Pokemon 30th Anniversary Booster Pack": "cel30|booster-pack",
    "Pokemon 30th Anniversary Binder Collection": "collection|cel30|binder",
    "Pokemon 30th Anniversary Poster Collection": "collection|cel30|poster",
    "Pokemon 30th Anniversary Knock Out Collection": "collection|cel30|knock-out",
    // Whichever of the two the shop sends: the page of the unnamed box and tin, not Greninja's or X's.
    "Pokemon 30th anniversary ex box assorted": "collection|cel30|ex",
    "Mega Charizard Tin - Assorted": "tin|-|charizard-ex-mega",
    "Pokemon 30th anniversary ETB": "cel30|etb",
    "Pokémon TCG: First Partner Illustration Collection—Series 2- 2 PER PERSON LIMIT": "collection|-|first-illustration-partner-series2",
    "journey together 3 pk blister": "blister|sv9|",
    "Pokemon Mega Greninja ex Premium Collection": "collection|-|ex-greninja-mega",
    "Pokemon Pitch Black Elite Trainer Box": "me5|etb",
    "Pokemon Pitch Black Booster Box": "me5|booster-box",
    "Pokemon Pitch Black Booster Bundle": "me5|booster-bundle",
    "Pokemon Pitch Black Three Booster Blister": "blister|me5|",
    "Pokemon Pitch Black Single Booster Pack": "me5|booster-pack",
    "Pokemon Mega Zygarde ex Premium Collection": "collection|-|ex-mega-zygarde",
    "Pokemon Chaos Rising Three Booster Blister": "blister|me4|",
    "Pokemon Chaos Rising ETB": "me4|etb",
    "Pokemon Chaos Rising Booster Bundle": "me4|booster-bundle",
    "Pokemon Chaos Rising Booster box": "me4|booster-box",
    "Stella Crown Booster pack": "sv7|booster-pack",
    "Destined Rivals - Booster Pack": "sv10|booster-pack",
    "Mega Evolution - Booster Pack": "me1|booster-pack",
    "Surging Sparks - Booster Pack": "sv8|booster-pack",
    "Journey Together - Booster Pack": "sv9|booster-pack",
    "Phantasmal Flames - Booster Pack": "me2|booster-pack",
    "Ascended Heroes - Elite Trainer Box": "me2pt5|etb",
    "Raikou - 2 Pack Blister": "blister|-|2pack-raikou",
    // Erika's and Larry's Collections: two packs on a card.
    "Ascended Heroes - 2 pack blisters": "collection|me2pt5|erika-larry",
    "Perfect Order - Elite Trainer Box": "me3|etb",
    "Perfect Order - Three Booster Blister": "blister|me3|",
    "Perfect Order - Booster Box": "me3|booster-box",
    "Perfect Order - Booster Bundle": "me3|booster-bundle",
    // The Japanese section (identifyJapanese): the title says Japanese (or JPN) and names the set.
    "Lost abyss Japanese booster pack": "ja-s11|jp-booster-pack",
    "Stella miracle Japanese pack": "ja-sv7|jp-booster-pack",
    "mega brave Japanese booster box": "ja-m1l|jp-booster-box",
    "Mega Dream Booster box  Japanese": "ja-m2a|jp-booster-box",
    "Ninja Spinner Booster Box Japanese": "ja-m4|jp-booster-box",
    "Terastal Festival ex JPN - Booster Box": "ja-sv8a|jp-booster-box",
    "Terastal Festival ex JPN - Booster Pack": "ja-sv8a|jp-booster-pack",
    "Inferno X JPN - Booster Pack": "ja-m2|jp-booster-pack",
    "Mega Symphonia JPN - Booster Pack": "ja-m1s|jp-booster-pack",
    "Mega Brave JPN - Booster Pack": "ja-m1l|jp-booster-pack",
    "Mega Dream JPN - Booster Pack": "ja-m2a|jp-booster-pack",
    "Nihil Zero JPN - Booster Pack": "ja-m3|jp-booster-pack",
  });
  // Of five products in stock, one is English sealed product and one Japanese; two are accessories, and one Japanese box's title is too garbled to file.
  assert.deepEqual(
    rows.filter((r) => r.inStock).map((r) => [r.title, r.priceCents]),
    [
      ["Chaos rising toxel blister", 1199],
      ["Lost abyss Japanese booster pack", 1499],
    ],
  );
  // Everything else is refused, and why.
  const listed = new Set(rows.map((r) => r.title));
  const refused = Object.fromEntries(
    read.products.filter((p) => !listed.has(p.title)).map((p) => [p.title, ((id) => (isIdentity(id) ? id.groupKey : id))(identify(p.title))]),
  );
  assert.deepEqual(refused, {
    "Ultra pro pikachu top loaders plus sleeves 25 pack": "accessory",
    // "Booste box": no product word, so not even the Japanese section guesses.
    "nahil zero Booste box Japanese": "foreign",
    "Ultra Pro Playmat Mega Charizard X & Mega Charizard Y": "accessory",
    "Pokemon 30th anniversary Tech Sticker Pack": "accessory",
    // The Charizard ex Special Collection by its photo, which the title alone would file as the Premium Collection.
    "Pokemon - Charizard Ex Box": "vague",
    // Black or White Kyurem? (The photo is the Black.) Never a page of its own.
    "Pokemon Kyurem ex box": "vague",
    // No tin is called "Mega Gengar" (it is probably the Mega Moonlit Tin): never a page of its own.
    "Mega Gengar tin": "vague",
    // Japanese too (its description says so), but the title never says it: no English set has the name, and the Japanese section needs the word.
    "Pokemon Ninja Spinner booster pack": "no-set",
  });
});

test("an in-stock all-nines placeholder price is written as sold out; a real ask near the market is kept", () => {
  const reads = [
    readOf("a", [{ title: "Pitch Black Booster Box", cents: 27000 }, { title: "Evolving Skies Build & Battle Box", cents: 4500 }]),
    readOf("b", [{ title: "Pitch Black Booster Box", cents: 28000 }, { title: "Evolving Skies Build & Battle Box", cents: 4800 }]),
    readOf("c", [{ title: "Pitch Black Booster Box", cents: 29000 }, { title: "Evolving Skies Build & Battle Box", cents: 5000 }]),
    readOf("d", [{ title: "Pitch Black Booster Box", cents: 99999 }, { title: "Evolving Skies Build & Battle Box", cents: 99999 }]), // 3.4x and 20x the market: placeholders
    readOf("e", [{ title: "Pitch Black Booster Box", cents: 99999, inStock: false }]), // already sold out: untouched
    readOf("alone", [{ title: "Surging Sparks Booster Box", cents: 99999 }]), // no market to judge $999.99 by: kept
    readOf("big", [{ title: "Surging Sparks Booster Box", cents: 999999 }]), // US$9,999.99 no sealed product asks: demoted
    readOf("round", [{ title: "Stellar Crown Booster Box", cents: 999900 }]), // the same written $9,999.00: demoted
  ];
  assert.equal(demotePlaceholderPrices(reads), 4);
  assert.ok(reads[3].rows.every((r) => !r.inStock), "its rows stay, as sold out");
  assert.ok(reads[5].rows[0].inStock);
  assert.ok(!reads[6].rows[0].inStock);
  assert.ok(!reads[7].rows[0].inStock);
  assert.ok(reads[0].rows.every((r) => r.inStock));
});

test("a page that takes over another's product keeps its name, unless only the other one says how many packs it holds", () => {
  const page = (name: string) => ({ name, productType: "Blister", setCode: "sv10" });
  const checklane = "Destined Rivals - Checklane Blister - Zarude";
  const single = "Destined Rivals Single Pack Blister [Zarude]";
  assert.equal(joinedName(page(checklane), { name: single }), single);
  assert.equal(joinedName(page(single), { name: checklane }), single);
  assert.equal(joinedName(page(checklane), { name: "Destined Rivals Checklane Zarude" }), checklane);
});

test("a box that its shop titles as a booster is priced as the box; a lot, half a box, a pack and an enhanced box are not (2026-12-28)", () => {
  const market = (key: string, pack: number, box: number) =>
    readOf(key, [
      { title: "Pokemon Delta Reign Booster Pack", cents: pack, market: "CA" },
      { title: "Pokemon Delta Reign Booster Box", cents: box },
      { title: "Pokemon Mega Evolution Booster Pack", cents: pack + 600 },
      { title: "Pokemon Mega Evolution Booster Box", cents: box + 17000 },
    ]);
  const one = (key: string, title: string, cents: number, inStock = true) => readOf(key, [{ title, cents, inStock, market: "CA" }]);
  const box = [
    // The shops' own titles, 28 December 2026.
    one("heavenscollectibles", "POKEMON ME06 DELTA REIGN BOOSTER", 27995),
    one("bristolindependentgaming", "Pokemon TCG: Mega Evolution Delta Reign - Booster CDU", 25900, false),
    one("ateliertcg", "Pok\u00e9mon ME01 Mega Evolution Booster Not Enhanced", 52250),
    one("ozone", "Pokemon TCG: Mega Evolution Delta Reign - x36 Boosters SEALED", 27500),
  ];
  const both = readOf("both", [{ title: "POKEMON ME06 DELTA REIGN BOOSTER", cents: 27995, market: "CA" }, { title: "Pokemon Delta Reign Booster Pack", cents: 850 }]);
  const kept = [
    one("half", "Pokemon Mega Evolution Delta Reign Half Booster", 20000),
    one("lot", "Mega Evolution Delta Reign Booster 24 Packs", 19999),
    one("lot2", "Mega Evolution Delta Reign 24 Boosters", 19999),
    ...["x24 Boosters", "24ct Booster", "Boosters (24)", "Booster 24-count", "Booster 18 CDU", "36 Loose Boosters", "Booster (Live Rip)", "Booster Box Break - Booster"].map((t, i) => one(`t${i}`, `Pokemon Delta Reign ${t}`, 19999)),
    one("np", "Delta Reign BOOSTER Package Pre-Order", 25999),
    one("skafexpress", "Pokemon ME01 Mega Evolution Booster W/Topper  LIMIT 2", 49994),
    one("says", "Pokemon Delta Reign Booster Pack", 27995),
    one("dear", "Pokemon ME06 Delta Reign Booster", 2900), // under five packs
    one("case", "Pokemon ME06 Delta Reign Booster", 160000), // six boxes' price
    one("eighteen", "Pokemon ME06 Delta Reign Booster", 15500), // half a box's price
    // No booster box exists of the set.
    one("nobox", "Pokemon Prismatic Evolutions Booster", 27995),
  ];
  const shops = Array.from({ length: 24 }, (_, i) => market(`m${i}`, 850 + i * 5, 26900 + i * 90));
  const reads = [...shops, ...box, both, ...kept];
  const keys = (r: StoreRead) => r.rows.map((x) => `${x.identity.groupKey} ${x.priceCents}`).sort();
  const before = kept.map(keys);
  assert.equal(boxesTitledAsPacks(reads).length, 5);
  assert.deepEqual(box.flatMap(keys), ["me6|booster-box 27995", "me6|booster-box 25900", "me1|booster-box 52250", "me6|booster-box 27500"]);
  assert.equal(box[0].rows[0].identity.name, "Delta Reign Booster Box");
  assert.deepEqual(keys(both), ["me6|booster-box 27995", "me6|booster-pack 850"]);
  assert.deepEqual(kept.map(keys), before);
});

test("most shops titling the box as a booster does not hide it: they are no yardstick for the pack", () => {
  const plain = ["a", "b", "c"].map((k) => readOf(k, [{ title: "Pokemon Destined Rivals Booster Pack", cents: 900 }, { title: "Pokemon Destined Rivals Booster Box", cents: 30000 }]));
  const odd = Array.from({ length: 6 }, (_, i) => readOf(`o${i}`, [{ title: "Pokemon Scarlet & Violet 10 Destined Rivals Booster SV10", cents: 31000, inStock: false }]));
  assert.equal(boxesTitledAsPacks([...plain, ...odd]).length, 6);
});

test("the box a pack's price is moved to is the very product its own title names", () => {
  const pack = identify("Pokemon Surging Sparks Booster Pack") as SealedIdentity;
  assert.deepEqual(boxOfPack(pack), BOOSTER_BOX);
  assert.equal(boxOfPack(BOOSTER_BOX), null);
  assert.equal(boxOfPack(identify("Prismatic Evolutions Booster Pack") as SealedIdentity), null);
});
