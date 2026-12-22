// The TCGplayer join (2026-11-26): why a US product had no TCGplayer id, and the rules that fix it. Real titles from the
// 2026-11-26 data: store noise that split one product into many pages, a set named on one side only, a card sold as a pack.
import { test } from "node:test";
import assert from "node:assert/strict";
import { identify, isIdentity, type SealedIdentity } from "../src/lib/sealed-title";
import { tcgSetTwins, type TcgProduct } from "../src/lib/tcgplayer";
import { foldSetTwins, type ImportRow, type StoreRead } from "../src/lib/importer";
import { TCGPLAYER, type StoreConfig } from "../src/lib/stores";
import { mergedPages, movedAway, type ProductPage } from "../src/lib/focus";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { readTcgTwins, writeTcgTwins } from "../src/lib/tcg-twins";

function key(title: string): string {
  const id = identify(title, { strict: false });
  return isIdentity(id) ? id.groupKey : `REJECT:${id}`;
}

test("store noise no longer splits a 30th Celebration product from TCGplayer's page", () => {
  const tin = key("30th Celebration Mini Tin [Zapdos]"); // TCGplayer's own title
  assert.equal(tin, "tin|cel30|mini-zapdos");
  for (const t of [
    "30th Celebration Mini Tin [Zapdos] [30C]",
    "30th Celebration (Anniversary) Mini Tins[Zapdos]",
    "30th Anniversary Celebration Mini-Tin: Zapdos",
    "30th Celebration Mini Tin [Zapdos] - ME: 30th Celebration (30C)",
  ])
    assert.equal(key(t), tin, t);
  const ditto = key("30th Celebration Ditto Premium Collection");
  for (const t of [
    "30th Celebration Ditto Premium Collection [30C]",
    "30th Celebration: Ditto - Premium Collection",
    "30th Celebration Ditto Premium Collection ( Late Nov)",
    "30th Celebration Ditto Premium Collection release novemeber 6",
    "CCG 30th Celebration Ditto Premium Collection",
  ])
    assert.equal(key(t), ditto, t);
  assert.equal(key("30th Celebration ex Tin [Sylveon ex] expected"), key("30th Celebration ex Tin [Sylveon ex] (Retail Version)"));
  assert.equal(key("30th Anniversary - Celebration Figure Collection (Mewtwo)"), key("30th Celebration Figure Collection [Mewtwo]"));
  assert.equal(key("Black Bolt & White Flare Unova Heavy Hitters Premium Collection Box release December 4, 2026"), key("Black Bolt & White Flare Unova Heavy Hitters Premium Collection Box"));
  assert.equal(key("Delta Reign 3 Pack Blister [Seel] (Unopened) ME06: Delta Reign Pokemon: 2026"), key("Delta Reign 3 Pack Blister [Seel]"));
});

test("an assorted listing stays the assorted listing: 'may vary' is the same as no art named, never one art", () => {
  assert.equal(key("151 Mini Tin (Styles May Vary)"), key("151 Mini Tin"));
  assert.notEqual(key("151 Mini Tin (Styles May Vary)"), key("151 Mini Tin [Gengar & Poliwag]"));
  // A count in brackets is not a set code: sixteen blisters are not one.
  assert.equal(key("Delta Reign Checklane Blister (16Ct)"), "REJECT:multiple");
});

test("a Classic Collection card is a single card, never the Classic Collection pack or box", () => {
  for (const t of [
    "N (101) - ME: 30th Celebration Classic Collection (30C)",
    "Palkia LV.X - ME: 30th Celebration Classic Collection (30C)",
    "Lugia - ME: 30th Celebration Classic Collection - (149)",
    "_____'s Pikachu (24) [Celebrations: 25th Anniversary - Classic Collection]",
  ])
    assert.equal(key(t), "REJECT:not-sealed", t);
  assert.equal(key("30th Celebration Classic Collection Pack - ME: 30th Celebration"), "collection|cel30|classic");
  assert.equal(key("30th Celebration Classic Collection Pack [30C]"), "collection|cel30|classic");
  assert.equal(key("Pokemon TCG: Classic Collection Box"), "collection|-|classic");
});

test("'Prismatic Evolution' without the s is still the set; a Collector Chest is one product, tin or not", () => {
  assert.equal(key("Prismatic Evolution Super Premium Collection"), key("Prismatic Evolutions Super Premium Collection"));
  assert.equal(key("Prismatic Evolution - Mini Tin"), "tin|sv8pt5|mini");
  assert.equal(key("Collector Chest Tin - Fall 2024"), key("Collector Chest (Fall 2024)"));
  assert.notEqual(key("Collector Chest Tin - Fall 2024"), key("Collector Chest (Fall 2023)"));
});

const cat = (productId: number, productName: string, setName: string): TcgProduct => ({ productId, productName, setName, listings: [] });

test("tcgSetTwins: TCGplayer's set-less products with the one set TCGplayer files each under", () => {
  const twins = tcgSetTwins([
    cat(553000, "Kingambit Illustration Collection", "SV: Shrouded Fable"),
    cat(609597, "Blooming Waters Premium Collection", "SV: Scarlet & Violet 151"),
    cat(690660, "Mega Greninja ex Premium Collection", "Miscellaneous Cards & Products"), // no set: nothing to join
    // TCGplayer has both keys itself: two different products, never joined.
    cat(1, "Classic Collection", "Celebrations"),
    cat(2, "30th Celebration Classic Collection Pack", "ME: 30th Celebration"),
    cat(3, "Celebrations Classic Collection", "Celebrations"),
  ]);
  assert.equal(twins.get("collection|-|illustration-kingambit")?.set, "sv6pt5");
  assert.equal(twins.get("collection|-|blooming-waters")?.set, "sv3pt5");
  assert.equal(twins.has(key("Mega Greninja ex Premium Collection")), false);
  assert.equal(twins.has("collection|-|classic"), false);
  // Two catalogue products on one set-less key in two sets: not certain, no twin.
  const two = tcgSetTwins([cat(1, "Pikachu V Box", "Shining Fates"), cat(2, "Pikachu V Box", "Miscellaneous Cards & Products")]);
  assert.equal(two.size, 0);
  assert.equal(tcgSetTwins([cat(1, "Pikachu V Box", "SWSH: Shining Fates"), cat(2, "Pikachu V Box", "SWSH: Vivid Voltage")]).size, 0);
});

const shop: StoreConfig = { key: "s1", name: "Store One", base: "https://s1.example", market: "US", platform: "shopify", country: "US", collections: ["pokemon"] };
function row(title: string, priceCents: number, inStock = true): ImportRow {
  const identity = identify(title, { strict: false }) as SealedIdentity;
  return { identity, title, url: `https://x/${encodeURIComponent(title)}`, priceCents, inStock, imageUrl: null };
}

test("foldSetTwins files the stores' rows on TCGplayer's key, and only where TCGplayer vouches for the set", () => {
  const catalogue = [cat(553000, "Kingambit Illustration Collection", "SV: Shrouded Fable")];
  const tcg: StoreRead = {
    store: TCGPLAYER, ok: true, error: null, products: 1, rediscovered: false, ms: 0,
    rows: [row("Kingambit Illustration Collection", 2999)],
    setTwins: tcgSetTwins(catalogue),
  };
  const s: StoreRead = {
    store: shop, ok: true, error: null, products: 3, rediscovered: false, ms: 0,
    rows: [
      row("Shrouded Fable - Illustration Collection - Kingambit", 3499),
      row("Kingambit Illustration Collection", 3299, false), // the same store, both wordings: the better row stays
      row("Twilight Masquerade - Illustration Collection - Kingambit", 3999), // another set: not TCGplayer's product
    ],
  };
  assert.equal(foldSetTwins([tcg, s]), 1);
  const keys = s.rows.map((r) => r.identity.groupKey).sort();
  assert.deepEqual(keys, ["collection|-|illustration-kingambit", "collection|sv6|illustration-kingambit"]);
  assert.equal(s.rows.find((r) => r.identity.groupKey === "collection|-|illustration-kingambit")!.priceCents, 3499);
  // Without a TCGplayer read nothing moves.
  const alone: StoreRead = { ...s, rows: [row("Shrouded Fable - Illustration Collection - Kingambit", 3499)] };
  assert.equal(foldSetTwins([alone]), 0);
  assert.equal(alone.rows[0].identity.groupKey, "collection|sv6pt5|illustration-kingambit");
});

test("a page that ended goes to the page its product has now", () => {
  const products: ProductPage[] = [
    { id: "a", slug: "zapdos", groupKey: "tin|cel30|mini-zapdos", name: "30th Celebration Mini Tin [Zapdos]" },
    { id: "c", slug: "kingambit", groupKey: "collection|-|illustration-kingambit", name: "Kingambit Illustration Collection" },
    { id: "f", slug: "pikachu-v", groupKey: "collection|-|pikachu-v", name: "Pikachu V Box" },
    { id: "h", slug: "classic-2023", groupKey: "collection|-|classic", name: "Classic Collection" },
    { id: "k", slug: "delta-reign-booster-box", groupKey: "me6|booster-box", name: "Delta Reign Booster Box" },
    { id: "n", slug: "black-bolt-sv11b-japanese-booster-box", groupKey: "ja-sv11b|jp-booster-box", name: "Black Bolt Japanese Booster Box (SV11B)" },
  ];
  const listed: ProductPage[] = [
    ...products,
    { id: "b", slug: "zapdos-30c", groupKey: "tin|cel30|30c-mini-zapdos", name: "30th Celebration Mini Tin [Zapdos] [30C]" },
    { id: "d", slug: "sf-kingambit", groupKey: "collection|sv6pt5|illustration-kingambit", name: "Shrouded Fable - Illustration Collection - Kingambit" },
    { id: "e", slug: "pikachu-v-sf", groupKey: "collection|swsh45|pikachu-v", name: "Shining Fates Pikachu V Box" },
    { id: "g", slug: "classic-30th", groupKey: "collection|cel30|classic", name: "30th Celebration Classic Collection Pack" },
    // The key it had is a product's still, under another address: the words of its name don't matter.
    { id: "m", slug: "delta-box-old", groupKey: "me6|booster-box", name: "Me6 Box" },
    // English Black Bolt had no booster box, so this one was Japan's. Hidden Fates had none either, and Japan has no set of that name.
    { id: "o", slug: "black-bolt-booster-box", groupKey: "zsv10pt5|booster-box", name: "Black Bolt Booster Box" },
    { id: "p", slug: "hidden-fates-booster-box", groupKey: "sm115|booster-box", name: "Hidden Fates Booster Box" },
  ];
  const twins = new Map([["collection|-|illustration-kingambit", { set: "sv6pt5" }]]);
  const merged = mergedPages(products, twins, { products: listed, culled: {} });
  // e and g: TCGplayer files no such product under that set, so nothing says that Shining Fates' Pikachu V box is the other Pikachu V
  // box, or the anniversary's Classic Collection the one of 2023. A page still there (a, c, f, h, k, n) is never sent anywhere.
  assert.deepEqual(Object.fromEntries(merged), {
    "zapdos-30c": { to: "zapdos", id: "b" },
    "sf-kingambit": { to: "kingambit", id: "d" },
    "delta-box-old": { to: "delta-reign-booster-box", id: "m" },
    "black-bolt-booster-box": { to: "black-bolt-sv11b-japanese-booster-box", id: "o" },
  });
});

test("an address that ended stays with its product for good, also when that one joins another", () => {
  const zapdos: ProductPage = { id: "z2", slug: "zapdos-2", groupKey: "tin|cel30|mini-zapdos", name: "30th Celebration Mini Tin [Zapdos]" };
  const culled = {
    // Left out for want of shops, and still in the database: a type page, as ever.
    "zapdos-2": "tins",
    // Left out and then deleted, so only the words of its address say what it was.
    "30th-celebration-mini-tin-zapdos-30c": "tins",
    "a-tin-nobody-knows": "tins",
    // Moved on earlier days: once to a page that is still there, once to one that has moved since.
    "zapdos-first": "p:zapdos-2:z0",
    "zapdos-second": "p:zapdos-old:z1",
    "zapdos-by-words": "p:zapdos-old",
    // To a product that is gone altogether: kept, for the day it comes back.
    "moltres-first": "p:moltres-gone:m0",
  };
  const old: ProductPage = { id: "zo", slug: "zapdos-old", groupKey: "tin|cel30|mini-zapdos-old", name: "30th Celebration Mini Tin [Zapdos]" };
  const merged = mergedPages([zapdos], new Map(), { products: [old], culled });
  assert.deepEqual(Object.fromEntries(merged), {
    "zapdos-old": { to: "zapdos-2", id: "zo" },
    "30th-celebration-mini-tin-zapdos-30c": { to: "zapdos-2" },
    "zapdos-first": { to: "zapdos-2", id: "z0" },
    "zapdos-second": { to: "zapdos-2", id: "z1" },
    "zapdos-by-words": { to: "zapdos-2" },
    "moltres-first": { to: "moltres-gone", id: "m0" },
  });
});

// 2026-12-22: the old address of 37 pages like these led to the list of every blister, tin or collection until their last old row was gone.
test("a page left out while its listings are on another product's page leads there, and its alerts with it", () => {
  const products: ProductPage[] = [
    { id: "a", slug: "destined-rivals-checklane-blister-eevee", groupKey: "blister|sv10|checklane-eevee", name: "Destined Rivals Checklane Blister - Eevee" },
    { id: "b", slug: "destined-rivals-single-pack-blister-eevee", groupKey: "blister|sv10|1pack-eevee", name: "Destined Rivals Single Pack Blister [Eevee]" },
    { id: "c", slug: "tournament-collection", groupKey: "collection|-|tournament", name: "Tournament Collection" },
  ];
  // c is left out for want of stores: its own product still, so it keeps the list of its type.
  assert.deepEqual(Object.fromEntries(movedAway(products, new Set(["a"]), new Map())), { "destined-rivals-single-pack-blister-eevee": { to: "destined-rivals-checklane-blister-eevee", id: "b" } });
  assert.equal(movedAway(products, new Set(["a", "b", "c"]), new Map()).size, 0, "a page that is listed is never sent anywhere");
  assert.equal(movedAway(products, new Set(["c"]), new Map()).size, 0, "nor to a page that is not listed itself");
});

test("a run without a TCGplayer read folds with the last map written, so rows never move back for a day", () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "twins-"));
  const twins = tcgSetTwins([cat(553000, "Kingambit Illustration Collection", "SV: Shrouded Fable")]);
  writeTcgTwins(twins as Map<string, { set: string; identity: SealedIdentity; title: string }>, dir);
  const saved = readTcgTwins(dir);
  assert.equal(saved.get("collection|-|illustration-kingambit")?.set, "sv6pt5");
  const s: StoreRead = { store: shop, ok: true, error: null, products: 1, rediscovered: false, ms: 0, rows: [row("Shrouded Fable - Illustration Collection - Kingambit", 3499)] };
  assert.equal(foldSetTwins([s], saved), 1);
  assert.equal(s.rows[0].identity.groupKey, "collection|-|illustration-kingambit");
  // An empty map never replaces a good one.
  writeTcgTwins(new Map(), dir);
  assert.equal(readTcgTwins(dir).size, 1);
  fs.rmSync(dir, { recursive: true });
});

test("the store noise rules refuse nothing sealed and merge no counts", () => {
  assert.equal(key("Pokemon TCG - ME: 30th Celebration Classic Collection"), "collection|cel30|classic");
  // Only the celebration codes go: a bracketed count stays part of the key.
  assert.equal(key("Pikachu Poster Collection (12P)"), "collection|-|12p-pikachu-poster");
  assert.equal(key("Delta Reign 3 Pack Blister [3PK]"), key("Delta Reign 3 Pack Blister"));
});
