import { test } from "node:test";
import assert from "node:assert/strict";
import { notNewCondition, refusedForType, refusedListing } from "../src/lib/ebay-rules";
import type { TypeKey } from "../src/lib/sealed-title";

// Real titles from the live price rows (2026-10-11): the product's eBay listings sit at the TOP of its price list, lowest price
// first, so a part, a promo card or the wrong variant would lead the page. Each must be refused for that product, and the
// ordinary sealed listings beside them kept.
const refused = (t: string, type: TypeKey) => refusedListing(t, type) || refusedForType(t, type);

test("refused: a product's contents, a single card or promo, parts-only, a non-Pokémon-Center ETB on a Pokémon Center page, one item 'w/ case' on a case page", () => {
  for (const [t, type] of [
    ["3 Promo Sealed Pokemon 30th Anniversary Energy Packs From Elite Trainer Box", "etb"],
    ["Pokemon 151 Poster From Poster Collection Box (Poster Only) NEW!", "collection"],
    ["Pokémon TCG Snorlax 051 Scarlet & Violet 151 Elite Trainer Box Promo Sealed", "etb"],
    ["Charizard ex 199/165 Pokemon 151 Elite Trainer Box", "etb"],
    ["Pokemon 151 Elite Trainer Box Sealed, Non-Pokemon Center, Pristine", "pc-etb"],
    ["151 ETB SEALED w/ case pokemon TCG Scarlet & Violet 151 Elite Trainer Box", "etb-case"],
    ["Pokemon Surging Sparks Booster Box with acrylic case", "booster-box-case"],
    ["Pokemon Prismatic Evolutions Sleeves Only from Elite Trainer Box", "etb"],
  ] as [string, TypeKey][])
    assert.ok(refused(t, type), `${type}: ${t}`);
});

test("kept: the ordinary sealed listings next to them (shipping 'from', a regular ETB that says non-PC, a real case, a promo the product includes)", () => {
  for (const [t, type] of [
    ["Pokemon 151 Elite Trainer Box Sealed, Non-Pokemon Center, Pristine", "etb"],
    ["151 ETB SEALED w/ case pokemon TCG Scarlet & Violet 151 Elite Trainer Box", "etb"],
    ["Pokemon Scarlet & Violet 151 Elite Trainer Box Case 10 ETBs Factory Sealed", "etb-case"],
    ["Pokemon 30th Celebration Elite Trainer Box Sealed - Ships From USA", "etb"],
    ["Pokemon Pitch Black Booster Box 36 Packs Sealed Ships from Pokemon Center", "booster-box"],
    ["Pokemon Paldean Fates Tin Charizard ex Promo Card Sealed", "tin"],
    ["Pokemon TCG 151 Ultra Premium Collection UPC Factory Sealed", "upc"],
    ["Pokemon TCG: Scarlet & Violet 151 Zapdos EX Collection Box New & Sealed", "collection"],
    ["Pokémon TCG Scarlet & Violet 151 Mini Tin Gengar & Poliwag", "tin"],
    ["Pokemon 151 Binder Collection New Factory Sealed", "collection"],
  ] as [string, TypeKey][])
    assert.ok(!refused(t, type), `${type}: ${t}`);
});

// The 2026-10-11 audit: 1,854 live rows judged by hand; these rules catch 154 of the 176 wrong ones and hide 7 of the 1,678 right
// ones (German-language, pre-order and "8x" listings the judges let through). A sample of each kind stays pinned here.
test("audit: wrong rows of every kind are refused for their page's product type", () => {
  for (const [t, type] of [
    ["Pokemon Trading Card Game Prismatic Evolutions Premium Figure Collection 2-Inch", "collection"],
    ["Pokémon TCG Mega Evolution Phantasmal Flames Booster Pack Whimsicott Promo Card", "booster-pack"],
    ["Phantasmal Flames Single Pack Blister Whimsicott 5 Packs $50", "blister"],
    ["[TRAINER TIPS] Phantasmal Flames - Build & Battle (Mega Gengar ex ver.)", "build-battle"],
    ["Toxtricity Phantasmal Flames Prerelease/Build Battle Promo Deck MEP 017 SEALED", "build-battle"],
    ["76 Crobat PROMO - Chaos Rising Build & Battle", "build-battle"],
    ["Zarude 088 Pokemon Center Exclusive Pitch Black Elite Trainer Box Promo", "pc-etb"],
    ["Pokemon - ME Battle Deck Promo - Haunter #027", "deck"],
    ["Open Live Prismatic Evolutions Mini Tin English Pokemon Trading Card Game", "tin"],
    ["Pokémon TCG Prismatic Evolutions Poster Collection ONLY PROMOS/POSTER", "collection"],
    ["Pokemon Tcg Perfect Order Pokemon Centre ETB Brand New And Sealed With 11 Packs", "etb"],
    ["Pokemon Center 151 Elite Trainer Box ETB Scarlet Violet TCG New Sealed W/TEAR", "pc-etb"],
    ["Pokemon TCG Card Ascended Heroes Booster Bundle Factory Sealed & Protective Case", "booster-bundle-case"],
    ["Dragonite 151 Surprise Mini Tin with Guaranteed IR!", "tin"],
    ["Pokémon Mega-Entwicklung: Chaos Rising Booster-Bundle (ENG)", "booster-pack"],
    ["PET Schutzhülle Pokemon 30th Celebration Elite Trainer Box ETB | 0,5 mm | DE/EN", "etb"],
    ["Pokemon Erhabene Helden TTB Top Trainer Box Ascended Heroes Neu!", "etb"],
    ["Pokemon 151 Elite Trainer Box (Loch in der Folie) ETB Sealed OVP Englisch", "etb"],
    ["Pokémon TCG Scarlet & Violet Twilight Masquerade & Stellar Crown Booster Boxes", "booster-box"],
    ["Pokemon Surging Sparks – Elite Trainer Box – 2 Stück – Englisch – NEU & OVP", "etb"],
    ["(HEAVY) 151.41g Ascended Heroes Booster Bundle", "booster-bundle"],
    ["Pokemon TCG: Pitch Black & Chaos Rising Booster Bundle Gengar Marshadow Mimikyu", "booster-bundle"],
    ["Silver Tempest Elite Trainer Box ETB 151 Go Pokemon Cards TCG Brand New & Sealed", "etb"],
    ["Prismatic Evolutions Elite Trainer Box *Outer Sleeve* Eevee Umbreon Pokemon Card", "etb"],
    ["ACE 9 - Mew ex - Pokemon 151 Ultra Premium Collection Promo - Pokemon", "upc"],
    ["2021 POKEMON SWSH CELEBRATIONS COLLECTION #139 PIKACHU V-UNION", "collection"],
    ["[36 Packs] Destined Rivals Booster Packs Pokemon Card | SEALED", "booster-box"],
    ["Pokemon 151 5 Pack Mini Tin Box Magneton - Brand New Sealed", "tin"],
    ["Pokemon Prismatic Evolutions Accessory Pouch Special Collection (POUCH ONLY!!)", "collection"],
    ["Pokémon TCG: 30th Celebration - Elite Trainer Box ETB / 2 Pack Blister - New", "etb"],
    ["Pokémon TCG Phantasmal Flames Booster Box 36 Packs Factory Sealed + Case", "booster-box-case"],
    ["Pokemon Ascended Heroes Tech Sticker Collection 4x", "collection"],
    ["2 Pokemon TCG ME2.5 Ascended Heroes Tech Sticker Collection Bundle Sealed New", "collection"],
    ["Pokemon 151 Booster Pack China Sealed | Mew EX SAR", "booster-pack"],
    ["Slowpoke Promo MEP 086 Pitch Black Checklane", "blister"],
    ["Pokemon TCG Prismatic Evolutions elite trainer box (2 tiny holes in wrap)", "etb"],
  ] as [string, TypeKey][])
    assert.ok(refused(t, type), `${type}: ${t}`);
});

test("audit: right rows stay (an 18-pack display, a 2-pack mini tin, live-sale numbering, a promo set on a blister, a pack count on a bundle)", () => {
  for (const [t, type] of [
    ["Pokemon TCG Pitch Black Booster Display Box - 18 Packs - Factory Sealed New", "booster-box"],
    ["Pokemon 30th Celebration 2 Pack Mini Tin Mewtwo sealed", "tin"],
    ["#001 - Ascended Heroes Booster Pack", "booster-pack"],
    ["Pokemon TCG: Chaos Rising Premium Checklane Booster Blister FLYGON PROMO SET", "blister"],
    ["Pokemon TCG - Shrouded Fable Booster Bundle NEW & SEALED [6 Packs]", "booster-bundle"],
    ["Pokemon Chilling Reign Build & Battle - Factory Sealed", "build-battle"],
    ["Pokémon TCG Prismatic Evolutions Surprise Box - New Sealed", "collection"],
    ["Pokémon TCG Mega Evolution—Ascended Heroes Mega Meganium ex Box Promo Booster", "collection"],
    ["Pokémon Center Mega Evolution—Chaos Rising Elite Trainer Box Promo Fennekin EN", "pc-etb"],
    ["Pokemon Paldean Fates Top Trainer Box Englisch OVP SEALED", "etb"],
    ["Pokemon TCG 151 Scarlet and Violet Booster Bundle Sealed Case (10 x Bundles)", "booster-bundle-case"],
    ["Pokemon Chaos Rising Booster Box New Sealed shipping pack of 50", "booster-box"],
    ["Pokemon 30th Celebration Anniversary Booster Bundle (6 packs) rip or ship", "booster-bundle"],
    ["Pokémon TCG Prismatic Evolutions Jolteon Mini Tin 2x Booster Packs Sealed", "tin"],
    ["Pokemon TCG: Unova Heavy Hitters Premium Collection Black Bolt White Flare", "collection"],
    ["Pokémon TCG League Battle Deck Single Strike Urshifu VMAX 60 Cards 18$ 2021 MPN", "deck"],
    ["SEALED CASE! 6x Booster Box Journey Together Pokemon TCG SV09", "booster-box-case"],
    ["Pokemon TCG Mega Evolution Pitch Black Checklane Blister Slowpoke Promo MEP 086", "blister"],
  ] as [string, TypeKey][])
    assert.ok(!refused(t, type), `${type}: ${t}`);
});

// Visitor feedback 2026-11-07 (MTG Compare: a 120-pack sleeved case as a six-box case's best price). Real eBay and store titles, 2026-11-07.
test("cases: a stated quantity that is not the case's is another product", () => {
  assert.equal(refused("Pokémon TCG Delta Reign Booster Case x2 English Factory Sealed ME06 | Ships 11/6", "booster-box-case"), true);
  assert.equal(refused("Pokemon Paldea Evolved Sleeved Booster Box Case - 144 packs", "booster-box-case"), true);
  assert.equal(refused("Pokémon - Prismatic Evolutions Booster Bundle Master Case (60 bundles)", "booster-bundle-case"), true);
  assert.equal(refused("Pokemon Scarlet & Violet Obsidian Flames Booster Box Sealed Case x1 (6 Boxes)", "booster-box-case"), false);
  assert.equal(refused("Pokemon MEGA EVOLUTIONS PITCH BLACK Sealed Booster Case (216 PACKS) BRAND NEW", "booster-box-case"), false);
  assert.equal(refused("Pokemon Prismatic Evolutions (SV8.5) Booster Bundle Case! 25 Bundles - 150 Packs", "booster-bundle-case"), false);
  assert.equal(refused("Pokemon TCG 151 Scarlet and Violet Booster Bundle Sealed Case (10 x Bundles)", "booster-bundle-case"), false);
  assert.equal(refusedForType("Pokémon Scarlet & Violet Elite Trainer Box Sealed Case (5x Koraidon, 5x Miraidon)", "etb-case"), false);
  assert.equal(refused("Pokemon TCG ME2.5 Ascended Heroes Elite Trainer Boxes Case (EN)", "etb-case"), false);
  assert.equal(refused("Pokemon SV8.5 Prismatic Evolutions Elite Trainer Box [x10] Sealed Case", "etb-case"), false);
});

// 2026-12-22: all 14,943 titles stored for the eBay row read again. These stood on a product's page, some as its cheapest eBay price.
test("refused: fakes, parts, another language's edition, half boxes, and one box in a protector on a case page", () => {
  for (const [t, type] of [
    ["FAN MADE* 151 Sealed Booster Pack 1 Pack 10 Cards English", "booster-pack"],
    ["Fake* Scarlet & Violet 151 Pokémon TCG Sealed Booster Pack *Fake", "booster-pack"],
    ["Homemade Candle in a Pokemon Ascended Heroes Mini Tin w/ a Pokemon Pack!", "tin"],
    ["10 BAGS English Pokémon TCG: Sword Shield Evolving Skies Booster Box", "booster-box"],
    ["(2×) Pokémon New/Sealed ETB's - Miraidon & Ascended Heroes w/ Protective Cases", "etb-case"],
    ["Pokemon Perfect Order Mega Evolution Store Display", "booster-box"],
    ["Pokemon TCG Booster Bundle 151 / Prismatic / 30th / Ascended / WF / CR / PB / DR", "booster-bundle"],
    ["N (Supporter) 30th Celebration Classic Collection 101 Classic Collection Holo", "booster-pack"],
    ["Glaceon #0471 Prismatic Evolutions Exclusive Mini Tin Card Pokemon", "tin"],
    ["First Partners Deluxe Pin - Pokemon Ascended Heroes Collection Exclusive", "collection"],
    ["Pokemon Mad Party Pin Collection Bunnelby Pin", "collection"],
    ["Pokémon CENTER TCG Cards SWSH EVOLVING SKIES ELITE TRAINER BOX ETB COIN", "pc-etb"],
    ["Pokemon TCG Mega Battle Deck (Mega Gengar ex) Chips, Booklet", "deck"],
    ["Pokemon TCG Sealed Promos - Mega Evolution & Phantasmal Flames Elite Trainer Box", "etb"],
    ["Pokemon TCG Professor Juniper Premium Tournament Collection Accessories & Promos", "collection"],
    ["Ogerpon ex Premium Collection Promos & Accessories", "collection"],
    ["Charizard ex Special Collection Promos - Pokémon TCG", "collection"],
    ["Delta Reign Build And Battle Promos", "build-battle"],
    ["Pokemon Silver Tempest Sunflora Build And Battle Box Promo", "build-battle"],
    ["Pokemon Chaos Rising 100% Master Set promos build n battle promos free postage", "build-battle"],
    ["Pokemon Mini Tin And 50 Cards From Prismatic Evolutions", "tin"],
    ["RIP LIVE ONLY Pokemon TCG Sword & Shield Lost Origin Giratina ETB English", "etb"],
    ["LIVE ONLY! - Pokémon TCG: Prismatic Evolutions Booster Pack", "booster-pack"],
    ["Pokémon Scarlet & Violet Paradox Rift Elite Trainer Box in different language", "etb"],
    ["Pokémon TCG: Scarlet & Violet – Paldea Evolved Booster Box (36 Packs) (ES", "booster-box"],
    ["Pokemon 151 Collection Alakazam-ex Französiche Ausgabe", "collection"],
    ["Pokémon 30th Celebration Booster Bundle OVP Deustch 2026", "booster-bundle"],
    ["Pokémon TCG Paldeas Schicksale Paldean Fates Trainer Box DE Mimigma", "etb"],
    ["Pokémon Center DE Elite Trainer Box ME2 Fatale Flammen ETB Phantasmal Flames TCG", "pc-etb"],
    ["Pokemon Cronoforze TEMPORAL FORCES CHECKLANE BLISTER Carvanha Promo Cosmo Holo", "blister"],
    ["151C: Collect 151 Surprises Booster Pack", "booster-pack"],
    ["Pokémon TCG 151 Hope Suprise Pikachu Family Art Booster Pack 2025", "booster-pack"],
    ["Pokemon Inferno X Booster Pack Factory Sealed (Phantasmal Flames)", "booster-pack"],
    ["Pokemon Card, Booster, Ninja Spinner M4 (Chaos Rising). FREE SHIPPING ON 4+ PACK", "booster-pack"],
    ["Pokemon Card Game Mega Expansion Pack Phantasmal Flames Booster Box", "booster-box"],
    ["Pokemon Phantasmal Flames Booster Box Half", "booster-box"],
    ["Pokemon Sword & Shield Lost Origin Half ( 18 Packets )Booster Box Brand New", "booster-box"],
    ["Pokémon SWSH Evolving Skies Build & Battle Booster Box Pokemon **New & Sealed", "booster-box"],
    ["Pokemon TCG: Sword & Shield Lost Origin 36 Booster Packs No Box NEW UNWEIGHED!", "booster-box"],
    ["36 Pokémon TCG Lost Origin Booster Packs W0 Display Box (Sealed)", "booster-box"],
    ["Pokemon TCG Pitch Black Elite Trainer Box NO BOX/ ALL SEALED", "etb"],
    ["Pokemon XY Breakpoint 3 Card Booster Gyarados Pack Art", "booster-pack"],
    ["Pokémon TCG Scarlet & Violet Destined Rivals 1 Booster Pack Coin + 3 Promos", "booster-pack"],
    ["Mint Sealed Pokemon TCG Ascended Heroes Booster Bundle - with Free Acylic Case", "booster-bundle-case"],
    ["Prismatic Evolutions Booster Bundle Sealed + Perspex Display Case Pokemon TCG", "booster-bundle-case"],
    ["Pokemon TCG Phantasmal Flames Booster Box New & Sealed + free case", "booster-box-case"],
    ["Destined Rivals Booster Box Scarlet & Violet - Pokemon Team Rocket in Acryl Case", "booster-box-case"],
    ["Pokemon - Scarlet & Violet 151 Elite Trainer Box ETB - Sealed- CASE INCLUDED", "etb-case"],
    ["Pokemon - Hidden Fates Elite Trainer Box ETB NEW Sealed From Fresh Case", "etb-case"],
    ["Pokémon TCG: Prismatic Evolutions Booster Bundle x1 (6packs)(Buy 10=Sealed Case)", "booster-bundle-case"],
    ["10 Pokemon Abyss Eye Booster Packs Japanese Pitch Black.", "jp-booster-pack"],
    ["Pokémon TCG 5 Mega Dream, Japanese Ascended Heroes Booster Packs", "jp-booster-pack"],
    ["Japanese Pokemon Card Booter Box (of 30 Packs)-Unopened-Cyber Judge-Last one!", "jp-booster-pack"],
    ["Pokemon Card Inferno X Box Booster M2 SEALED w/shrink Japanese", "jp-booster-pack"],
    ["【USA SELLER】SHRINK SEALED Pokemon Sv8 Super Electric Breaker Booster Bx Japanese", "jp-booster-pack"],
  ] as [string, TypeKey][])
    assert.ok(refused(t, type), `${type}: ${t}`);
});

test("kept: the right listings those rules came close to", () => {
  for (const [t, type] of [
    ["Pokemon Scarlet & Voilet / Violet EX / SV1V / Booster Box / SEALED / Japanese /", "jp-booster-box"],
    ["Pokémon 25th Anniversary Collection S8a Japanische Booster Box originalversiegelt", "jp-booster-box"],
    ["Pokemon Wild Force Booster box sv5k Display Sealed Japanese Raikou Cronoforze", "jp-booster-box"],
    ["2025 POKEMON SCARLET & VIOLET - HEAT WAVE ARENA SV9a (JAPANESE) - BOOSTER PACKS", "jp-booster-pack"],
    ["Pokemon Inferno X 2025 Booster Pack Japanese M2 1x", "jp-booster-pack"],
    ["Pokemon Card Game Scarlet & Violet High Class Pack Shiny Treasure ex Booster Box (Japanese)", "jp-booster-box"],
    ["Pokemon Card Game Scarlet & Violet Expansion Pack Stellar Miracle Booster Box Japanese", "jp-booster-box"],
    ["Pokemon Card 151 Booster Pack Japanese sv2a Box Fresh", "jp-booster-pack"],
    ["Pokémon - Booster Box de Paradigm Trigger (JPN)", "jp-booster-box"],
    ["Pokémon TCG Pokémon GO Pin Collection Box Squirtle Promo, Booster, Pin", "collection"],
    ["Crown Zenith Deluxe Pin Collection Sealed Pokemon", "collection"],
    ["Pokemon TCG 30th Celebration Poster Collection 3 Promos 3 Packs New Sealed", "collection"],
    ["Pokemon Scarlet & Violet Archaludon EX Box 4 Booster Packs & 3 Promos NEW SEALED", "collection"],
    ["Pokemon Go TCG Tins SNORLAX Promos Factory Sealed 2022", "tin"],
    ["Pokemon TCG Forbidden Light Build & Battle Box Sealed 4 Booster Packs + Promo", "build-battle"],
    ["Pokemon - Scarlet and Violet - Journey Together - Booster Box NO BOX TOPPER", "booster-box"],
    ["Pokemon Perfect Order (Nihil Zero) Booster Box 36 Packs English Sealed", "booster-box"],
    ["Pokemon Surging Sparks Booster Box Half Price Sealed", "booster-box"],
    ["Prismatic Evolutions 10 x Booster Bundle in Display Case - Sealed", "booster-bundle-case"],
    ["Pokemon Destined Rivals Booster Box Sealed Display Case, 6 Displays", "booster-box-case"],
    ["Pokémon Mega Evolution - Base Set Booster Box (36 Boosters) ONE PER PERSON ONLY", "booster-box"],
  ] as [string, TypeKey][])
    assert.ok(!refused(t, type), `${type}: ${t}`);
});

// 2026-12-22: about 100 price tables on Dex and MTG opened with a listing that was not the product (the peak study read every first eBay row).
test("eBay's own condition: used, opened or graded is never a sealed product, in any language; ungraded and unspecified stay", () => {
  for (const c of ["Graded", "Bewertet", "Valutata", "Gradée", "Gecategoriseerd", "Used", "Gebraucht", "Usato", "Tweedehands", "Open Box/Used", "Geöffnete Box/Gebraucht"]) assert.ok(notNewCondition(c), c);
  for (const c of [
    "New/Factory Sealed",
    "Neu/Fabrikversiegelt",
    "Sigillato/Nuovo",
    "Neuf/scellé en usine",
    "Nieuw/Verzegeld in fabriek",
    "Nuevo/Precintado de fábrica",
    "New without tags",
    "Unspecified",
    "Ungraded",
    "Nicht bewertet",
    "Non gradée",
    "Non gradata",
    "Niet gecategoriseerd",
    "Sin clasificar",
    "",
    null,
    undefined,
  ])
    assert.ok(!notNewCondition(c), String(c));
});

test("refused: opened or torn, loose packs sold as a box, several units, a shop display, a promo out of its box", () => {
  for (const [t, type] of [
    ["Pokemon 30th Celebration Knockout Collection Box Geöffnet!", "collection"],
    ["Pokémon TCG XY—Fates Collide Elite Trainer Box Englisch - Bilder/Riss beachten", "etb"],
    ["Pokemon Center Elite Trainer Box TCG 30th Anniversary Etb mit Riss", "pc-etb"],
    ["Sealed Scarlet & Violet Base Elite Trainer Box (Miraidon) ETB - Rip Underneath", "etb"],
    ["Pokémon Center Mega Evolution Pitch Black Elite Trainer Box (unopened/split seal", "pc-etb"],
    ["20 Pokemon Japanese 30th Celebration Packs M6a Equivalent To A Full Booster Box", "jp-booster-box"],
    ["Pokemon Destined Rivals 36 Booster Packs Same As Booster Box", "booster-box"],
    ["Pokemon TCG Evolving Skies Checklane Blister Set | 4 Packs | 2 Sets NEW & SEALED", "blister"],
    ["Pokemon Lucario ex Battle Deck, 2-fach sortiert", "deck"],
    ["Pokemon Kanto Friends Mini Tin, 5-fach sortiert", "tin"],
    ["Pokémon TCG Scarlet & Violet Booster Cards Set 50-360 PCS English Astral Radianc", "booster-pack"],
    ["Pokemon 2026 First Partner Illustration Collection Series 1 Promo GEN 4 Sinnoh", "collection"],
    ["Pokémon Hyperball Tin - Pokeball", "tin"],
    ["🇯🇵 Pokémon Booster Box Double Blaze Display SM10 Tag Team GX Sun & Moon", "booster-box"],
    ["Pokemon Destined Rivals Display Booster Box ENGLISCH SEALED in Acryl-Case OVP", "booster-box-case"],
    ["Pokémon Mega Evolution– Delta Reign Premium Checklane Blister sealed box 12packs", "blister"],
    ["Pokemon 3-Pack Blister + 1 Checklane Pack (4 Packs)- New Sealed-Chaos Rising TCG", "blister"],
    ["Pokémon Tcg Bundle - 9 Premium Checklane Promo’s. SWSH & S&V", "blister"],
    ["Pokémon TCG Scarlet & Violet Prismatic Evolutions Mini Tin 8er Pack EN", "tin"],
    ["Gengar (Prime) - 30th Classic Collection", "collection"],
    ["Pokemon 30th Celebration Rayquaza Classic Collection", "collection"],
    ["Pokemon Perfect Order: Tyrunt ETB Promo - Sealed", "etb"],
    ["Mega Evolution Pokémon Center Elite Trainer Box (Lucario + Gardevoir) Sealed", "pc-etb"],
  ] as [string, TypeKey][])
    assert.ok(refused(t, type), `${type}: ${t}`);
});

test("kept: what those rules came close to (the TCG Classic box, a checklane blister, a tin's packs, a Japanese box with its flag)", () => {
  for (const [t, type] of [
    ["Pokemon Trading Card Game Classic Collection", "collection"],
    ["Pokémon TCG Mega Evolution Pitch Black Blister Pack 1 Booster, 3 Promos, Coin", "blister"],
    ["Pokemon Surging Sparks 3 Pack Blister Quagsire Sealed", "blister"],
    ["Pokemon 151 Mini Tin Meowth Sealed 2 Booster Pack Pokemon", "tin"],
    ["🇯🇵 Pokémon Booster Box Double Blaze Display SM10 Tag Team GX Sun & Moon", "jp-booster-box"],
    ["30th anniversary pokemon center etb english", "pc-etb"],
    ["Pokémon TCG Mega Evolution Perfect Order Elite Trainer Box Unopened", "etb"],
  ] as [string, TypeKey][])
    assert.ok(!refused(t, type), `${type}: ${t}`);
});
