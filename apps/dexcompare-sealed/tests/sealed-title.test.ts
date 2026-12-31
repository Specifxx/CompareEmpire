// Real store titles (seen in the 2026-09-25 store probe) and what identify()
// must make of them. Wrong merges are the expensive failure, so most of these
// assert that two different products do NOT share a groupKey.
import { test } from "node:test";
import assert from "node:assert/strict";
import { canonicalName, classify, cleanName, damagedByHandle, detectSet, foreignByHandle, identify, identifyAny, isIdentity, floorCents, titleCase } from "../src/lib/sealed-title";
import { ONE_OF_TWO_NAMES } from "../src/lib/product-lines";

function key(title: string, strict = false): string {
  const id = identify(title, { strict });
  return isIdentity(id) ? id.groupKey : `REJECT:${id}`;
}

test("set products group by set + type across store wordings", () => {
  const a = key("Pokémon TCG: Scarlet & Violet—Surging Sparks Elite Trainer Box");
  const b = key("Pokemon Surging Sparks ETB");
  const c = key("POKÉMON TCG Scarlet & Violet 8: Surging Sparks Elite Trainer Box (English)");
  assert.equal(a, "sv8|etb");
  assert.equal(b, a);
  assert.equal(c, a);
  assert.equal(key("Mega Evolution: Pitch Black - Booster Box"), "me5|booster-box");
  assert.equal(key("Pokemon TCG 30th Celebration Elite Trainer Box"), "cel30|etb");
  assert.equal(key("Pokemon TCG - Scarlet & Violet Booster Case"), "sv1|booster-box-case");
  assert.equal(key("Pokemon 151 Booster Bundle"), "sv3pt5|booster-bundle");
  assert.equal(key("Pokémon TCG: Prismatic Evolutions Pokémon Center Elite Trainer Box"), "sv8pt5|pc-etb");
});

test("a series name never stands in for an unknown set", () => {
  // If "Pitch Black" weren't in SETS this must be "no set", not Mega Evolution (me1).
  assert.equal(detectSet("Mega Evolution: Some Future Set - Booster Box"), null);
  assert.equal(detectSet("Pokémon Mega Evolution Elite Trainer Box")?.code, "me1");
  assert.equal(detectSet("Pokemon TCG ME01 Mega Evolution Booster Box")?.code, "me1");
  assert.equal(detectSet("Scarlet & Violet - Paldea Evolved Booster Box")?.code, "sv2");
  assert.equal(detectSet("Sword & Shield Evolving Skies Booster Box")?.code, "swsh7");
});

test("longest set name wins", () => {
  assert.equal(detectSet("Prismatic Evolutions Booster Bundle")?.code, "sv8pt5");
  assert.equal(detectSet("XY Evolutions Booster Box")?.code, "xy12");
  assert.equal(detectSet("Crown Zenith Galarian Gallery collection")?.code, "swsh12pt5");
});

test("151 is only the set when it isn't a card number or count", () => {
  assert.equal(detectSet("Pokemon 151 Elite Trainer Box")?.code, "sv3pt5");
  assert.equal(detectSet("Charizard ex 199/151")?.code ?? null, null);
  assert.equal(detectSet("Bulk lot 151 cards")?.code ?? null, null);
});

test("different collections, tins and blisters in one set never merge", () => {
  const tinA = key("Pokémon TCG: Paldean Fates Tin (Iron Treads)");
  const tinB = key("Pokémon TCG: Paldean Fates Tin (Great Tusk)");
  assert.notEqual(tinA, tinB);
  const premium = key("Pokémon TCG: Prismatic Evolutions Premium Figure Collection");
  const superPremium = key("Pokémon TCG: Prismatic Evolutions Super-Premium Collection");
  const binder = key("Prismatic Evolutions Binder Collection");
  assert.equal(new Set([premium, superPremium, binder]).size, 3);
  assert.notEqual(key("Charizard ex Premium Collection"), key("Charizard ex Super-Premium Collection"));
  assert.notEqual(key("Surging Sparks 3 Pack Blister (Zapdos)"), key("Surging Sparks Checklane Blister (Zapdos)"));
});

test("the same collection merges across wordings", () => {
  assert.equal(key("Pokémon TCG: Charizard ex Premium Collection"), key("Charizard EX Premium Collection Box - Pokemon"));
  assert.equal(key("Surging Sparks 3-Pack Blister - Zapdos"), key("Pokemon Surging Sparks 3 Pack Blister (Zapdos)"));
  assert.equal(key("Pokemon TCG Paldean Fates Tin - Iron Treads"), key("Pokémon TCG: Paldean Fates Tin (Iron Treads)"));
});

test("too-vague titles are refused rather than merged", () => {
  assert.equal(key("Pokemon TCG: 2-Pack Blister"), "REJECT:vague");
  assert.equal(key("Pokémon Mini Tin"), "REJECT:vague");
  assert.equal(key("Pokemon TCG - Checklane Blister"), "REJECT:vague");
});

test("singles, slabs, accessories, lots and store-made products are refused", () => {
  assert.equal(key("Charizard ex 223/197 Obsidian Flames"), "REJECT:not-sealed");
  assert.equal(key("PSA 10 Umbreon VMAX Evolving Skies"), "REJECT:not-sealed");
  assert.equal(key("Pokemon TCG Random Assorted 50-Card Value Lot - Bonus Holos"), "REJECT:not-sealed");
  assert.equal(key("ULTRA Pack - Pokemon 5-Card Hit Pack"), "REJECT:not-sealed");
  assert.equal(key("Surging Sparks Card Sleeves (65ct)"), "REJECT:accessory");
  assert.equal(key("Pokemon Card Game Official Card Long Card Box 30th Celebration"), "REJECT:accessory"); // S$15, the first line of Singapore's collections page
  assert.equal(key("Ultra Pro Pokémon Elite Trainer Box Acrylic Case"), "REJECT:accessory");
  // Three folders for a deck, not three booster packs (mantisgamestudio, saltcitygames, gamersathart; 2026-12-22)
  assert.equal(key("Pokemon Tournament Folio 3 Pack Series 1 Charizard, Blastoise, Venusaur - Pokemon"), "REJECT:accessory");
  assert.equal(key("Pokemon Series 1 Tournament Folio 3-Pack (Charizard, Blastoise, and Venusaur)"), "REJECT:accessory");
  assert.equal(key("Pokemon Tournament Folios 3-Pack – Charizard, Blastoise, Venusaur (Series 1)"), "REJECT:accessory");
  assert.equal(key("Pokemon TCG - Sword & Shield - Vivid Voltage - Collectors Album"), "REJECT:accessory");
  assert.equal(key("3x Surging Sparks Elite Trainer Box"), "REJECT:multiple");
  assert.equal(key("Surging Sparks Booster Pack x5"), "REJECT:multiple");
  assert.equal(key("Empty Surging Sparks Elite Trainer Box"), "REJECT:not-sealed");
});

test("other languages are refused", () => {
  assert.equal(key("Japanese Pokémon Terastal Festival ex Booster Box"), "REJECT:foreign");
  assert.equal(key("Pokemon Surging Sparks Booster Box (JP)"), "REJECT:foreign");
  assert.equal(key("Pokémon Karmesin & Purpur Stürmische Funken Display (Deutsch)"), "REJECT:foreign");
  assert.equal(key("Pokemon Scarlet & Violet 151 Booster Box Chinese"), "REJECT:foreign");
  assert.equal(key("ポケモンカードゲーム テラスタルフェスex BOX"), "REJECT:foreign");
});

test("other games are refused, strictly in mixed collections", () => {
  assert.equal(key("One Piece OP-09 Emperors in the New World Booster Box", true), "REJECT:not-pokemon");
  assert.equal(key("Disney Lorcana Azurite Sea Booster Box"), "REJECT:not-pokemon");
  assert.equal(key("Riftbound: League of Legends Origins Booster Display"), "REJECT:not-pokemon");
  // A set name alone isn't enough in a store-wide pre-order collection.
  assert.equal(key("Surging Sparks Booster Box", true), "REJECT:not-pokemon");
  assert.equal(key("Pokemon Surging Sparks Booster Box", true), "sv8|booster-box");
});

test("wholesale displays and odd pack counts are not the set's booster box", () => {
  assert.equal(classify("Pokémon TCG Scarlet & Violet 151 Mini Tin Display"), null);
  assert.equal(classify("Pokemon Sleeved Booster Display (24)"), null);
  assert.equal(classify("Pokemon TCG ME01 Mega Evolution Enhanced Booster Box"), null);
  assert.equal(classify("Pokemon Pitch Black Half Booster Box"), null);
  // Plurals, as a Singapore store titles it (it was ranked as the S$135 "booster box").
  assert.equal(classify("Pitch Black Half Booster Boxes"), null);
  assert.equal(classify("Pokemon Mega Evolution Enhanced Booster Displays"), null);
  // An 18-pack "booster box" is a half display (a eurozone store's title; ranked as the €132.99 box).
  assert.equal(classify("Pitch Black Booster Box (18 Boosters) - Pitch Black"), null);
  assert.equal(classify("Pokemon Delta Reign Booster Display Box (18 Packs)"), null);
  // A real 36-pack box is still a booster box.
  assert.equal(classify("Pokemon TCG Pitch Black Booster Box - ME05: Pitch Black (ME05) 36 packs"), "booster-box");
});

test("named boxes and calendars are collections", () => {
  assert.equal(classify("Pokemon TCG Crown Zenith - Morpeko V Union Box"), "collection");
  assert.equal(classify("POKÉMON TCG Holiday 2023 Calendar"), "collection");
  assert.equal(classify("Pokemon TCG - Sword & Shield Trainer Box"), "etb");
});

test("price floors scale per market", () => {
  assert.equal(floorCents("booster-box", "US"), 7000);
  assert.equal(floorCents("booster-box", "AU"), 10500);
  assert.ok(floorCents("booster-pack", "UK") < floorCents("booster-pack", "US"));
  // The Deck Crafter's Collection is cheaper than its kind, by the name of each of its pages and by its key.
  for (const p of ["Deck Crafter’s Collection", "Deck Crafter's Collection - Meowth EX", "collection|-|crafter"]) assert.equal(floorCents("collection", "US", p), 400, p);
  assert.equal(floorCents("collection", "CA", "collection|-|crafter-ex-meowth"), 548);
  assert.equal(floorCents("collection", "US", "Mega Zygarde ex Premium Collection"), 800);
  // So is a blister of one pack, but not a premium one, a three-pack one, or another type that says "single pack".
  for (const p of ["blister|me7|checklane", "blister|me7|checklane-tynamo", "Flowing Fists Checklane Blister", "Pitch Black 1-Pack Blister"]) assert.equal(floorCents("blister", "US", p), 350, p);
  for (const p of ["blister|me7|checklane-premium", "Flowing Fists - Premium Checklane Blister - Primarina", "blister|me7|3pack"]) assert.equal(floorCents("blister", "US", p), 500, p);
  assert.equal(floorCents("jp-booster-box", "US", "Black Bolt Booster Box Japanese Single Pack"), 2500);
});

test("store wordings of the same blister merge; set codes and numerals are noise", () => {
  assert.equal(key("Scarlet & Violet 9: Journey Together Check Lane Blister (Pikachu)"), key("Journey Together Checklane Blister - Pikachu"));
  assert.equal(key("Mega Evolution ME06 - Delta Reign 3-Booster Blister"), key("Pokemon Delta Reign Three Booster Blister"));
  assert.equal(key("Mega Evolution - Chaos rising - 3 packs blister bundle"), key("Chaos Rising 3 Pack Blister"));
});

test("packaging words don't override the product's name", () => {
  assert.equal(classify("(SV4.5) Paldean Fates Tech Sticker Blister Collection"), "collection");
  assert.equal(key("(SV4.5) Paldean Fates Tech Sticker Blister Collection"), key("Paldean Fates Tech Sticker Collection"));
  assert.equal(classify("Mega Evolution ME02 - Phantasmal Flames - Sleeved Blister"), "sleeved-booster");
});

test("rarities and letter-prefixed card numbers are singles", () => {
  assert.equal(key("Flareon EX - RC6/RC32 - Ultra Rare - Generations Radiant Collection"), "REJECT:not-sealed");
  assert.equal(key("Umbreon VMAX TG23/TG30 Brilliant Stars"), "REJECT:not-sealed");
  assert.equal(key("XY - Mega Elite Trainer Deck Shield (Mega Gengar/Lucario)"), "REJECT:accessory");
});

test("collection names drop the series prefix stores add", () => {
  const id = identify("Mega Evolution - 30th Celebration - Tech Sticker Collection");
  assert.ok(isIdentity(id));
  assert.equal(id.name, "30th Celebration - Tech Sticker Collection");
  const b = identify("Pokémon TCG: Scarlet & Violet - Grand Adventure Collection");
  assert.ok(isIdentity(b));
  assert.equal(b.name, "Grand Adventure Collection");
  const c = identify("(SV4.5) Paldean Fates Tech Sticker Blister Collection");
  assert.ok(isIdentity(c));
  assert.equal(c.name, "Paldean Fates Tech Sticker Blister Collection");
});

test("EU stores' other-language editions are refused (titles from the 2026-09-25 probe)", () => {
  for (const t of [
    "Display Black Bolt - SV11B - Japonais",
    "Display Pokémon 151 - SV2A - Japonais",
    "Pokémon: White Flare (sv11W) Booster / Display (Koreanisch)",
    "Pokémon: Pikachu V-Union Box (Vereinfachtes Chinesisch)",
    "Pokémon: 30th Celebration (30th C) Booster / Display (Vereinfachtes Chinesisch)",
    "Pokemon ex Kampf Deck - Ampharos ex - Deutsches Sammelkartenspiel",
    "Pokémon Mega-Glurak X-ex Ultra-Premium-Kollektion",
    "151 Display 20 Buste (JAP)",
    // An English edition, but titled in Italian: its set can't be read, so it's
    // refused rather than guessed.
    "Avventure Insieme: Blister da 3 Buste Scrafty (ENG)",
    "151: Journey Slim Booster",
    "Pokemon Surging Sparks Elite Trainer Box VF",
  ]) {
    assert.equal(key(t), "REJECT:foreign", t);
  }
  // English editions in the same shops still pass.
  assert.equal(key("Pokémon: Pitch Black Booster Bundle (Englisch)"), "me5|booster-bundle");
  assert.equal(key("Paradox Rift Booster Pack"), "sv4|booster-pack");
  assert.equal(key("Pokemon Surging Sparks Display (EN)"), "sv8|booster-box");
});

test("store filler and English-edition markers don't split a product", () => {
  assert.equal(key("Pokemon Mega Charizard Tin (Englisch)"), key("Pokémon TCG: Mega Charizard Tin"));
  assert.equal(key("Mega Charizard Tin - Single"), key("Mega Charizard Tin"));
  assert.equal(key("Pokemon Mega Charizard Tin - Anglais"), key("Mega Charizard Tin"));
  assert.equal(key("Pokémon Collezione Coppia Mega Charizard (ITA)"), "REJECT:foreign");
  assert.equal(key("Pokémon Lata Mega Charizard ex"), "REJECT:foreign");
});

test("a series name followed by a set code is also dropped from names", () => {
  const id = identify("Mega Evolution ME03: Perfect Order Checklane - Makuhita");
  assert.ok(isIdentity(id));
  assert.equal(id.name, "Perfect Order Checklane - Makuhita");
});

// ── TCGplayer's catalogue names (2026-09-27), and the store titles for the same
// products. Each of these was filed on the wrong product before.

test("an \"Elite Booster Box\" is a mistyped Elite Trainer Box, never the booster box", () => {
  assert.equal(key("Pokémon TCG - Delta Reign Elite Booster Box"), "REJECT:unclassified");
  assert.equal(key("Pokémon TCG - Delta Reign Elite Trainer Box"), "me6|etb");
  assert.equal(key("Pokémon TCG - Delta Reign Booster Box"), "me6|booster-box");
});

test("ETB Plus and cases of Pokémon Center ETBs are not the plain ETB or its case", () => {
  assert.equal(key("Sword & Shield Elite Trainer Box Plus [Zamazenta]"), "REJECT:unclassified");
  assert.equal(key("Crown Zenith Pokemon Center Elite Trainer Box Plus"), "REJECT:unclassified");
  assert.equal(key("Surging Sparks Pokemon Center Elite Trainer Box (Exclusive) Case"), "REJECT:unclassified");
  assert.equal(key("Pokemon Go Pokemon Center Elite Trainer Box Plus Case (Exclusive)"), "REJECT:unclassified");
  assert.equal(key("Surging Sparks Elite Trainer Box Case"), "sv8|etb-case");
  assert.equal(key("Sword & Shield Elite Trainer Box [Zamazenta]"), "swsh1|etb");
});

test("displays of booster bundles and master cartons are not the bundle or its case", () => {
  assert.equal(key("Black Bolt Booster Bundle Display"), "REJECT:unclassified");
  assert.equal(key("151 Booster Bundle Display Case"), "REJECT:unclassified");
  assert.equal(key("Pokémon TCG - Display booster bundle Destined Rivals (ingles)"), "REJECT:unclassified");
  assert.equal(key("Stellar Crown Sleeved Booster Master Carton"), "REJECT:unclassified");
  assert.equal(key("POKEMON TCG - SCARLET VIOLET 151 BOOSTER BUNDLE CASE (10 BUNDLES) SEALED DISPLAY"), "sv3pt5|booster-bundle-case");
  assert.equal(key("Black Bolt Booster Bundle"), "zsv10pt5|booster-bundle");
});

test("fun packs, mini packs and promo packs are not the set's booster pack", () => {
  assert.equal(key("Destined Rivals Fun Pack"), "REJECT:unclassified");
  assert.equal(key("Unified Minds Mini Pack"), "REJECT:unclassified");
  assert.equal(key("Team Up - Mini Booster Pack"), "REJECT:unclassified");
  assert.equal(key("McDonald's 25th Anniversary Booster Pack"), "REJECT:unclassified");
  assert.equal(key("General Mills 25th Anniversary Booster Pack"), "REJECT:unclassified");
  assert.equal(key("Detective Pikachu Special Promo Booster Pack"), "REJECT:unclassified");
  assert.equal(key("POP Series 3 Pack"), "REJECT:unclassified");
  assert.equal(key("Celebrations Booster Pack"), "cel25|booster-pack");
  // "Base Set 2" is a set, not a 2-pack blister.
  assert.equal(classify("Base Set 2 Booster Pack"), "booster-pack");
});

test("displays and multiples in TCGplayer's wording are refused", () => {
  assert.equal(key("Stellar Crown Build & Battle Box [Set of 10]"), "REJECT:multiple");
  assert.equal(key("Paldea Legends Tins [Bundle of 2] (International Version)"), "REJECT:multiple");
  assert.equal(key("Kanto Friends Mini Tins 5-Pack"), "REJECT:multiple");
  assert.equal(key("Sam's Club 151 (4 Mini Tins + 4 Promo Cards Bundle)"), "REJECT:multiple");
  assert.equal(key("Pokémon - Paldean Fates 5 Mini Tins"), "REJECT:multiple");
  assert.equal(key("V Battle Deck Display [Venusaur V/Blastoise V]"), "REJECT:unclassified");
  assert.equal(key("Team Up Prerelease Kit Display"), "REJECT:unclassified");
  assert.equal(key("2024 World Championships Deck Display"), "REJECT:unclassified");
  // One mini tin still identifies.
  assert.equal(key("Kanto Friends Mini Tin"), "tin|-|friends-kanto-mini");
});

test("a retailer's edition or bundle of a set product is not the product", () => {
  assert.equal(key("Prismatic Evolutions Elite Trainer Box and Pokeball (Sam's Club)"), "REJECT:retail-edition");
  assert.equal(key("Prismatic Evolutions Elite Trainer Box (Dollar General Exclusive)"), "REJECT:retail-edition");
  // Refused either way; the "+" between two products is read first (multiple), before the retailer name.
  assert.equal(key("Costco Pokemon Collector 3-Pack: Scarlet & Violet 151 ETB + Paldea Legends Tins"), "REJECT:multiple");
  assert.equal(key("Costco Pokemon Surging Sparks 2-Pack Trainer Box and Booster Bundle"), "REJECT:unclassified");
  assert.equal(key("Surging Sparks Elite Trainer Box and Booster Bundle"), "REJECT:unclassified");
  // A retailer-exclusive collection or blister is its own product: its name says which.
  assert.notEqual(
    key("Pitch Black Premium Checklane Blister [Tyrunt, Tyrantrum] (Target Exclusive)"),
    key("Pitch Black Premium Checklane Blister [Amaura, Aurorus] (Target Exclusive)"),
  );
  assert.ok(!key("Pitch Black Premium Checklane Blister [Tyrunt, Tyrantrum] (Target Exclusive)").startsWith("REJECT"));
});

// 22 December 2026: 28 US shops on one page and 8 on the other, the cheapest of them ($5.99) on the smaller page.
test("a single pack blister and a checklane blister of one Pokémon are one product", () => {
  const same = (k: string, titles: string[]) => titles.forEach((t) => assert.equal(key(t), k, t));
  same("blister|me5|checklane-slowpoke", [
    "Pitch Black Single Pack Blister [Slowpoke] - ME05: Pitch Black (ME05)",
    "Pokemon Mega Evolution - Pitch Black Checklane Blister Pack [Slowpoke]",
    "Pokémon TCG: Pitch Black - Checklane Blister - Slowpoke",
  ]);
  same("blister|me7|checklane-tynamo", [
    "Flowing Fists Single Pack Blister [Tynamo]",
    "Pokémon TCG: Flowing Fists - Blister Pack - Single Booster - Tynamo Promo Card",
    "Pokemon Flowing Fists ME07  [Tynamo] Checklane Blister",
    "Mega Evolution Flowing Fists - Checklane Blister Pack (Tynamo) (Pre-Order)",
  ]);
  same("blister|me6|checklane-spritzee", ["Mega Evolution: Delta Reign - Single Pack Blister [Spitzee]", "Delta Reign Spritzee Blister Pack", "Pokemon Delta Reign Blister Pack Spritzee"]);
  // Another Pokémon is another product.
  assert.notEqual(key("Pokemon TCG: Flowing Fists - Premium Checklane Blister - Bastiodon"), key("Flowing Fists Single Pack Blister [Tynamo]"));
  assert.notEqual(key("Pokémon Delta Reign Checklane Blister - Spritzee"), key("Delta Reign 3 Pack Blister [Seel]"));
  assert.ok(!key("Delta Reign 3 Pack Blister [Spritzee]").includes("checklane"), "three packs");
});

// 24 December 2026: "Pitch Black Premium Checklane Blister" opened at US$6.00, the price of a plain one; the premium one, with two or three
// promo cards, costs US$13 to US$25.
test("a premium checklane blister that names no Pokémon is not the plain one", () => {
  const same = (k: string, titles: string[]) => titles.forEach((t) => assert.equal(key(t), k, t));
  same("blister|me5|checklane-premium", ["Pokémon TCG: Mega Evolution—Pitch Black Premium Checklane Blister (Random)", "Pokémon Pitch Black Premium Checklane Blister - EN"]);
  same("blister|me5|checklane", ["Pokemon ME05 Pitch Black Checklane Blister", "Pokémon TCG: Mega Evolution - Pitch Black Single Pack Blister", "Mega Evolution: Pitch Black Single Pack Blister"]);
  same("blister|me7|checklane", ["[Pre-Order] Pokémon ME07 Flowing Fists Single Pack Blister", "Flowing Fists Checklane Blister Pack"]);
  same("blister|sv6|checklane-premium", ["Twilight Masquerade Premium Single Booster Blister with either Kingdra OR Porygon-Z"]);
  assert.equal(key("Chaos Rising Single Pack Blister with Metallic Coin"), key("Chaos Rising Checklane Blister with Metallic Coin"));
  // Its promo cards say it too.
  assert.equal(key("Pokemon Chaos Rising 1 Pack Blister 3 Promos Coin"), "blister|me4|checklane-premium");
  assert.equal(key("Pokemon Pitch Black Single Pack Blister with Three Promo Cards"), "blister|me5|checklane-premium");
  assert.ok(key("Pokemon Pitch Black Single Pack Blister Three Styles").startsWith("blister|me5|checklane"));
  // One that names its Pokémon needs no mark: no Pokémon is on both kinds.
  assert.equal(key("Pokemon TCG: Flowing Fists - Premium Checklane Blister - Bastiodon"), key("Flowing Fists Checklane Blister - Bastiodon"));
  // One blister of three packs.
  assert.equal(key("Pokemon TCG Mega Evolution Delta Reign (ME06) Three-Booster Blister (Single Pack)"), key("Pokemon TCG Delta Reign 3 Pack Blister"));
});

test("single-pack, 2-pack and 3-pack blisters of one Pokémon are three products", () => {
  const three = key("Obsidian Flames 3 Pack Blister [Houndstone]");
  const single = key("Obsidian Flames Single Blister Pack [Houndstone]");
  assert.notEqual(three, single);
  assert.equal(single, key("Pokemon Obsidian Flames Single Pack Blister (Houndstone)"));
  assert.equal(three, key("Obsidian Flames Blister (Houndstone)")); // three is the default
  assert.notEqual(key("2-Pack Blister [Zarude]"), key("3 Pack Blister [Zarude]"));
  assert.equal(key("Collector's Pin Two Pack Blisters [Jirachi]"), key("2 Booster Packs & Jirachi Collector's Pin"));
  assert.equal(key("Pokemon TCG: 2-Pack Blister"), "REJECT:vague");
});

test("numbered series, Mega Y and Special Collections are part of a product's identity", () => {
  const s1 = key("First Partner Illustration Collection (Series 1)");
  assert.notEqual(s1, key("First Partner Illustration Collection (Series 2)"));
  assert.equal(key("First Partner Illustration Collection (Series 2)"), key("Pokémon TCG - First Partner Illustration Collection Series 2"));
  assert.notEqual(key("Mega Charizard X Collection"), key("Mega Charizard Y Collection"));
  assert.notEqual(key("Mega Charizard Tin (Mega Charizard Y)"), key("Mega Charizard Tin (Mega Charizard X)"));
  assert.equal(key("Mega Charizard Tin (Mega Charizard X)"), key("Pokemon Mega Charizard X Tin"));
  // X stays the unmarked form, so the one Ultra-Premium Collection keeps one key.
  assert.equal(key("Mega Charizard X ex Ultra Premium Collection"), key("Mega Charizard ex Ultra-Premium Collection"));
  assert.notEqual(key("Charizard ex Special Collection"), key("Charizard ex Premium Collection"));
  assert.equal(key("Charizard ex Premium Collection"), key("Pokemon Charizard EX Premium Collection Box"));
  assert.equal(key("Lucario VSTAR Special Collection"), key("Pokemon: Lucario VStar Special Collection Box"));
  assert.equal(key("Pokemon Special Collection"), "REJECT:vague");
});

test("a Pokémon Center ETB named with a series-named set finds its set", () => {
  assert.equal(key("Mega Evolution Pokemon Center Elite Trainer Box (Exclusive) [Mega Gardevoir]"), "me1|pc-etb");
  assert.equal(key("Mega Evolution - Elite Trainer Box (Mega Gardevoir) (Pokemon Center Exclusive)"), "me1|pc-etb");
  assert.equal(key("Scarlet & Violet Pokemon Center Elite Trainer Box (Exclusive) [Koraidon]"), "sv1|pc-etb");
});

test("'Special Collection' is only identity for the Pokémon sold as both a Special and a Premium Collection", () => {
  // Most Special Collections are also listed without the word: one product.
  assert.equal(key("Zacian V-Union Box"), key("Zacian V-UNION Special Collection"));
  assert.equal(key("Prismatic Evolutions Accessory Pouch Collection"), key("Prismatic Evolutions Accessory Pouch Special Collection"));
  assert.equal(key("Celebrations Collection [Pikachu V-UNION]"), key("Celebrations Special Collection Pikachu V-UNION"));
  assert.equal(key("V-union Box - Morpeko"), key("Morpeko V-UNION Special Collection"));
  // Both exist, at different prices, for these (TCGplayer lists both of each).
  assert.notEqual(key("Kleavor VSTAR Special Collection"), key("Kleavor VSTAR Premium Collection"));
  assert.notEqual(key("Pikachu VMAX Special Collection"), key("Pikachu VMAX Premium Collection"));
  assert.notEqual(key("Lucario VSTAR Special Collection"), key("Lucario VSTAR Premium Collection"));
});

test("a set-less collection of a Special-and-Premium Pokémon that names neither is too vague to file", () => {
  // Beaches TCG (2026-10-19): its photo is the Special Collection; with four Canadian "Charizard EX Box" listings
  // at C$360 and up, it was being filed as the Premium Collection.
  for (const t of ["Pokemon - Charizard Ex Box", "Charizard EX Box", "Pokemon Charizard EX Box"]) assert.equal(key(t), "REJECT:vague", t);
  assert.equal(key("Pokémon TCG: Charizard ex Premium Collection"), "collection|-|charizard-ex");
  assert.equal(key("Pokémon TCG: Charizard ex Special Collection"), "collection|-|charizard-ex-special");
  assert.equal(key("Pokemon Charizard EX Super-Premium Collection Box"), "collection|-|charizard-ex-super");
  // A set's own box is named by its set.
  assert.equal(key("XY: Evolutions - Charizard EX Box"), "collection|xy12|charizard-ex");
  assert.equal(key("Pokémon TCG: Crown Zenith Pikachu VMAX Box"), "collection|swsh12pt5|pikachu-vmax");
});

test("the Mega Y marker: only a Charizard or Mewtwo title that names no X", () => {
  const y = key("Mega Charizard Tin (Mega Charizard Y)");
  // The assorted listing is not the Y product.
  for (const t of ["Mega Charizard X & Y Tin", "Mega Charizard X/Y Tin", "Mega Charizard Tin (X & Y Assorted)", "Mega Charizard Y/X Tin", "Mega Charizard X OR Y Tin"]) {
    assert.notEqual(key(t), y, t);
  }
  assert.equal(key("XY Furious Fists Premium Collection Mega Charizard Y"), key("Furious Fists Premium Collection (Mega Charizard Y)"));
  // The "X & Y" series and the Spanish "y" are not the Y form.
  assert.equal(key("X & Y - Kangaskhan EX Box"), key("Kangaskhan EX Box"));
  assert.equal(key("Cyrus y Klara Premium Tournament Collection"), key("Klara & Cyrus Premium Tournament Collection"));
});

test("an 'assorted' ex Box naming no Pokémon, or an assorted Mega Charizard X/Y product, is whichever the shop sends: a page of its own", () => {
  // Beaches TCG (2026-10-19) and the listings the same rule caught elsewhere. Refused until 22 December 2026, when the listings that
  // name none got a page together, as the "either" blisters have.
  assert.equal(key("Pokemon 30th anniversary ex box assorted"), "collection|cel30|ex");
  assert.equal(key("Pokémon TCG: Mega Evolution - Ascended Heroes Mega Ex Box (Assorted)"), "collection|me2pt5|ex-mega");
  assert.equal(key("Mega Charizard Tin - Assorted"), "tin|-|charizard-ex-mega");
  assert.equal(key("Pokémon TCG: Mega Charizard ex Tin (X & Y Assorted)"), "tin|-|charizard-ex-mega");
  // Each box or tin of the line is its own product.
  assert.equal(key("Pokemon TCG 30th Celebration Greninja ex Box"), "collection|cel30|ex-greninja");
  assert.equal(key("Mega Charizard Tin (Mega Charizard Y)"), "tin|-|charizard-ex-mega-y");
  // A set's assorted mini tins and tech sticker collections file as the set's product too.
  assert.equal(key("Pokémon TCG: 30th Celebration Mini Tin (Assorted)"), "tin|cel30|mini");
  assert.equal(key("Pokémon TCG: 30th Celebration Tech Sticker Collection (Assorted)"), "collection|cel30|sticker-tech");
});

test("a title naming a Pokémon but no product is refused, never a page of its own", () => {
  // Beaches TCG (2026-10-19): Black or White Kyurem's ex box? Mega Gengar's tin is the Mega Moonlit Tin.
  assert.equal(key("Pokemon Kyurem ex box"), "REJECT:vague");
  assert.equal(key("Mega Gengar tin"), "REJECT:vague");
  // The products those titles could be, and the shapes left alone.
  assert.equal(key("Pokémon TCG: Black Kyurem ex Box"), "collection|-|black-ex-kyurem");
  assert.equal(key("White Kyurem Box"), "collection|-|kyurem-white");
  assert.equal(key("Kyurem V Box"), "collection|-|kyurem-v");
  assert.equal(key("EX Tin [Kyurem]"), "tin|-|ex-kyurem");
  assert.equal(key("Pokemon Mega Moonlit Tin - Mega Gengar ex"), "tin|-|ex-gengar-mega-moonlit");
  assert.equal(key("Mega Gengar ex Tin"), "tin|-|ex-gengar-mega");
  assert.equal(key("Pokémon TCG: Mega Charizard Tin"), "tin|-|charizard-ex-mega"); // its Mega is a Pokémon ex, said or not
});

test("pack counts in either word order: 'Blister Pack - Single Booster', 'Two-Booster Blister'", () => {
  assert.equal(key("Surging Sparks - Blister Pack - Single Booster - Wooper"), key("Surging Sparks Single Pack Blister [Wooper]"));
  assert.equal(key("Journey Together - Blister Pack - Single Booster - Scraggy Promo Card"), key("Journey Together Single Pack Blister [Scraggy]"));
  assert.equal(key("Prismatic Evolutions Two-Booster Blister"), key("Prismatic Evolutions 2 Pack Blister"));
  assert.notEqual(key("Prismatic Evolutions Two-Booster Blister"), key("Prismatic Evolutions 3 Pack Blister"));
  // A checklane is single-pack by definition and keeps its own key.
  assert.equal(key("Surging Sparks Checklane Blister [Pikachu]"), "blister|sv8|checklane-pikachu");
});

test("'Pokémon Center' names a set's product only as a Pokémon Center ETB", () => {
  assert.equal(detectSet("Scarlet & Violet – Pokémon Center Hiroshima Special Box (289/260/261/SV-P)"), null);
  assert.equal(key("Scarlet & Violet Pokemon Center Elite Trainer Box"), "sv1|pc-etb");
});

test("'30th Celebrations' is the 30th Celebration set, never Celebrations (2021)", () => {
  assert.equal(detectSet("Pokémon TCG: 30th Celebrations Elite Trainer Box")?.code, "cel30");
  assert.equal(key("Pokemon: 30th Celebrations Elite Trainer Box"), key("30th Celebration Elite Trainer Box"));
  assert.equal(key("Pokémon 30th Celebrations Poster Collection"), key("Pokémon TCG - Mega Evolution - 30th Celebration - Poster Collection"));
  assert.equal(key("BLISTER 2 BOOSTER PACK 30TH CELEBRATIONS POKEMON"), "blister|cel30|2pack");
  assert.equal(key("Pokemon Celebrations Elite Trainer Box"), "cel25|etb");
});

test("product names keep 'Unlimited' and 'Metal'; bracketed store notes go", () => {
  assert.equal(cleanName("Neo Discovery 2-Pack Blister [Unlimited Edition]"), "Neo Discovery 2-Pack Blister [Unlimited Edition]");
  assert.equal(cleanName("Charizard Tin (Metal Coin)"), "Charizard Tin (Metal Coin)");
  assert.equal(cleanName("Sylveon ex Box (Limit 2)"), "Sylveon ex Box");
  assert.equal(cleanName("Espeon & Umbreon Premium Deck Set (One Per Customer)"), "Espeon & Umbreon Premium Deck Set");
});

// ── 2026-09-28: the second import's noise. Titles are real (dexsealed_full).

test("figures, model kits and blind boxes are accessories; the TCG's Figure Collections, Pencil Tins and Eraser Blisters are not", () => {
  for (const t of [
    "Pokemon Pokepla Collection 46 Select Series Rayquaza",
    "Re-Ment x Pokémon: Little Night Collection 2 Blind Box",
    "Pokémon Center Bikkura Tamago Bath Bomb Eevee Friends Figure Collection",
    "Pokemon Moncolle MS-51 Mega Charizard X",
    "FIGURA PVC POKEMON MEW MONSTER COLLECTION MS-17 TAKARA TOMY",
    "PLASTIC MODEL COLLECTION QUICK!! NO.06 PIPLUP",
    "Pokemon Plamo Collection 61 Select Series Mega Rayquaza",
    "Pokemon Select 3\" Series 3 Metallic Figure: Eevee",
    "Pokemon Box Sign – Starters (3.75″ x 12″ x 1.5″)",
    "Pokemon Eraser Set",
    "Pokémon Center Pocket BONSAI Collection Figure (with chewing gum)",
    "Pokémon Center Petit Tin Collection yonayona Ghost (with sweets)",
    "TOMY: Pokemon Monster Collection - Jigglypuff 4-Inch Vinyl Figure #4",
    "Pokemon TCG - Dream Painting Collection Vol. 2 Aqua Figure & Booster Pack",
    "Charizard ex Super Premium Collection - Charizard Figurine",
    "Mega Bloks Pokemon Charizard Building Toy",
  ]) {
    assert.equal(key(t), "REJECT:accessory", t);
  }
  assert.equal(key("Arceus Figure (from Arceus V Figure Collection)"), "REJECT:not-sealed");
  assert.equal(key("Pokemon TCG Arceus V Figure Collection"), key("Arceus V Figure Collection Box"));
  assert.equal(classify("Crown Zenith Shiny Zacian Premium Figure Collection"), "collection");
  assert.equal(classify("Crown Zenith Shiny Zacian/Zamazenta Figure Box"), "collection");
  // The figure named twice, or first: still the TCG product.
  assert.equal(key("Pokemon TCG Mega Lucario Ex Premium Figure Collection with Promo Cards and Figure"), key("Mega Lucario ex Premium Figure Collection"));
  assert.equal(key("Pikachu VMAX Premium Figure Celebrations Collection"), key("Celebrations Pikachu VMAX Premium Figure Collection"));
  // Two boosters and a pencil tin or an eraser: a sealed product that comes out every year.
  assert.equal(key("Pokemon Back to School Pencil Tin 2023"), key("Pokemon TCG: Back to School Pencil Tin (2023)"));
  assert.notEqual(key("Pokemon Back to School Pencil Tin 2023"), key("Pokemon TCG: 2024 Back to School Pencil Tin"));
  assert.equal(key("Back to School Eevee Eraser 2 Pack Blister"), key("Pokemon Back to School Eraser Blister 2-Pack - Eevee"));
  assert.equal(key("Pokemon TCG Pencil Tin"), "tin|-|pencil");
});

test("One Piece singles read by their card codes, whatever the collection", () => {
  for (const t of [
    "Gum-Gum Jet Pistol ST01-015 (Super Pre-Release Starter Deck 1: Straw Hat Crew)",
    "Monkey.D.Luffy (Parallel) - (ST30-012) - Starter Deck EX: Luffy & Ace - (Super Rare)",
    "Kyros (Alternate Art) - (EB01-040) - Extra Booster: Memorial Collection - (Leader)",
    "Sanji & Pudding EB02-035 (Extra Booster: Anime 25th Collection) - Foil",
    "DON!! Card - OP-09 Premium Booster",
    "2023-24 Upper Deck NHL E-X 2000 Hockey Hobby Box",
  ]) {
    assert.equal(key(t), "REJECT:not-pokemon", t);
  }
  assert.equal(key("UP D-BOX ALCOVE FLIP POKEMON MEGA CHARIZARD X"), "REJECT:accessory");
  assert.equal(key("Pokémon Deck Championnat du Monde 2023 - Mew's Revenge FR"), "REJECT:foreign");
});

test("opened, damaged or partly-sealed product and TCGplayer's single cards are not sealed", () => {
  for (const t of [
    "Charizard 004  - Holofoil Celebrations Classic Collection - Classic Collection",
    "Chespin (XY88) (Collector Chest) [XY: Black Star Promos]",
    "Swirlix RC19  - Holofoil Generations Radiant Collection - Uncommon",
    "151 Booster Box Geen Seal (No Shrink)",
    "Pokemon Boltund V Box (Box Wear)",
    "Iono Premium Tournament Collection (*may* have packaging imperfections)",
    "Team Rocket's Moltres ex Ultra-Premium Collection (MINOR DAMAGE)",
    "Sword & Shield Ultra Premium Collection - Celebrations (Loose Wrap)",
    "Surging Sparks Elite Trainer Box (Unshrinked)",
    "Pokemon TCG Live Code Card - Surging Sparks ETB",
    "20 x Basic Fire Energy",
    "Pokemon Gold Karte Pikachu V SWSH145 Ultra Premium Collection 25 Celebrations",
    "Pokémon Karmesin & Purpur Stürmische Funken Checklane Blister",
  ]) {
    assert.match(key(t), /^REJECT:(?:not-sealed|foreign)$/, t);
  }
  // A two-digit set code is not a promo number; "151" is a set. A blister's
  // promo named by its number is the blister.
  assert.equal(key("Pokemon SWSH12 Silver Tempest Booster Box"), "swsh12|booster-box");
  assert.equal(key("Pokemon SV 151 Booster Bundle"), "sv3pt5|booster-bundle");
  assert.equal(key("Lost Origin 3 Pack Blister with Regigigas SWSH247"), key("Lost Origin 3 Pack Blister [Regigigas]"));
  assert.equal(key("Crown Zenith Pin Collection with Cinderace SWSH278"), key("Crown Zenith Pin Collection - Cinderace"));
  assert.equal(key("Pikachu V SWSH145 Ultra Premium Collection Promo"), "REJECT:not-sealed");
});

test("a blister 'with either X/Y Promo' or 'X or Y Promo' is the assorted one: the set's blister, not a product of either", () => {
  assert.equal(key("Scarlet & Violet 3x Booster Pack Blister with either Arcanine/Dondozo Promo"), "blister|sv1|");
  assert.equal(key("Pokemon TCG: Silver Tempest 3 Pack Blister Manapy Or Togetic Promo"), key("Silver Tempest 3 Pack Blister"));
  assert.equal(key("Scarlet & Violet Single Booster Blister with either Espathra or Spidops Promo"), "blister|sv1|checklane");
  assert.equal(key("2-Booster Pack Pin Blister with either Arceus Pin or Darkrai Pin"), "REJECT:vague");
  assert.equal(key("Pokemon Mega Evolution Ultra Premium Collection"), "REJECT:vague");
});

test("Pokémon Center Japan's regional boxes and the Worlds Yokohama deck are Japanese product", () => {
  for (const t of [
    "Pokemon - Pokemon Center Fukuoka - Special Box",
    "Pokémon TCG: Pokémon Center Hiroshima 2025 Special Collection Box",
    "Fukuoka Pikachu Pokémon Center Exclusive Box",
    "Pokémon Center Kanazawa Collection Box",
    "Pokémon TCG: Scarlet & Violet – Pokémon Center Tohoku Special Box (260/SV-P)",
    "Pokemon World Championships 2023 Yokohama Deck -Pikachu-",
    "Pokémon Center Tokyo DX Special Box",
  ]) {
    assert.equal(key(t), "REJECT:foreign", t);
  }
  assert.equal(key("Pokemon TCG: Pokemon Center Elite Trainer Box - Prismatic Evolutions"), "sv8pt5|pc-etb");
  assert.equal(key("Delta Reign Pokemon Center Elite Trainer Box (Exclusive)"), "me6|pc-etb");
});

test("pairs, sets of tins, counted lots, pack bundles and two-product bundles are multiples", () => {
  for (const t of [
    "POKÉMON TCG Celebrations - Lance Charizard & Dark Sylveon Tins (Pair)",
    "XY Primal Clash - Checklane Blister Pair - Rhyperior & Zoroark",
    "Pokemon TCG: Paldean Fates Tin - 3 Set - Great Tusks/Iron Treads/Charizard",
    "Pokemon Eevee Evolutions Tin (3 set)",
    "Pokemon TCG Mega Evolution Ascended Heroes Tech Sticker Collection (One of Each)",
    "Pokemon Scarlet & Violet Prismatic Evolutions Display Of 8x Tins",
    "Pokémon Prismatic Evolutions Mini Tins 5 x tins",
    "Pokemon TCG Shrouded Fable x 36 Booster Packs",
    "Perfect Order Pokemon Booster Pack x 50 (LIVE)",
    "Pokemon Chaos Rising Booster Pack X 5 (LIVE)",
    "Pokemon Shining Fates 24 Pack Bundle",
    "Scarlet & Violet: Shrouded Fable - 36 Booster Pack Bundle",
    "Pokemon Chaos Rising Booster Pack Bundle (9 Packs) .",
    "Pokemon Surging Sparks 2-Pack Bundle",
    "Pokemon TCG: Scarlet & Violet - 3-Pack Bundle - Journey Together (Yanma)",
    "Pokemon SM10 Unbroken Bonds Sleeved Booster Complete Artwork of 4 packs",
    "30th Celebration - Ultra Premium Collection Day & Night Bundle - Wave 2",
    "Pokémon TCG - Mega Evolution - 30th Celebration - Ultra Premium Collection Day and Night Bundle - 2026-11-06",
    "POKEMON TCG MEGA EVOLUTION ASCENDED HEROES - TECH STICKER DISPLAY (12, SEALED)",
    "Scarlet & Violet: Prismatic Evolutions Tech Sticker Display",
    "Pokémon Chaos Rising 3 Premium Checklane Blister Set",
    "Pokémon TCG: Pitch Black Booster Box + Prismatic Evolutions Bundle",
    "Pokémon TCG: First Partner Illustration Collection Series 1 + 2 Bundle",
    "Pokemon - Evolving Skies Elite Trainer Box + Eeveelution Tin Bundle",
    "Scarlet & Violet: Obsidian Flames - Elite Trainer Box & Booster Box Bundle",
    "Victini + Gardevoir - V Battle Decks Bundle EN",
    "Pokemon League Battle Decks Reshiram & Charizard GX + Pikachu & Zekrom-GX Bundle",
  ]) {
    assert.equal(key(t), "REJECT:multiple", t);
  }
  // A display of booster bundles isn't the bundle (nor a multiple: it's not a product we compare at all).
  assert.equal(key("Pokémon - TCG - Prismatic Evolutions Booster Bundle Sealed Display"), "REJECT:unclassified");
  // A product's own contents are not a lot: a box's 36 packs, a case's 6 boxes, a blister's 3 packs, a tin's 4.
  assert.equal(key("Pokemon TCG - Scarlet & Violet - Surging Sparks - Booster Box (36x Packs)"), "sv8|booster-box");
  assert.equal(key("Pokémon - ME04 Chaos Rising - Booster Display (36) - EN"), "me4|booster-box");
  assert.equal(key("Pokemon Lost Origin Booster Box Case [6x Boxes] SWSH11"), "swsh11|booster-box-case");
  assert.equal(key("POKÉMON TCG Sword and Shield - Fusion Strike Booster Box X6 (Case)"), "swsh8|booster-box-case");
  assert.equal(key("Pokemon Obsidian Flames 25x Booster Bundle Sealed Case"), "sv3|booster-bundle-case");
  assert.equal(key("Stellar Crown 3x Booster Pack Blister with either Latias/Tinkaton Promo"), key("Stellar Crown 3 Pack Blister"));
  assert.equal(key("Pokemon TCG: Paldean Fates Tin - Great Tusk x4 Packs"), key("Paldean Fates Tin (Great Tusk)"));
  assert.equal(key("Mega Evolution - Chaos rising - 3 packs blister bundle"), key("Chaos Rising 3 Pack Blister"));
  assert.equal(key("Pokemon 151 Booster Bundle"), "sv3pt5|booster-bundle");
  assert.equal(key("Espeon & Umbreon Battle Deck Bundle").startsWith("deck|"), true, "an '&' inside one product's name is not two products");
});

test("sets sold without a booster box refuse a 'booster box' or '36 pack bundle' as a store-made lot", () => {
  for (const t of [
    "Pokémon TCG: Mega Evolution Ascended Heroes - Booster Box (36 Packs)",
    "Shining Fates \"Booster Box\" (36x Shining Fates Booster Packs)",
    "Scarlet & Violet: Paldean Fates - 36 Packs Loose Booster Box",
    "Pokemon TCG: 25th Anniversary Booster Box",
    "Pokemon - Shining Legends - Booster Box",
    "Hidden Fates Booster Box",
    "Pokemon 151 Booster Box by BaruZcard ENG",
    "30th Celebration Booster Box Case",
    // Black Bolt and White Flare: the box these shops sell is Japan's or China's, or a bundle of loose English packs. The first was the
    // cheapest "booster box" we named in the US ($133.75).
    "Black Bolt Booster Box",
    "Black Bolt Booster Box - Pokemon TCG",
    "Pokémon TCG: Scarlet & Violet: Black Bolt - Booster Box (J)",
    "Black Bolt CSV10.5C Jumbo Booster Box",
    "Display Box Pokémon White Flare",
    "Pokemon Bundle Booster Box Black Bolt White Flare ENG",
  ]) {
    assert.match(key(t), /^REJECT:(?:multiple|foreign)$/, t);
  }
  // A title that says it is Japanese keeps its page in the Japanese section.
  const japanese = identifyAny("Pokemon Black Bolt SV11B Booster Box Japanese", { strict: false });
  assert.equal(isIdentity(japanese) && japanese.groupKey, "ja-sv11b|jp-booster-box");
  assert.equal(key("Pokemon TCG: Black Bolt Booster Bundle"), "zsv10pt5|booster-bundle");
  assert.equal(key("Black Bolt Elite Trainer Box"), "zsv10pt5|etb");
  assert.equal(key("Prismatic Evolutions Booster Bundle"), "sv8pt5|booster-bundle");
  assert.equal(key("Pokemon Shining Fates Elite Trainer Box"), "swsh45|etb");
  assert.equal(key("Pokemon Shinning Fates Elite Trainer Box"), "swsh45|etb");
  assert.equal(key("Pokemon Guardian Rising Booster Box"), "sm2|booster-box");
  // Beaches TCG, 2026-10-19 (its photo is the English pack); Japan's Stellar Miracle stays foreign.
  assert.equal(key("Stella Crown Booster pack"), "sv7|booster-pack");
  assert.equal(key("Stella miracle Japanese pack"), "REJECT:foreign");
  assert.equal(key("Pokemon TCG - Mega Evolution - Base Set - Booster Box (36x Packs)"), "me1|booster-box");
  assert.equal(key("Pokemon Scarlet & Violet Standard Booster Box"), "sv1|booster-box");
});

test("SKU brackets, store notes, retailer names and years don't split a product", () => {
  assert.equal(key("Chaos Rising 3 Pack Blister [Charmeleon] [CRI - 3]"), key("Chaos Rising 3 Pack Blister [Charmeleon]"));
  assert.equal(key("Chaos Rising 3PK Blister - Charmeleon"), key("Chaos Rising 3 Pack Blister [Charmeleon]"));
  assert.equal(key("Chaos Rising 3 Pack / Triple Blister"), key("Chaos Rising - 3 Pack Blister"));
  assert.equal(key("Mega Evolution Chaos Rising 3-Booster Blister | Hobby Collectors Australia"), key("Chaos Rising - 3 Pack Blister"));
  assert.equal(key("Chaos Rising - 3-Pack Blister MAX 1 PER CUSTOMER"), key("Chaos Rising - 3 Pack Blister"));
  assert.equal(
    key("Chaos Rising 3-Pack Blister Charmeleon ME04 – Chaos Rising Expansion, 3 Booster Packs with Charmeleon Promo Card, Collectible Trading Card Game Set"),
    key("Chaos Rising 3 Pack Blister [Charmeleon]"),
  );
  assert.equal(key("Chaos Rising Premium Checklane Blister [Flygon Line] [CRI]"), key("Chaos Rising - Premium Checklane - Flygon"));
  assert.equal(key("Chaos Rising Single Pack Blister [Toxel] [CRI]"), key("Chaos Rising Single Pack Blister [Toxel]"));
  assert.equal(key("Lumiose City Mini Tin [Meganium & Meowstic] [MCAP]"), key("Lumiose City Mini Tin - Meganium & Meowstic"));
  assert.equal(key("151 Mini Tin [Hitmonlee & Kadabra] [MEW]"), key("Scarlet & Violet 151 Mini Tin - Hitmonlee & Kadabra"));
  assert.equal(key("[Mega ME4.0] Chaos Rising 3-Pack Blister Pokemon TCG (3 Packs)"), key("Chaos Rising - 3 Pack Blister"));
  assert.equal(key("Chaos Rising: 3-Pack Blister (Random Variant)"), key("Chaos Rising - 3 Pack Blister"));
  assert.equal(key("ME Lumiose City - Mini Tin (Single Unit) - 20% VAT"), key("Lumiose City Mini Tin"));
  assert.equal(key("Perfect Order - Mega ZYGARDE ex Box (MAX 1 PER CUSTOMER)"), key("Perfect Order Mega Zygarde ex Box"));
  assert.equal(key("First Partner Illustration Collection - Series 3 MAX 1 PER CUSTOMER WAVE 2 DATE TBD"), key("First Partner Illustration Collection (Series 3) (In Store Pickup Only)"));
  assert.equal(key("First Partner Illustration Collection (Series 3) First Partner Collection 2026"), key("Box Set - First Partner Illustration Collection - Series 3"));
  assert.equal(key("Kingdra ex Special Collection | Pokemon TCG"), key("Kingdra ex Special Collection"));
  assert.equal(key("Prismatic Evolutions Binder Collection Pokemon Scarlet and Violet (MSRP DEAL)(1 Per Customer)"), key("Prismatic Evolutions Binder Collection"));
  assert.equal(key("Ascended Heroes Focused Fighters Premium Collection (Sam's Club) [ASC]"), key("Ascended Heroes Focused Fighters Premium Collection"));
  assert.equal(key("Pokémon TCG: Poké Ball Tin 3-Pack Bundle 2024 (Amazon Exclusive) - Factory Sealed"), "REJECT:multiple");
  assert.equal(key("2026 MEGA MOONLIT TIN CLEFABLE EX (MAX 1 PER CUSTOMER)"), key("Mega Moonlit Tin [Mega Clefable ex] [MCAP]"));
  assert.equal(key("Prismatic Evolutions Mini Tin - Random Artwork | Pokemon TCG"), key("Prismatic Evolutions Mini Tin (1 willekeurig)"));
  // Years stay where they are the product: yearly lines.
  assert.notEqual(key("Trainer's Toolkit 2021"), key("Trainer's Toolkit 2022"));
  assert.notEqual(key("Holiday Calendar 2024"), key("Holiday Calendar 2025"));
  assert.notEqual(key("Collector Chest Tin - Fall 2024"), key("Collector Chest Tin - Fall 2025"));
  assert.notEqual(key("Pokemon TCG: Pokeball Tin 2025"), key("2022 Pokeball Tin"));
  assert.equal(key("Pokémon TCG: Poke Ball Tin (2025)"), key("Pokemon TCG: Pokeball Tin 2025 (Random Select)"));
  assert.notEqual(key("Pokemon TCG - Enhanced 2 Pack Blisters 2023"), key("Pokemon TCG: 2026 Enhanced 2-Pack Blister"));
  assert.equal(key("Pokemon Sword and Shield: Heavy Hitters Premium Collection (2023)"), key("Heavy Hitters Premium Collection"));
  // Capitalised words in brackets that name the product are not SKU codes.
  assert.notEqual(key("Premium Tournament Collection (IONO)"), key("Premium Tournament Collection"));
  assert.equal(key("Premium Tournament Collection (IONO)"), key("Iono Premium Tournament Collection"));
  assert.equal(key("Surging Sparks Booster Blister (SINGLE) [Wooper]"), key("Surging Sparks Single Pack Blister [Wooper]"));
  assert.equal(key("*Limit Two per Client* 30th Celebration - Poster Collection"), key("30th Celebration Poster Collection"));
  assert.equal(key("Team Rocket Tin Team Rockets Nidoking ex"), key("Team Rocket's Nidoking ex Tin"));
  assert.equal(key("Pokemon Collection Chest 2023"), key("Pokemon TCG Collector Chest 2023"));
  assert.notEqual(key("2025 Pokemon English TCG World Championships Deck"), key("2024 World Championships Deck"));
});

test("a series name on a collection, tin, blister or deck is not its set unless it names nothing else", () => {
  assert.equal(key("Sword & Shield Checklane Blister - Grookey"), key("Checklane Blister (Grookey)"));
  assert.equal(key("Scarlet & Violet Ultra Premium Collection - Terapagos"), key("Terapagos ex Ultra Premium Collection"));
  assert.equal(key("Sword & Shield Trainer's Toolkit 2022"), key("Trainer's Toolkit (2022)"));
  assert.equal(key("Sword & Shield Base 3 Pack Blister Morpeko"), "blister|-|morpeko");
  assert.equal(key("Pokemon - Scarlet & Violet - Base Set - 3 Pack Blister - Arcanine"), key("Scarlet & Violet 3-Pack Blister with Arcanine SVP011"));
  assert.equal(key("Pokemon Mega Evolution 3 Pack Blister"), "blister|me1|");
  assert.equal(key("Pokémon TCG: Mega Evolution Three Booster Blister"), "blister|me1|");
  assert.equal(key("Pokemon TCG - Scarlet & Violet Checklane Blister"), "blister|sv1|checklane");
  assert.equal(key("Pokemon TCG: Mega Evolution Mini Tin"), "tin|me1|mini");
  assert.equal(key("Pokemon - XY (Base Set) - 3 Pack Xerneas - Pin Blister"), "blister|-|pin-xerneas");
  assert.equal(key("Pokemon TCG - Mega Evolutions - Base Set Mini Tin"), "tin|me1|mini");
  assert.equal(detectSet("XY Elite Trainer Box")?.code, "xy1");
  assert.equal(detectSet("XY Evolutions Elite Trainer Box")?.code, "xy12");
  assert.equal(detectSet("Pokemon - XY - Gallade - 3 Pack Blister"), null);
});

test("the Ultra-Premium Collections file by the Pokémon on the box, not the store's words", () => {
  const charizardX = "upc|mega-charizard-x";
  for (const t of [
    "2025 Pokemon Mega Charizard X ex Ultra Premium Collection",
    "Charizard X EX Ultra-Premium Collection (UPC)",
    "Charizard X ex - Ultra Premium Collection (MAX 1 PER CUSTOMER)",
    "Mega Charizard X - Ultra Premium Collection - 0% VAT GVMS",
    "Mega Charizard X ex Ultra-Premium Collection Phantsmal Flames",
    "Mega Charizard X ex Ultra Premium Collection – 18 Booster Packs – Collectible Card Game Set",
    "Mega-Glurak X EX Ultra Premium Collection (Englisch) | 18 Booster & Zubehör | Neu & OVP",
    "Phantasmal Flames Ultra Premium Collection",
    "Mega Charizard Ultra Premium UPC Collection",
    "Pokemon TCG: Mega Charizard X ex Ultra-Premium Collection (LIVE)",
  ]) {
    assert.equal(key(t), charizardX, t);
  }
  for (const [t, k] of [
    ["Charizard Ultra Premium Collection", "upc|charizard"],
    ["Lost Origin Charizard Ultra Premium Collection", "upc|charizard"],
    ["Sword & Shield Ultra-Premium Collection: Charizard", "upc|charizard"],
    ["Charizard Ultra Premium Collection (Cassius Marsh Stream Only)", "upc|charizard"],
    ["151 Ultra-Premium Collection [MEW - 000]", "upc|mew"],
    ["(Local Pick-Up Only) Pokemon Scarlet & Violet: 151 Ultra Premium Collection", "upc|mew"],
    ["Scarlet & Violet 151 Ultra Premium Collection Mew (UPC)", "upc|mew"],
    ["Sword & Shield Ultra-Premium Collection - Zacian & Zamazenta", "upc|zacian-zamazenta"],
    ["Arceus VSTAR Ultra Premium Collection Box Trading Card Game Collector Set", "upc|arceus"],
    ["Terapagos ex Ultra-Premium Collection⁣ - Scarlet & Violet Products English / No", "upc|terapagos"],
    ["Greninja ex Ultra-Premium Collection [MCAP - 0]", "upc|greninja"],
    ["Team Rocket’s Moltress Ultra Premium Collection Box", "upc|moltres"],
    ["S&V Team Rocket’s Moltres EX - Ultra Premium Collection", "upc|moltres"],
    ["25th: Celebrations Eng - Ultra Premium Collection", "upc|celebrations"],
    ["Celebrations Ultra-Premium Collection [CLB - 0]", "upc|celebrations"],
    ["Sun & Moon Hidden Fates Ultra-Premium Collection (Rayquaza)", "upc|hidden-fates"],
    ["30th Anniversary - Ultra Premium Collection (Espeon)", "upc|30th-day"],
    ["30th Celebration Pikachu ex Night Ultra-Premium Collection | Pokemon TCG", "upc|30th-night"],
    ["30th Celebration Ultra-Premium Collection [Day] [30C]", "upc|30th-day"],
    ["Pokémon TCG - Mega Evolution - 30th Celebration - Ultra Premium Collection Night Version - 2026-11-06", "upc|30th-night"],
    ["30th Celebration Umbreon ex Ultra-Premium Collections", "upc|30th-night"],
  ] as const) {
    assert.equal(key(t), k, t);
  }
  // Which 30th UPC? The listing doesn't say, or says both.
  assert.equal(key("30th Celebration - Ultra-Premium Collection (Presale)"), "REJECT:vague");
  assert.equal(key("30th Celebration Ultra Premium Collection Day / Night (Random Select)"), "REJECT:vague");
  assert.equal(key("Ultra Premium Collection Box 2022 - EN"), "REJECT:vague");
  const id = identify("Charizard X EX Ultra-Premium Collection (UPC)");
  assert.ok(isIdentity(id));
  assert.equal(id.name, "Mega Charizard X ex Ultra-Premium Collection");
  assert.equal(canonicalName("upc|30th-day"), "30th Celebration Ultra-Premium Collection (Day)");
  assert.equal(canonicalName("tin|-|mini"), null);
});

test("First Partner Packs are collections; showcase and international tins keep their type", () => {
  assert.equal(classify("Pokemon TCG: First Partner Pack (Kanto)"), "collection");
  assert.equal(key("First Partner Pack (Kanto)"), key("Pokemon TCG First Partner Pack - Kanto"));
  assert.notEqual(key("First Partner Pack (Kanto)"), key("First Partner Pack (Johto)"));
  assert.equal(classify("Celebrations International Tin [Dark Sylveon V]"), "tin");
  assert.equal(classify("Pokemon TCG: Charizard ex Showcase"), "collection");
});

test("a title naming both a booster box and an ETB is whichever comes first; SEO tails don't classify", () => {
  assert.equal(classify("Scarlet & Violet Booster Box 151 Pokemon Center Elite Trainer Box (Exclusive)"), "booster-box");
  assert.equal(classify("Surging Sparks Elite Trainer Box - not a Booster Box"), "etb");
  assert.equal(key("Pokemon TCG: Sun & Moon - Checklane Blister Pack + Rockruff Card & Collectible Coin").startsWith("blister|"), true);
  assert.equal(key("Booster Bundle | Paldean Fates | POKÉMON | Inglés"), "sv4pt5|booster-bundle");
  // A language named in a trailing "| …" segment is the edition, not filler.
  assert.equal(key("Booster Box Black Bolt | POKÉMON | Coreano"), "REJECT:foreign");
  assert.equal(key("Blister Caos Creciente | POKÉMON | Español"), "REJECT:foreign");
  assert.equal(key("Pokémon Liga Deck Mew VMAX Level 3 | 60 Karten Deutsch"), "REJECT:foreign");
  assert.equal(key("Mini Tin Junio | POKÉMON | Inglés"), "tin|-|junio-mini");
  assert.equal(key("Pokemon TCG | Kingdra ex Special Collection"), key("Kingdra ex Special Collection"));
});

test("names keep 'Pokémon' where it is the name, lose store notes, and are title-cased from ALL CAPS", () => {
  const cases: [string, string][] = [
    ["Pokemon TCG Pokemon GO Special Collection Team Instinct - Pokemon", "Pokemon GO Special Collection Team Instinct"],
    ["Pokemon: Pokemon Go Pin Collection [Bulbasaur]", "Pokemon Go Pin Collection [Bulbasaur]"],
    ["Pokémon TCG - Sun & Moon - Pokemon Collector Chest (Mew, Mewtwo and Pikachu)", "Pokemon Collector Chest (Mew, Mewtwo and Pikachu)"],
    ["Pokemon TCG: Pokemon Day 2026 Collection Box", "Pokemon Day 2026 Collection Box"],
    ["POKEMON WORLD CHAMPIONSHIPS DECK 2024 - The Don", "Pokemon World Championships Deck 2024 - The Don"],
    ["Pokemon Trainer's Toolkit 2022", "Pokemon Trainer's Toolkit 2022"],
    ["Pokémon TCG: Prismatic Evolutions Pokémon Center Elite Trainer Box", "Prismatic Evolutions Pokémon Center Elite Trainer Box"],
    ["Chaos Rising 3 Pack Blister [Charmeleon] [CRI - 3]", "Chaos Rising 3 Pack Blister [Charmeleon]"],
    ["First Partner Illustration Collection - Series 3 MAX 1 PER CUSTOMER WAVE 2 DATE TBD", "First Partner Illustration Collection - Series 3"],
    ["Perfect Order - 3pk Blister (MAX 2 PER CUSTOMER)", "Perfect Order - 3pk Blister"],
    ["(Local Pickup Only) Pokemon Scarlet & Violet: 151 Blooming Waters Premium Collection", "151 Blooming Waters Premium Collection"],
    ["Ascended Heroes - First Partners Deluxe Pin Collection (LIVESTREAM ONLY)", "Ascended Heroes - First Partners Deluxe Pin Collection"],
    ["WEBSTORE 1 PER CUSTOMER Pokémon TCG: Scarlet & Violet 10.5 - Black Bolt - Binder Collection Zekrom", "Black Bolt - Binder Collection Zekrom"],
    ["Pokémon TCG - Mega Evolution - 30th Celebration - Ditto Premium Collection - 2026-11-06", "30th Celebration - Ditto Premium Collection"],
    ["Pokémon TCG - Scarlet & Violet - Unova Poster Collection - TBD", "Unova Poster Collection"],
    ["Phantasmal Flames Enhanced 2-Pack Blisters | Pokemon TCG", "Phantasmal Flames Enhanced 2-Pack Blisters"],
    ["Terapagos ex Ultra-Premium Collection⁣ - Scarlet & Violet Products English / No", "Terapagos ex Ultra-Premium Collection"],
    ["Chaos Rising - Single Pack Blister (anglais)", "Chaos Rising - Single Pack Blister"],
    ["POSTER COLLECTION BLACK & WHITE UNOVA (INGLÉS)", "Poster Collection Black & White Unova"],
    ["30th Anniversary Ultra Premium Collection [ENGLISH VER]", "30th Anniversary Ultra Premium Collection"],
    ["HS Base Set Ember Spark Theme Deck (Factory Sealed)", "HS Base Set Ember Spark Theme Deck"],
    ["Card Game Sword & Shield Fusion Strike Triple Blister Pack Official Factory Sealed", "Card Game Sword & Shield Fusion Strike Triple Blister Pack"],
    ["30th Celebration - Ultra-Premium Collection (Presale)", "30th Celebration - Ultra-Premium Collection"],
    ["Charizard X EX Ultra-Premium Collection (UPC)", "Charizard X EX Ultra-Premium Collection"],
    ["Paradox Rift 3 Pack Blister - Paradox Rift", "Paradox Rift 3 Pack Blister"],
    ["Pokemon Go Premium Collection - Radiant Eevee — Pokémon GO", "Pokemon Go Premium Collection - Radiant Eevee"],
    ["Charizard EX Premium Collection Box - Pokemon", "Charizard EX Premium Collection Box"],
    ["PALDEA PALS MINI TIN", "Paldea Pals Mini Tin"],
    ["DRAGON MAJESTY LEGENDS OF UNOVA GX COLLECTION BOX (RESHIRAM & ZEKROM)", "Dragon Majesty Legends of Unova GX Collection Box (Reshiram & Zekrom)"],
    ["2026 MEGA MOONLIT TIN CLEFABLE EX (MAX 1 PER CUSTOMER)", "2026 Mega Moonlit Tin Clefable ex"],
    ["SHINING FATES - PREMIUM COLLECTION - DRAGAPULT V/CROBAT V", "Shining Fates - Premium Collection - Dragapult V/Crobat V"],
    ["Pokemon Surging Sparks ETB Brand New", "Surging Sparks ETB"],
    ["ME Lumiose City - Mini Tin (Single Unit) - 20% VAT", "Lumiose City - Mini Tin (Single Unit)"],
    ["Eeveelution Premium Collection Set (Flareon, Jolteon, Vaporeon) READ ITEM DESCRIPTION", "Eeveelution Premium Collection Set (Flareon, Jolteon, Vaporeon)"],
  ];
  for (const [input, want] of cases) {
    const got = cleanName(input);
    assert.equal(got, want, input);
    assert.equal(cleanName(got), got, `idempotent: ${got}`);
  }
  assert.equal(titleCase("XY MEGA MEWTWO EX BOX"), "XY Mega Mewtwo EX Box");
  assert.equal(titleCase("MEGA LATIAS EX BOX"), "Mega Latias ex Box");
});

test("a box with a tear, rip, dent, crease or cut seal is not the sealed product's price", () => {
  for (const t of [
    "Pokemon - Forbidden Light Elite Trainer Box (small tear)",
    "151 Elite Trainer Box (Small Rip In Plastic)",
    "Pokemon Crown Zenith Elite Trainer Box (Torn Seal)",
    "Celebrations Ultra-Premium Collection - Celebrations (Seal has cut)",
    "Pokémon TCG - Scarlet and Violet Surging Sparks Elite Trainer Box [Corner Dent, SEAL INTACT]",
    "Pokemon Pikachu V Box Brilliant Stars - (Slight Crease)",
    "Pokémon XY Steam Siege Booster Box (Slight Damage) | XY11",
    "League Battle Deck [Ice Rider Calyrex VMAX] (Minor Box Damage)",
    "Pokemon XY Evolutions Checklane Blister - Greninja (Rips & Damage To Cardboard Packaging)",
  ]) {
    assert.equal(key(t), "REJECT:not-sealed", t);
  }
  // Ordinary names with none of those words are untouched.
  assert.equal(key("Surging Sparks Elite Trainer Box"), "sv8|etb");
  assert.equal(key("Pokémon TCG: Scream Tail Premium Collection").startsWith("REJECT"), false);
});

test("a '+' with a whole product on each side is two products; a product and its contents is one", () => {
  assert.equal(key("Pokemon Chilling Reign Booster Box + Crobat Premium Collection Box"), "REJECT:multiple");
  assert.equal(key("Pokemon TCG: Obsidian Flames - Booster Box + Elite Trainer Box"), "REJECT:multiple");
  assert.equal(key("Pokemon - Poke Ball Tin + 2 Kanto Power Mini Tins - Ultra Ball"), "REJECT:multiple");
  assert.equal(key("Pokémon TCG Triple Whammy Tin – Darkrai Promo + Booster Packs").startsWith("tin|"), true);
  assert.equal(key("Prismatic Evolutions Surprise Box (Official Eeveelution Promo + 4 Booster Packs)").startsWith("collection|sv8pt5"), true);
  assert.equal(key("Surging Sparks Elite Trainer Box + Promo"), "sv8|etb");
});

test("a store's 'Poke:' / 'English TCG:' category prefix is not part of the product (2026-11-03: one-store twins)", () => {
  assert.equal(key("Poke: Celebrations Collector Chest"), key("Pokemon Celebrations Collector Chest"));
  assert.equal(key("English TCG: Lumiose City Mini Tin"), key("Pokemon TCG: Lumiose City Mini Tin"));
  assert.equal(key("English TCG: V Battle Deck - Mewtwo vs Melmetal"), key("Pokemon V Battle Deck - Mewtwo vs Melmetal"));
  const id = identify("Poke: Celebrations Collector Chest");
  assert.ok(isIdentity(id));
  assert.doesNotMatch(id.name, /^Poke:/);
  // "Pokémon" itself is never cut to "mon".
  assert.ok(isIdentity(identify("Pokemon Celebrations Collector Chest")));
});

test("toy brands sold beside the cards are not sealed product: Sanei plush, TOMY and Funism figures (2026-11-03: 102 pages)", () => {
  assert.equal(key("Sanei: Pokemon All Star Collection - Blastoise PP96"), "REJECT:accessory");
  assert.equal(key("TOMY: Pokemon Battle Figure Pack - Pikachu & Eevee"), "REJECT:accessory");
  assert.equal(key("Funism: Pokemon Home Collection - Bulbasaur"), "REJECT:accessory");
});

// Visitor feedback 2026-11-07: a store's sleeved or master case is not the case (store titles read 2026-11-07).
test("cases: a store's other quantity is not the case", () => {
  assert.equal(classify("Pokemon Paldea Evolved Sleeved Booster Box Case - 144 packs"), null);
  assert.equal(classify("Pokemon Scarlet & Violet Surging Sparks 20x Booster Bundle Sealed Case"), null);
  assert.equal(classify("Pokémon - Prismatic Evolutions Booster Bundle Master Case (60 bundles)"), null);
  assert.equal(classify("Pokemon TCG ME2.5 Ascended Heroes Elite Trainer Boxes Case (EN)"), "etb-case");
  assert.equal(classify("ME2.5 Ascended Heroes - Booster Bundle Case (Sealed Case of 25)"), "booster-bundle-case");
});

// Hobbiesville titles its Mega Evolution blisters "Mega Set 7 Flowing Fists" (store titles read 2026-11-18): the set number is
// not a word of the product, so the blister lands on the same page as every other store's.
test('"Mega Set <n>" is the set number, not a word of the product', () => {
  const plain = identify("Flowing Fists 3 Pack Blister");
  const mega = identify("Pokemon TCG Mega Set 7 Flowing Fists 3 Pack Blister (Pre Order)");
  assert.ok(isIdentity(plain) && isIdentity(mega));
  assert.equal(mega.groupKey, plain.groupKey);
  const dr = identify("Pokemon TCG Mega Set 6 Delta Reign 3 Pack Blister");
  const drPlain = identify("Pokémon TCG: Mega Evolution—Delta Reign 3 Pack Blister");
  assert.ok(isIdentity(dr) && isIdentity(drPlain));
  assert.equal(dr.groupKey, drPlain.groupKey);
});

// King Card Canada titles a late pre-order "Pokemon Mega Forces Tin (Mega Darkrai) [PRE-ORDER DELAYED]" (store titles read
// 2026-11-19): a delay note is a store note, so the tin lands on the same page as every other store's.
test("a delayed or back-ordered pre-order note is not a word of the product", () => {
  const plain = identify("Pokemon Mega Forces Tin (Mega Darkrai)");
  assert.ok(isIdentity(plain));
  for (const t of [
    "Pokemon Mega Forces Tin (Mega Darkrai) [PRE-ORDER DELAYED]",
    "Pokemon Mega Forces Tin (Mega Darkrai) (Delayed)",
    "Pokemon Mega Forces Tin (Mega Darkrai) - Delayed",
    "Pokemon Mega Forces Tin (Mega Darkrai) (Backorder)",
  ]) {
    const id = identify(t);
    assert.ok(isIdentity(id), t);
    assert.equal(id.groupKey, plain.groupKey, t);
  }
});

test("foreignByHandle: the language hidden in the store's URL handle (17 Dec)", () => {
  const u = (h: string) => `https://shop.example/products/${h}`;
  assert.equal(foreignByHandle(u("pokemon-tcg-mega-evolution-oscuridad-absoluta-elite-trainer-box-spanish"), "Pokémon TCG: Pitch Black Elite Trainer Box"), true);
  assert.equal(foreignByHandle(u("prismatic-evolutions-booster-bundle-de"), "Prismatic Evolutions Booster Bundle"), true);
  assert.equal(foreignByHandle(u("surging-sparks-booster-box-%E5%89%AF%E6%9C%AC"), "Surging Sparks Booster Box"), true);
  assert.equal(foreignByHandle(u("151-booster-bundle-s-chinese"), "151 Booster Bundle"), true);
  // the title says English: the shop copied an old listing
  assert.equal(foreignByHandle(u("journey-together-booster-bundle-de"), "Journey Together Booster Bundle en"), false);
  assert.equal(foreignByHandle(u("journey-together-booster-bundle-fr"), "Journey Together Booster Bundle (English)"), false);
  assert.equal(foreignByHandle(u("journey-together-booster-bundle"), "Journey Together Booster Bundle"), false);
});

test("classify: a display named beside its boosters is the box, never one pack (17 Dec)", () => {
  assert.equal(classify("Pokémon Ancient Roar SV4K – Booster-Display (Japanisch)"), "booster-box");
  assert.equal(classify("Pokemon Scarlet & Violet SV07 Stellar Crown Display 36 Booster (englisch)"), "booster-box");
  assert.equal(classify("Pokémon – Display de 36 Boosters EV02 Evolutions à Paldea"), "booster-box");
  assert.equal(classify("Pokémon - Phantasmal Flames - ME02 - Display Booster - EN"), "booster-box");
  assert.equal(classify("Pokémon High Class Pack VSTAR Universe s12a Display 10 Buste JAP"), "booster-box");
  // one pack sold from a display: neither the pack nor the box
  assert.equal(classify("Pokémon: Surging Sparks Booster/Display (Englisch)"), null);
  assert.equal(classify("Pokémon: Future Flash (SV4M) Booster / Display (Japanisch)"), null);
  assert.equal(classify("Pokemon ME01 : Méga-Evolution – Booster (Display 36b)"), null);
  assert.equal(classify("Mega Evolution 05 Pitch Black - Booster Packs/ Display(36ct)"), null);
  // a plain pack is still a pack
  assert.equal(classify("Pokémon TCG: Mask of Change Japanese Booster"), "booster-pack");
});

// ── The wrong-product check of 22 December 2026: every title below is a real shop's, read from that day's 62,398 listings. ──

function anyKey(title: string): string {
  const id = identifyAny(title);
  return isIdentity(id) ? id.groupKey : `REJECT:${id}`;
}

test("another language's edition is refused however the shop writes it (22 Dec)", () => {
  for (const title of [
    // a language code after the last bar or at the very end
    "Pokémon TCG - Delta Reign - Elite Trainer Box | ITA",
    "Booster Box Oscuridad Absoluta | Pitch Black ES",
    "ETB Pokemon Prismatic Evolutions – ESP",
    "Pokemon GO - Top Trainer Box (DEU)",
    // Chinese
    "White Flare CSV10.6C Jumbo Booster Box",
    "30th Celebration Greninja Card Box S-CH",
    "Pokémon TCG: 30th Celebration – Espeon ex Deluxe Deck (Edición china simplificada)",
    // a French set's name holds an English set's
    "Evolutions à Paldea - Booster - Pokémon",
    "ETB POKEMON EVOLUTIONS PRISMATIQUES",
    "Blister - Étincelles Déferlantes / EV08",
    // the language in front, or misspelt
    "[RUSSIAN] Pokemon Cards - Ancient Origins - Booster Box (36 Packs) - New Factory Sealed",
    "POKEMON 30TH CELEBRATION MEW FIGURE COLLECTION *FRANCIAS*",
    // German words for the product and the set
    "Pokémon: Paradoxrift Top Trainer Box",
  ]) {
    assert.equal(key(title), "REJECT:foreign", title);
  }
  // A German shop's English box, and Perfect Order's own code in brackets, are English products.
  assert.equal(key("Pokémon - Mega Evolution: Pitch Black - Top Trainer Box - englisch"), "me5|etb");
  assert.equal(key("[EN] Pokémon - Pitch Black - Top Trainer Box"), "me5|etb");
  assert.equal(key("Pokémon 30th Celebration – Top-Trainer-Box (Englisch)"), "cel30|etb");
  assert.equal(key("Pokemon TCG: Perfect Order [POR] Booster Bundle"), "me3|booster-bundle");
});

test("a box with a fault, no shrink wrap or a graded card named after its box is not the product (22 Dec)", () => {
  for (const title of [
    "Stellar Crown Booster Box - Dinged Corner | Pokemon TCG",
    "Sale! Pokemon GO - Elite Trainer Box (Rip in Wrapping)",
    "Pokémon TCG - Destined Rivals - Elite Trainer Box - Pozor box môže mať malé nedostatky!",
    "CHARIZARD | 2021 POKEMON CELEBRATIONS ULTRA-PREMIUM COLLECTION 4 | ULTRA-PREMIUM COLLECTION | PSA MINT 9",
    "2021 POKEMON CELEBRATIONS ULTRA-PREMIUM COLLECTION #4 CHARIZARD ULTRA-PREMIUM COLLECTION",
  ]) {
    assert.equal(key(title), "REJECT:not-sealed", title);
  }
  assert.equal(anyKey("Pokemon Ninja Spinner (M4) Display (JP) ohne Folie"), "REJECT:not-sealed");
  assert.equal(anyKey("Mega Symphonia Display 30 Buste (JAP) Senza Pellicola"), "REJECT:not-sealed");
});

test("a pack's page takes one full pack of its own set, a box's page one box (22 Dec)", () => {
  assert.equal(key("Pokémon SM7 Celestial Storm Build/Battle Display"), "REJECT:unclassified");
  assert.equal(key("Pokemon TCG: Sword & Shield - Astral Radiance Fun Booster Pack"), "REJECT:unclassified");
  assert.equal(key("Forbidden Light 3-Card Booster Pack"), "REJECT:unclassified");
  assert.equal(key("Pokemon Obsidian Flames Booster Box/Case"), "REJECT:unclassified");
  assert.equal(anyKey("Pokemon Storm Emeralda Booster Pack (10packs) – Japanese"), "REJECT:multiple");
  // …but a tin says how many packs it holds
  assert.equal(key("Pokemon TCG: Mega Forces Tin | Mega Darkrai ex (4 Packs) - New"), "tin|-|darkrai-ex-forces-mega");
  assert.equal(key("Mega Evolution - Perfect Order Sleeve Pack"), "me3|sleeved-booster");
});

test("a listing of several sets is none of them (22 Dec)", () => {
  assert.equal(key("Pokémon SV10.5 Black Bolt / White Flare Booster Bundle"), "REJECT:multiple");
  assert.equal(key("Pokemon - Booster Bundle - Temporal Forces, Twilight Masquerade & Stellar Crown [ENG]"), "REJECT:multiple");
  assert.equal(key("Pokémon TCG: Pitch Black + Chaos Rising Booster Box Duo"), "REJECT:multiple");
  // a series is not a second set
  assert.equal(key("Pokémon Mega-Evolutions ME5 Pitch Black Sleeved Booster (EN)"), "me5|sleeved-booster");
  assert.equal(key("Prismatic Evolutions Booster Bundle"), "sv8pt5|booster-bundle");
});

test("a set's blister that names neither its size nor its card is not the 3-pack (22 Dec)", () => {
  assert.equal(key("Pokemon TCG: Mega Evolution - Blister Pack - Delta Reign"), "REJECT:vague");
  assert.equal(key("POKEMON ME 06 DELTA REIGN BLISTER PACKS - 1 PACK"), "blister|me6|checklane");
  assert.equal(key("Pokemon Scarlet & Violet Paradox Rift 3-Pack Blister (1 Random Pack)"), "blister|sv4|");
  assert.equal(key("ME04 Chaos Rising 3-Booster Blister"), "blister|me4|");
});

test("Mega Lucario Z's collection is not Mega Lucario's (22 Dec)", () => {
  const z = "collection|-|ex-lucario-mega-z";
  assert.equal(key("Pokemon Mega Lucario Z EX Premium Collection (Ships March 2027)"), z);
  assert.equal(key("Pokemon TCG: Mega Lucario Z Premium Collection PREORDER LIMIT 2"), z);
  assert.notEqual(key("Pokemon TCG: Mega Lucario ex Premium Collection"), z);
});

test("First Partner Illustration Collection: the three-pack box, its single pack and each series are separate (22 Dec)", () => {
  const box = (n: number) => `collection|-|first-illustration-partner-series${n}`;
  const pack = (n: number) => `collection|-|first-partner-series${n}`;
  assert.equal(key("Pokemon TCG: First Partner Collection 2026 Series 2"), box(2));
  assert.equal(key("Pokémon First Partner: Serie 2 Illustration-Collection (EN)"), box(2));
  assert.equal(key("Pokemon First Partners Illustration Collection Series 3"), box(3));
  assert.equal(key("First Partner - Illustration Collection S3"), box(3));
  assert.equal(key("Pokemon TCG: First Partner- Illustration Collection | (Series 3)"), box(3));
  assert.equal(key("First Partner Illustration Collection (Series 3) - 30th Anniversary Celebration"), box(3));
  assert.equal(key("First Partner Collection 2026 Series 2 Booster Pack"), pack(2));
  assert.equal(key("Pokemon - First Partner Illustration Collection - Series 2 - Pack"), pack(2));
  assert.equal(key("Pokemon First Partner Illustration Collection Series 3 Booster Pack"), pack(3));
  // no series: one of three
  assert.equal(key("Pokemon First Partner Illustration Collection"), "REJECT:vague");
  assert.equal(canonicalName(box(3)), "First Partner Illustration Collection (Series 3)");
  assert.equal(canonicalName(pack(3)), "First Partner Illustration Collection Series 3 Booster Pack");
  // the 25th-anniversary packs of 2021 keep their own pages
  assert.equal(key("Pokemon First Partner Pack (Kanto)"), "collection|-|first-kanto-partner");
});

test("Pokémon GO's Special Collections are three products (22 Dec)", () => {
  assert.equal(key("Pokemon TCG Pokemon GO Special Collection"), "REJECT:vague");
});

test("the 30th Celebration in the words of other shops, and sleeves in Spanish (22 Dec)", () => {
  assert.equal(key("ETB Celebraciones 30 Aniversario | Élite Celebrations 30th"), "cel30|etb");
  assert.equal(key("POKEMON CELEBRATIONS 30TH BOOSTER BUNDLE (1 PER CUSTOMER)"), "cel30|booster-bundle");
  assert.equal(key("Pokemon Fundas Elite Trainer Box Mega Evolution"), "REJECT:accessory");
  // The 25th's own box from 2021 had a page to itself, €1,500, beside the page of its other shops.
  assert.equal(key("Ultra-Premium Collection de Celebraciones 25 Aniversario (Inglés)"), "upc|celebrations");
});

// ── One product, one page: the words of 77,920 listings (22 December 2026) ─────────────────────

/** Every title is that product, or refused for that reason. */
function all(expected: string, titles: readonly string[]) {
  for (const t of titles) assert.equal(key(t), expected, t);
}

test("a damaged box is not the product, in any of the shops' languages", () => {
  all("REJECT:not-sealed", [
    "Jirachi V Box (Cosmetic Damage)",
    "Pokémon Mimikyu ex Box (schade)",
    "[DAÑADA] ETB Perfect Order - Inglés",
    "Hop’s Zacian ex Box (Embalagem danificada)",
    "Pokémon Fusion Strike Display (ENG) (B-Ware)",
    "Fusion Strike Booster Box (with transit damage)",
    "(BOX DMG) Premium Collection (Eevee Evolutions)",
    "Pokemon Mega Evolution Booster Box (Damage seal)",
    "Pokemon Premium Powers Collection Hidden Fates - SUNBLEACHED",
    "30th Celebration Elite Trainer Box - Minor Defect | Pokemon TCG",
  ]);
  // Single cards filed among the sealed products, by the name of what they came in.
  all("REJECT:not-sealed", ["Pikachu - 30th Classic Collection #14 - Pokémon Single", "Kyogre (Cracked Ice Holo) - Deck Exclusives #53 - Pokémon Single"]);
  assert.equal(key("Pokemon Single Strike Urshifu VMAX Premium Collection"), "collection|-|strike-urshifu-vmax"); // no single card
});

test("the French, German and Chinese editions, in titles that name no language", () => {
  all("REJECT:foreign", [
    "Ultra-Premium Dracaufeu",
    "Pokémon 30 Jahre Tin Tag",
    "Deck Pokémon Tortank Vmax",
    "POKEMON TIN 30 E ANNIVERSAIRE",
    "Pokémon - Display de 36 boosters ME01 : Méga-Évolution",
    "Booster Détective Pikachu",
    "Booster Pokémon Détective Pikachu",
    "First Partner Illustration Collection Series 3 SPA",
    // China's own First Partner boxes: one card, a frame and a Chinese pack, at half the price of the English collection.
    "30th Anniversary First Partners Gift Box Vol.3",
    "30th Anniversary First Partner Vol. 3 Box",
    "First Partner Gift Box - Squirtle",
  ]);
  all("collection|-|first-illustration-partner-series3", ["First Partner Illustration Collection Volume 3"]);
  assert.equal(key("Phoenix Shield - Protection acrylique display Mini Tin Pokémon : 10 Mini Tin Box"), "REJECT:accessory");
  // Riftbound's decks, on a shop's Pokémon shelf.
  all("REJECT:not-pokemon", ["Radiance Showdown Decks Evelynn vs Seraphine", "Vendetta Showdown Decks Zed vs Shen"]);
});

test("several tins, blisters or boxes in one listing are not one, however they are counted", () => {
  all("REJECT:multiple", [
    "Mega Forces Tin (3-Count)",
    "Pokemon GO Tin Set of Three",
    "Pokemon Tag Team Tin Bundle",
    "Paldean Fates EX Tin 3-Pack",
    "Pokéball & Greatball Tin Set",
    "Pokémon GO Gift Tin: Set van 3",
    "Pokémon TCG: Mega Moonlit Tin Set",
    "Mega Forces Tin (Assorted 3-Pack)",
    "Pokemon Team Rocket Tin (1 of each)",
    "Pokemon Paldean Fates - 3 Tin Bundle",
    "Paradox Rift Three Pack Blister Set of Two",
    "Paldean Fates Tech Sticker Collection Set of Three",
    "Mega Charizard ex X and Y Tin (1 each) - Pokemon TCG",
    "Pokémon - Lot de 2 Decks Combat Rivalité : Rosemary et Pierre",
    "Pokemon TCG Mega Evolution Delta Reign (ME06) Checklane Blister (16Ct)",
    "Pok 30th Ann. 10 ETB SEALED MAX 1 PER KLANT",
  ]);
  // A shop's limit is not a count, and ten in a case are the case.
  assert.equal(key("*limit 1 of each* Mega Forces Tin"), "tin|-|forces-mega");
  assert.equal(key("Pokemon Stellar Crown Elite Trainer Box ENG - CASE 10 ETB"), "sv7|etb-case");
});

test("a title that says what kind of thing it is but not which is none of them", () => {
  all("REJECT:vague", [
    "Pitch Black Coin Blister",
    "Destined Rivals Coin Blister [Eevee]",
    "Pokemon TCG: Mega Evolution - Blister & Coin - Chaos Rising",
    "POKEMON TCG - NOVIEMBRE FIGURE BOX",
    "POKEMON STACKING TINS (ART AT RANDOM)",
    "Holiday Calendar - Miscellaneous Cards & Products",
    "Pokémon ME02 Phantasmal Flames Blister Pack - Random Art",
    // Three Chinese packs and two coins.
    "Pokemon TCG: 30th Anniversary Coin Collection",
  ]);
});

test("Mega Pokémon's tins, decks and collections: X, Y, or whichever comes", () => {
  all("tin|-|charizard-ex-mega", ["Mega Charizard Tin", "Pokémon TCG: Mega Charizard Tin (X or Y)"]);
  assert.equal(key("Mega Charizard X TIN"), "tin|-|charizard-ex-mega-x");
  assert.equal(key("Mega Charizard Y TIN"), "tin|-|charizard-ex-mega-y");
  assert.equal(key("Mega Gengar Battle Deck"), "deck|-|battle-ex-gengar-mega");
  assert.equal(key("Mega Gengar Stacking Tin"), "tin|-|ex-gengar-mega-stacking");
  assert.equal(key("Mega Rayquaza Collection"), "collection|-|ex-mega-rayquaza");
  assert.equal(key("Mega Charizard X Collection"), "collection|-|charizard-mega-x");
  // The series is called Mega Evolution, and shops shorten it.
  assert.equal(key("Mega: Phantasmal Flames - 3-Pack Blister"), "blister|me2|");
  assert.equal(key("[English] Pokemon Mega Delta Reign Checklane Blister"), "blister|me6|checklane");
  assert.equal(key("POKEMON MEGA ASCENDED HEROES MINI TINS (LIMIT 1 PER PERSON)"), "tin|me2pt5|mini");
});

test("a deck sold with its rival is not the deck alone", () => {
  assert.equal(key("V Battle Deck Bundle [Deoxys V / Zeraora V]"), "deck|-|battle-deoxys-v-vs-zeraora");
  assert.equal(key("Pokemon - Vivid Voltage - Theme Deck Bundle"), "deck|swsh4|theme-vs");
});

test("pack counts: 1bs, 3er, Blister de 3, Three Booster, and the retailers' own packs of mini tins", () => {
  assert.equal(key("ME 06 - Delta Reign - blister 1bs"), "blister|me6|checklane");
  assert.equal(key("Pokemon Twilight Masquerade 3er Blister"), "blister|sv6|");
  assert.equal(key("Blister de 3 Chaos Rising | Inglés | POKÉMON"), "blister|me4|");
  assert.equal(key("Pokémon TCG: Paldea Evolved Three Booster Blister [ONE BLISTER AT RANDOM]"), "blister|sv2|");
  assert.equal(key("5-Pack Kanto Power Mini Tins"), "tin|-|5pack-kanto-mini-power");
  assert.equal(key("151 Mini Tin 5-pack (Meowth)"), "tin|sv3pt5|5pack-meowth-mini");
  assert.equal(key("Obsidian Flames: Paldean Wooper 1-Pack Blister"), "blister|sv3|checklane-wooper");
  assert.equal(key("Pokémon TCG: Scarlet & Violet—151 2-Pack Blister [Oddish, Gloom & Vileplume]"), "blister|sv3pt5|2pack-vileplume");
});

test("what a shop adds to a product's name says nothing of which product it is", () => {
  for (const [title, product] of [
    ["2025 Trainers Toolkit", "collection|-|2025-toolkit-trainer"],
    ["Pokémon deck crafters collection", "collection|-|crafter"],
    ["Pokemon 151: Mini Tin (Random Art)", "tin|sv3pt5|mini"],
    ["Pokemon SV Prismatic Evolutions Mini Tin - Espeon (No Sealed Displays)", "tin|sv8pt5|espeon-mini"],
    ["[ENGLISH] Prismatic Evolutions: Mini Tin - RANDOMIZED", "tin|sv8pt5|mini"],
    ["Pokemon: Paldean Fates Charizard ex Tin (Vertical)", "tin|sv4pt5|charizard-ex"],
    ["Pokémon Astral Radiance 3 Pack Blister - Eevee LIM 6", "blister|swsh10|eevee"],
    ["Pokemon Team Rocket's Tin - Nidoking      No Limit", "tin|-|nidoking-rocket-team"],
    ["Pokemon TCG: Ascended Heroes Collection - Erika (Packaging Type Varies)", "collection|me2pt5|erika"],
    ["S/V 8.5 Prismatic Evolutions Poster Collection", "collection|sv8pt5|poster"],
    ["White Flare Binder Collection - SV: White Flare (RSV10.5)", "collection|rsv10pt5|binder"],
    ["Pokémon M2.5 Ascended Heroes Poster Collection", "collection|me2pt5|poster"],
    ["SS10 Astral Radiance Checklane Blister", "blister|swsh10|checklane"],
    ["Pokemon - MEG04 Chaos Rising - 3er Blister Charmeleon [EN]", "blister|me4|charmeleon"],
    ["Mega Forces Tin [Mega Darkrai ex] Dec 4th", "tin|-|darkrai-ex-forces-mega"],
    ["POKEMON ex LEAGUE BATTLE DK MEGA GRENINJA ex", "deck|-|battle-ex-greninja-league-mega"],
    ["Greninja League Battle Deck", "deck|-|battle-ex-greninja-league-mega"],
    ["Pokemon TCG – Prismatic Evolutions Super-Premium Collection Shrinked", "collection|sv8pt5|super"],
    ["D25 Pokémon Pokéball Tin", "tin|-|pokeball"],
    ["Pokemon Single Strike Urshifu V Collection Box (Pack Lineup May Differ)", "collection|-|strike-urshifu-v"],
    // A keyboard's accents, lost on the way to the shop's page.
    ["POK?MON TCG Pok mon GO Mini Tin", "tin|pgo|mini"],
  ])
    assert.equal(key(title), product, title);
});

test("products sold under a name that sounds like another's", () => {
  // "Eevee Evolutions" is a line of its own, not the set XY Evolutions.
  assert.equal(key("Eevee Evolutions Tin [Jolteon V]"), "tin|-|eevee-evolution-jolteon-v");
  assert.equal(key("Eevee Evolutions Premium Collection"), "collection|-|eevee-evolution");
  // A chest and a deck holder are collections, whatever the shop's shelf says.
  assert.equal(key("Pokemon TCG - Fall 2025 Collector Tin Chest"), "collection|-|2025-chest-collector-fall");
  assert.equal(key("Paldea Adventure Chest - Miscellaneous Cards & Products"), "collection|-|adventure-chest-paldea");
  assert.equal(key("Pokemon TCG: Pokemon GO Premier Deck Holder"), "collection|pgo|holder-premier");
  assert.equal(key("Knockout Tin (Snorlax)"), "tin|-|knock-out-snorlax");
  // Tins sold again years later, with other packs in them.
  assert.equal(key("Poké Ball Tin 2024 Reprint"), "tin|-|2024-pokeball");
  assert.equal(key("EX Power Trio Tin (Venusaur EX) 2016 Reprint"), "tin|-|ex-power-reprint2016-trio-venusaur");
});

test("the 30th Celebration under the anniversary's name, which many shops use alone", () => {
  // Elite Trainer Boxes and Booster Bundles of a set nobody named were refused, so these shops were missing from their pages.
  all("cel30|etb", ["Pokemon TCG: 30th Anniversary - Elite Trainer Box", "POKEMON TCG 30th Elite Trainer Box Inglés"]);
  assert.equal(key("Celebraciones 30th Booster Bundle - INGLÉS"), "cel30|booster-bundle");
  assert.equal(key("Celebraciones 30th Booster Bundle - ESPAÑOL"), "REJECT:foreign");
  assert.equal(key("Pokemon TCG: 30th Anniversary - Booster Pack Korean"), "REJECT:foreign");
  assert.equal(key("Pokemon Mew Ultra Premium Collection Box China"), "REJECT:foreign");
  all("tin|cel30|mini", ["Pokemon: 30th Anniversary - MiniTin", "Pokémon 30th – Minitin (Portada al azar) – 🇬🇧"]);
  assert.equal(key("Pok 30th Ann. Greninja EX Tin MAX 1 PER KLANT"), "tin|cel30|ex-greninja");
  assert.equal(key("Pok 30th Ann. Battle Deck Victini MAX 2 PER KLANT"), "deck|cel30|battle-espeon-ex");
  assert.equal(key("Pokemon TCG 30th Greninja Celebration EX Box - Pokemon"), "collection|cel30|ex-greninja");
  assert.equal(key("Pokémon 30 Jahre Ditto Premium Collection (EN)"), "collection|cel30|ditto");
  // The line's only three-pack blisters are its Tech Sticker Collections.
  assert.equal(key("Pokemon - 30th Anniversary - 3 Pack Blister - Randomly Selected Type"), "collection|cel30|sticker-tech");
});

test("…but a date is no anniversary, and the year's other products belong to no set", () => {
  assert.equal(detectSet("Pokemon - Unova Heavy Hitters Premium Collection (Wave 2) (Estimated Release Date December 30th)"), null);
  assert.equal(key("Pokemon - Unova Heavy Hitters Premium Collection (Wave 2) (Estimated Release Date December 30th)"), "collection|-|heavy-hitters-unova");
  assert.equal(key("Pokemon - Mega Evolution - Ascended Heroes - Tech Sticker Collection - Ghastly (Pre-Order) (Jan 30th)"), "collection|me2pt5|gastly-sticker-tech");
  assert.equal(detectSet("30th Anniversary Battle Deck")?.code, "cel30");
  assert.equal(detectSet("Battle Deck 30th")?.code, "cel30"); // "deck 30th" is not "dec 30th"
  all("collection|-|2026-day", [
    "Pokemon Day 2026 Collection Box - 30th Anniversary",
    "Pokémon Day 2026 Collection (30th Anniversary) – Pikachu Promo",
    "POKEMON TCG: POKEMON DAY 2026 COLLECTION - JAN 30TH, 2026 [LIMIT 6]",
  ]);
  all("collection|-|crafter", ["Pokemon - 30th Anniversary - Deck Crafter's Collection", "POKEMON DECK CRAFTER’S COLLECTION Q4 2026"]);
  // "UPC" is the box when the title is the anniversary's; the metal cards from inside it are not.
  assert.equal(key("Pok 30th Ann. Umbreon UPC MAX 1 PER KLANT"), "upc|30th-night");
  // "Celebrations" is 2021's set, unless the title says the 30th and never the 25th (2026-12-22, eBay rows that stood on 2021's pages)
  all("cel30|etb", [
    "Pokemon 30th Anniversary Celebrations Elite Trainer Box",
    "Pokémon TCG Celebrations Elite Trainer Box 30th Anniversary",
    "Pokémon TCG Elite Trainer Box Celebrations 30 Celebration ENGLISCH",
  ]);
  assert.equal(key("Pokémon TCG Celebrations Mini Tin Sealed 30th Anniversary English Booster"), "tin|cel30|mini");
  assert.equal(key("Pokémon TCG Celebrations Ultra-Premium Collection Box Day Version"), "upc|30th-day");
  all("cel25|etb", ["Pokemon Celebrations Elite Trainer Box 25th Anniversary", "Pokemon TCG: Celebrations Elite Trainer Box", "Celebrations 25th Anniversary Elite Trainer Box"]);
  assert.equal(detectSet("25th Anniversary Celebrations Prime Collection Sealed NEU - Pokemon 30th Hype")?.code, "cel25");
});

// ── The last listings on the wrong page (22 December 2026, evening) ────────────────────────────

test("several packs in one listing are not a pack, whichever side the shop writes the count", () => {
  all("REJECT:multiple", ["Pokémon - TCG - 10x Paldean Fates Booster Pack", "Twilight Masquerade Sleeved Pack X 10"]);
  for (const title of [
    "MEGA Dream ex Booster Pack x 5 - Japanese Pokemon TCG",
    "10x Abyss Eye  Booster Pack - Japanese Pokemon TCG",
    "Pokemon Card Game MEGA: Ninja Spinner M4 Japanese Booster Pack x10",
    "Pokemon Card Game MEGA: Storm Emeralda M6 Japanese Booster Pack PCJ x10",
  ]) {
    assert.equal(anyKey(title), "REJECT:multiple", title);
  }
  // Costco's box of mini tins; "Mini Tin Box" and a shop's limit are one.
  all("REJECT:multiple", ["Pokémon: Ascended Heroes Costco Mini Tins Box"]);
  assert.equal(key("Pokemon 151 Mini Tin Box [Gengar and Poliwag]"), "tin|sv3pt5|gengar-mini-poliwag");
  assert.equal(key("Pokemon TCG: Destined Rivals Booster Pack (10X Per Customer)"), "sv10|booster-pack");
});

test("a box of 36 boosters is the box; a display of sleeved boosters is nobody's page", () => {
  assert.equal(key("Pokemon TCG Sword & Shield Brilliant Stars Booster Sealed Box (36 Boosters)"), "swsh9|booster-box");
  assert.equal(key("Pokemon Paradox Rift Box da 36 Booster ENG"), "sv4|booster-box");
  assert.equal(key("Pokemon Chilling Reign Box 36 booster EN"), "swsh6|booster-box");
  assert.equal(key("Pokemon Mega Evolution Chaos Rising Display 24 Sleeved Booster ENG"), "REJECT:unclassified");
});

test("one Elite Trainer Box with a protective case is not a case of ten", () => {
  assert.equal(key("Pokémon TCG: Celebrations Elite Trainer Box (Free ETB Case)"), "cel25|etb");
  assert.equal(key("Pokemon TCG: Lost Origin Elite Trainer Box (ETB) with Soft Case"), "swsh11|etb");
  assert.equal(key("Pokemon Stellar Crown Elite Trainer Box Case"), "sv7|etb-case");
});

test("a pack of another size, or cards out of a box, is not the set's pack or the box", () => {
  for (const title of [
    // Black Bolt and White Flare's Japanese Deluxe packs: 35 cards, four to a box
    "Black Bolt Deluxe Booster Pack",
    "Booster Pack Black Bolt (35 Cartes) Deluxe Premium",
    "Pokémon Black Bolt Deluxe Booster Box",
    "Pokemon TCG Japanese Black Bolt Deluxe (SV11B) Booster Pack",
    "Pokémon White Flare SV11W Japanese Deluxe Booster Box (4 Packs)",
    "Pokémon Scarlet & Violet Black Bolt Deluxe Booster Box (Japanese)",
    "Display Deluxe Black Bolt - SV11B - Japonais",
    // three cards, giant cards, China's jumbo packs, a Japanese film's own packs
    "Guardians Rising Booster - Pokémon TCG - Sun & Moon Sample Pack",
    "Pokémon Kyodai Pack Set: Amazing Volt Tackle (Japans)",
    "Azure Shadows “Zhu” (Lost Origin) Jumbo Pack Box",
    'Collect 151 Vol.1 "Journey": Jumbo Booster Pack',
    "Pokemon Card Game Sun & Moon Movie Special Pack Detective Pikachu Box",
    // the promo cards of an Ultra-Premium Collection, without the collection
    "Pokémon TCG: 151 Ultra-Premium Collection Mew & Mewtwo Promos - English",
    "151 Ultra Premium Collection PROMOS",
    "Pokemon Ultra Premium 151 Promo Mew Mewtwo Mew Gold ENG",
  ]) {
    assert.equal(anyKey(title), "REJECT:unclassified", title);
  }
  // Products with those words in their names.
  assert.equal(key("Pokemon TCG: Zapdos ex Deluxe Battle Deck"), "deck|-|battle-deluxe-ex-zapdos");
  assert.equal(key("Pokémon TCG: Celebrations Deluxe Pin Collection (5 Packs)"), "collection|cel25|deluxe-pin");
  assert.equal(key("Pokemon Sword & Shield Promo Sword & Shield Ultra Premium Collection Charizard"), "upc|charizard");
  // A price in a shop's loyalty points.
  assert.equal(key("Paradox Rift Booster Pack (Meowth Club)"), "REJECT:not-sealed");
});

test("a pin box is the pin collection, however many packs its title counts", () => {
  const pin = "collection|pgo|bulbasaur-pin";
  all(pin, ["Pokémon GO Pin Collection - Bulbasaur", "Pokémon TCG - Sword & Shield - Pokemon Go Pin Box (Bulbasaur)", "Pokémon GO: Pin Box Bulbasaur - englisch trading cards, 3 Pokemon Boosterpacks"]);
});

test("damagedByHandle: the fault the shop names only in the page's address", () => {
  assert.equal(damagedByHandle("https://davidptcg.nl/product/pokemon-tcg-charizard-ex-super-premium-collection-damaged/"), true);
  const u = (h: string) => `https://shop.example/collections/pokemon/products/${h}?variant=1`;
  assert.equal(damagedByHandle(u("abyss-eye-japanese-booster-box-no-shrink")), true);
  assert.equal(damagedByHandle(u("prismatic-evolutions-elite-trainer-box-small-seal-tear-scratch")), true);
  assert.equal(damagedByHandle(u("destined-rivals-booster-box")), false);
  assert.equal(damagedByHandle(u("surging-sparks-booster-pack-opened-live-or-sent-sealed")), false);
  assert.equal(damagedByHandle("https://damaged-goods.example/products/pitch-black-booster-box"), false);
});

test("a pair of designs that shops sell one of is named with 'or', and the name reads back as its own key", () => {
  assert.equal(ONE_OF_TWO_NAMES.size, 10);
  for (const [key, name] of ONE_OF_TWO_NAMES) {
    const id = identify(name);
    assert.ok(isIdentity(id) && id.groupKey === key, `${name}: ${isIdentity(id) ? id.groupKey : id}`);
    assert.equal(canonicalName(key), name);
    assert.match(name, / or /);
  }
  assert.equal(canonicalName("deck|pgo|battle-melmetal-mewtwo-v-vs"), null, "the bundle really is both decks");
});

test("the 2027 Valentine's Box is one product however a shop writes it (2026-12-27)", () => {
  const key = (t: string) => {
    const id = identify(t);
    return isIdentity(id) ? id.groupKey : id;
  };
  for (const t of ["Pokemon TCG: Valentine’s Box (Pre-Order)", "Valentine's Day Box", "[PREORDER] Pokémon TCG - Valentine’s Collection Box - 2027-01-15", "Pokemon Valentine Day Box"]) assert.equal(key(t), "collection|-|valentine", t);
  assert.notEqual(key("Pokemon Day 2027 Collection"), "collection|-|valentine");
});

test("a colon inside 'Booster: Box' does not make a box a pack (2026-12-28)", () => {
  // meeplesandbeyond's own title, C$169.99, read as a pack and thrown out for its price.
  const id = identify("Pokemon: Perfect Order - Booster: Box [ME03]");
  assert.ok(isIdentity(id) && id.groupKey === "me3|booster-box");
  // The rules on other boxes see it too: each reads as it does without the colon.
  const key = (t: string) => {
    const x = identify(t);
    return isIdentity(x) ? x.groupKey : x;
  };
  for (const t of ["Half Booster: Box", "Enhanced Booster: Box", "Elite Booster: Box", "Booster: Box (18 Packs)", "Booster: Display (18)"]) {
    assert.equal(key(`Pokemon Delta Reign ${t}`), key(`Pokemon Delta Reign ${t.replace(":", "")}`), t);
    assert.notEqual(key(`Pokemon Delta Reign ${t}`), "me6|booster-box", t);
  }
});

test("a blister joins its product however the card's family or its hanger is written (2026-12-31)", () => {
  const key = (t: string) => {
    const id = identify(t);
    return isIdentity(id) ? id.groupKey : id;
  };
  // blockhousegames, EUR 19.90: three packs, so never the one-pack checklane.
  assert.equal(key("Pokemon TCG: Flowing Fists - 3-pack Checklane Blister Wimpod"), key("Flowing Fists 3-Pack Blister [Wimpod]"));
  assert.notEqual(key("Pokemon TCG: Flowing Fists - Checklane Blister Wimpod"), key("Flowing Fists 3-Pack Blister [Wimpod]"));
  // bangerpack names both cards of the line, collectorsedge the last.
  assert.equal(key("Pokémon Flowing Fists – Armarouge & Charcadet Checklane Blister"), key("Pokemon TCG: Flowing Fists - Checklane Blister - Armarouge"));
  assert.equal(key("Pokémon Flowing Fists – Silvally & Type: Null Checklane Blister"), key("Pokemon TCG: Flowing Fists - Checklane Blister - Silvally"));
});
