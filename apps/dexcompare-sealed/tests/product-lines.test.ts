// The product lines read by the maker's own list (lib/product-lines.ts), the single products shops name in two ways, and shops' misspellings
// (lib/title-spelling.ts). Every title is a real shop's, from the listings of 22 December 2026.
import { test } from "node:test";
import assert from "node:assert/strict";
import { SAME_PRODUCT_PAIRS } from "../src/lib/product-lines";
import { identify, isIdentity, TYPE_BY_KEY, type TypeKey } from "../src/lib/sealed-title";
import { SET_BY_CODE } from "../src/lib/sets";
import { fixSpelling } from "../src/lib/title-spelling";

function key(title: string): string {
  const id = identify(title, { strict: false });
  return isIdentity(id) ? id.groupKey : `REJECT:${id}`;
}

/** Every title is that product, or refused for that reason. */
function all(expected: string, titles: readonly string[]) {
  for (const t of titles) assert.equal(key(t), expected, t);
}

test("30th Celebration's mini tins: by either Pokémon on the lid, and Pikachu's two by day and by night", () => {
  all("tin|cel30|day-mini-pikachu", ["Pokemon TCG: 30th Celebration - Mini Tin - Vivillon", "Pokémon - 30th Celebration Mini Tin: Pikachu & Vivillion"]);
  all("tin|cel30|mini-night-pikachu", ["POKEMON 30TH CELEBRATION MINI TIN - Pikachu/Toxtricity"]);
  all("tin|cel30|espeon-mini", ["Pokemon - 2026 - 30th Celebration - Mini Tin - Day - Meowth & Espeon"]);
  // Alolan Meowth is beside Umbreon, Meowth beside Espeon.
  all("tin|cel30|mini-umbreon", ["Pokémon: 30th Celebration - Mini Tin: Night - Umbreon & Alolan Meowth"]);
  all("tin|cel30|mew-mini", ["Pokemon - 2026 - 30th Celebration - Mini Tin - Day - Mew & Executor"]);
  all("tin|cel30|lapras-mini", ["POKEMON 30th Celebration - Mini Tins - Lapras, Drifloon & Maushold"]);
  all("tin|cel30|mini-moltres", ["Pokemon - 2026 - 30th Celebration - Mini Tin - Day - Moltress"]);
  all("tin|cel30|mini-zapdos", ["Pokémon - 30th Celebration Mini Tin: Zapdos & Hisuian Zorua"]);
  // None named, or a Pikachu without its day or night: whichever the shop sends.
  all("tin|cel30|mini", ["30th Celebration Mini Tin Day", "Pokemon 30th Celebration Mini Tin 4PP", "30th Celebration Mini Tin (Arte Aleatória)", "POKEMON 30TH CELEBRATION MINI TIN - PIKACHU"]);
  // Sam's Club's pack of four is a product of its own; ten tins, or a display of them, are several.
  all("tin|cel30|4pack-mini", ["30th Celebration Mini Tin 4 Pack", "Pokémon 30th Celebration Mini Tin 4-Pack (Sam's Club)"]);
  all("REJECT:multiple", ["Pokémon TCG: 30th Celebration Mini Tins (10-Pack)", "Pokemon - 30th Celebration - Day - x5 Mini Tin Bundle", "HCO SEALED DISPLAY: Pokémon: 30th Anniversary Celebrations Mini Tins"]);
});

test("30th Celebration's two ex Tins: Greninja's by night, Sylveon's by day", () => {
  all("tin|cel30|ex-greninja", [
    "30th Celebration Greninja Tin",
    "Pokémon TCG: 30th Celebration - Tin - Night",
    "Pokémon 30th Celebration – Greninja ex Collector's Tin",
    // "Gift Bundle" at the price of one tin.
    "Pokemon TCG: 30th Celebration ex Tin Gift Bundle [Greninja ex]",
    "[English] Pokemon Mega Evolution 30th Celebration Greninja Ex Metal Tin",
  ]);
  all("tin|cel30|ex-sylveon", ["Pokémon TCG: 30th Celebration - Tin - Day", "Pokemon: 30th Celebration - Sylveon ex Tin [Vertical]"]);
  all("tin|cel30|ex-greninja-international", ["30th Celebration Tin [International Version] - Greninja"]);
  all("tin|cel30|ex", ["30th Celebration Tin", "POKEMON- 30TH CELEBRATION TIN (random tin art)", "Pokémon: 30th Celebration - Tin Box (2 varianten)"]);
  all("REJECT:multiple", ["Pokémon 30th Celebrations Greninja & Sylveon ex Tin COMBI"]);
});

test("30th Celebration's decks, blisters and collections", () => {
  // The two Battle Decks, each with two Pokémon: Espeon and Victini, Umbreon and Zeraora. A title with both sells either.
  all("deck|cel30|battle-espeon-ex", ["League Battle Deck: 30th Celebrations (Espeon)", "Pokemon -30th Celebrations - Battle Deck - Victini", "30th Celebration Espeon Battle Deck Celebraciones 30 Aniversario"]);
  all("deck|cel30|battle-ex-umbreon", ["Pokemon -30th Celebrations - Battle Deck - Zeraora"]);
  all("deck|cel30|battle", ["30th Celebration Battle Deck Espeon EX / Umbreon Ex", "Baraja Combate 30th Celebration Battle Deck - Ingles", "Pokémon: 30th Celebration Battle Deck - CHOOSE ONE"]);
  // Japan's own set of both decks, titled in English.
  all("REJECT:foreign", ["30th CELEBRATION Premium Deck Set Espeon & Umbreon"]);

  // The two-pack blister has an Eevee; the three-pack ones are the Tech Sticker Collections.
  all("blister|cel30|2pack", [
    "30th Celebration Eevee 2-Pack Blister",
    "Pokémon - 30th Celebration 2-Pack Blister Evoli - EN",
    "Pokemon TCG – 30th Celebration Checklane Blister – Eevee",
    "Pokemon - 30th Celebrations - 2er Pack Blister – Englisch (EN)",
  ]);
  all("collection|cel30|alolan-exeggutor-sticker-tech", ["30th Celebration 3-Pack Blister Exeggutor", "Pokemon 30th Celebration Tech Sticker Collection Aloan Exeggutor (EN)"]);
  all("collection|cel30|lucario-sticker-tech", ["30th Celebration 3-Pack Blister Lucario"]);
  all("collection|cel30|sticker-tech", ["Pokemon: 30th Celebration Tech Stickers Box", "30th Celebration Tech Sticker Collection [Lucario] [Alolan Exeggutor]"]);

  all("collection|cel30|ex", ["30th Celebration Sylveon/Greninja ex Boxes", "Pokémon 30th Anniversary Ex Box Collection (Al azar) – 🇬🇧"]);
  all("collection|cel30|ex-greninja", ["POKEMON 30TH CELEBRATION GENINJA EX BOX", "Pokémon 30th Anniversary Box Variante B Greninja English"]);
  all("collection|cel30|ex-sylveon", ["Pokemon 30th Celebration sylvion Ex Box"]);
  all("collection|cel30|figure", ["Pokémon 30th Celebration Mew/ Mewtwo Figure Collection", "Mew y Mewtwo Figure Collection 30th Celebration | POKÉMON | Inglés"]);
  all("collection|cel30|figure-mew", ["30th Celebration - Figure Collection: Mew  - Inglés (PREVENTA)"]);
  all("collection|cel30|binder", ["30th Celebration Binder Collection (One Per Person Per Day)"]);
  all("collection|cel30|knock-out", ["Pokemon 30th Celebration Eevee Knockout Collection Box"]);
  all("collection|cel30|poster", ["Pokemon TCG: 30th Celebration - Premium Poster Collection - Legendary Birds"]);

  // Which of them? Three loose packs, and a promo card out of one, are none.
  all("REJECT:vague", ["ME - Pokémon 30th Celebration - Box Set", "Pokemon - 30th Celebration Booster Blister - English"]);
  all("REJECT:multiple", ["Pokemon TCG 30th Celebration Booster Pack Lot - 3 Packs - 30 Cards"]);
  all("REJECT:not-sealed", ["Pokémon TCG: Ditto (MEP 106) - 30th Celebration Premium Collection Promo"]);
});

test("a 30th Celebration title with a word the list doesn't know keeps a page of its own", () => {
  assert.equal(key("30th Celebration Charizard Collector’s Figure Box"), "collection|cel30|charizard-collector-figure");
  assert.equal(key("Pokemon TCG 30th Celebration EX Tin - Small [Assortment]"), "tin|cel30|ex-small");
});

test("the products sold for Black Bolt and White Flare at once, whichever set a shop files them under", () => {
  all("collection|-|heavy-hitters-unova", ["Pokémon TCG: Unova Heavy Hitters Ultra-Premium Collection", "Unova Black Bolt & White Flare Heavy Hitter Premium Collection"]);
  all("collection|-|illustration-unova-victini", ["Victini illustration Collection", "Black Bolt & White Flare – Victini Illustration Collection"]);
  all("collection|-|poster-unova", ["Pokemon: Black Blot & White Flare - Poster Collection", "Pokémon TCG: Unova Poster Collection (Snivy, Tepig, Oshawott)"]);
  all("tin|-|mini-unova", ["Black Bolt White Flare Mini Tins", "Pokemon TCG: S&V10.5 Unova Mini Tin"]);
  all("tin|-|eelektross-galvantula-mini-unova", ["Unova Mini Tin [Elektross & Galvantula]"]);
  all("tin|-|excadrill-krookodile-mini-unova", ["Unova Mini Tin Krookodile and Excadrill", "Pokemon TCG: Black Bolt & White Flare - Unova Mini Tin - Krookodile & Drilbur"]);
  // The Binder Collections are two products, one for each set.
  assert.notEqual(key("Black Bolt: Binder Collection"), key("Pokémon White Flare: Binder Collection"));
});

test("the Lumiose City mini tins, by either Pokémon on the lid", () => {
  all("tin|-|city-gallade-goomy-lumiose-mini", ["Pokemon TCG: Mega Evolution - Lumiose City Mini Tin (Gallade and Gloomy)"]);
  all("tin|-|budew-city-feraligatr-lumiose-mini", ["Pokemon - Mega Evolution - Lumiose City - Mini Tin - Feraligatr & Smoliv"]);
  all("tin|-|city-lumiose-mini", ["Luminose City - Mini Tins"]);
});

test("the World Championships Decks: by the player, the deck's name or its main Pokémon, with the year", () => {
  all("deck|-|2022-andre-championship-chiasson-mew-shape-world", ["2022 World Championships Deck (The Shape of Mew - Andre Chiasson)"]);
  all("deck|-|2022-again-championship-cheryl-lashmet-sebastian-world", ["2022 World Championship Deck - Cherryl Again"]);
  // Rikuto Ohashi's, whose first name this shop gives as Sebastian Lashmet's.
  all("deck|-|2022-championship-ice-ohashi-palkia-rider-rikuto-world", ["Pokémon - 2022 World Championship Sebastian Rikuto Ohashi’s “Ice Rider Palkia” Deck"]);
  all("deck|-|2023-championship-kyogre-lost-shao-tong-world-yen", ["Pokemon TCG: 2023 World Championships Deck - Yen"]);
  all("deck|-|2024-championship-evan-pavelski-regidrago-vstar-world", ["Pokemon - World Championship 2024 Deck - Evan Pavel - Regidrago Vstar - Englisch"]);
  all("deck|-|2024-championship-don-jesse-parker-world", ["2024 World Championship Deck: Jesse Parker (The 'Don) - World Championship Decks (WCD)"]);
  all("deck|-|2025-championship-okita-world-yuya", ["Pokemon World Championship Decks 2025 Yuya Okita P Raging Bolt (Junior Champion)"]);
  all("deck|-|2025-bomb-championship-cruz-galindo-jose-pult-resendiz-world", ["Pokemon World Championship Deck 2025 - Dragapult ex"]);
  all("deck|-|2025-championship-devo-flutter-gardevoir-mckay-riley-world", ["POKEMON WORLD CHAMPIONSHIPS DECK 2025 - Riley McKay - KSI's Gardevoir", "Riley McKay - 2025 World Championship Deck"]);
  all("deck|-|2025-championship-world", ["2025 Pokemon World Championship Decks (4 types)", "Pokemon - World Championship Deck Anaheim 2025"]);
  // Tong Shao Yen's deck under Tord Reklev's name: neither of the two.
  const both = key("2023 World Championship Deck (Lost Box Kyogre - Tord Reklev)");
  assert.match(both, /^deck\|-\|2023-/);
  assert.notEqual(both, key("Pokemon TCG: 2023 World Championships Deck - Yen"));
  assert.notEqual(both, "deck|-|2023-championship-elegance-psychic-reklev-tord-world");
  // The four of a year together, and a single card out of one.
  all("REJECT:multiple", ["POKEMON 2025 WORLD CHAMPIONSHIP DECK SET", "Pokémon World Championships Deck 2024 - Ensemble de 4 (English)", "Pokemon 2023 World Championship Deck (4 Count) (SALE!)"]);
  all("REJECT:not-sealed", ["Gardevoir ex - 2025 (Riley McKay) - World Championship Decks", "Holon's Castform - WCD 2007 (World Championship Deck) [WCD07-HP 44]"]);
});

test("one product under two wordings is one page", () => {
  const same: [string, string][] = [
    ["Pokémon GO Battle Deck Melmetal Englisch", "Pokemon Go V Battle Theme Decks Melmetal"],
    ["Rocket's Mewtwo ex League Battle Deck", "(Team Rocket's Mewtwo) League Battle Deck"],
    ["Pokémon - Greninja Ex League Battle Deck", "Mega Greninja League Battle Deck"],
    ["Ascended Heroes 2-Pack Blister [Erika]", "Pokemon Ascended Heroes Collection Erika"],
    ["Ascended Heroes Two pack Blister  - Larry's Komala", "Ascended Heroes 2-Pack Blister [Larry]"],
    ["Ascended Heroes: Lucario Premium Poster Collection", "Pokemon TCG: Ascended Heroes - Mega Lucario Premium Poster Collection"],
    ["Mega Zygarde premium box", "Mega Zygarde ex Premium Collection"],
    ["POKEMON TEAM ROCKET TIN - PERSIAN", "Pokémon Team Rocket's Persian ex Tin"],
    ["Delta Reign Delphox Blister Pack", "Delta Reign Premium Checklane Blister Delphox"],
    ["2 Pack Blister (oddish, Gloom & Vileplume)", "Enhanced 2 Pack Blister - Oddish, Gloom e Vileplume"],
    ["Pokémon Mega Zeraora ex Tin Box Englisch", "Pokémon TCG: Mega Forces Tin - Mega Zeraora ex"],
    ["3d Mega Forces Tin ( Mega Dragonite ex )", "Mega Forces Mega Dragonite ex Tin"],
    ["Pokémon 3D Mega Forces Tin", "Pokémon Mega Forces Tin"],
  ];
  for (const [a, b] of same) {
    assert.match(key(a), /^(?!REJECT)/, a);
    assert.equal(key(a), key(b), `${a} / ${b}`);
  }
  // The same word is another product here: Celebrations' Prime Collection is not Dragapult's.
  assert.notEqual(key("Celebrations Prime Collection"), key("Celebrations Dragapult Prime Collection"));
});

test("Champion's Path's Pin Collections: one for each gym, with or without the word gym, the wave or the card", () => {
  all("collection|swsh35|hammerlocke-pin", [
    "Champion's Path Pin Collection [Hammerlocke Gym]",
    "Champion's Path Pin Collection 2 - Hammerlocke",
    "Pokemon Champions Path Pin Collection Hammerlocke Gym Duraludon Englisch",
  ]);
  all("collection|swsh35|hulbury-pin", [
    "Pokémon TCG: Champion's Path Pin Collection #1 - Hulbury",
    "Champion's Path Pin Collection #1 - Hulbury Gym Pin Collection",
    "Champion's Path - Drednaw Hulbury Gym Pin Collection (ENG)",
  ]);
  all("collection|swsh35|pin-turffield", ["Pokemon - Pin Box Turfield Gym - Sword and Shield Champion's Path", "Pokemon TCG Champions Path TurfField Gym Pin Collection"]);
  all("collection|swsh35|pin-side-stow", ["Special Pin Box Stow-On-Side Gym - Sword and Shield Champion's Path", "Champion's Path Special Pin Collection [Stow-on-Side]"]);
  // Several gyms, or none: whichever the shop sends, which is no gym's page.
  for (const title of [
    "Pokemon TCG: Champions Path Pin Collection Turffield Gym And Nulbury Gym",
    "Pokemon TCG Champion's Path: Pin Collection Box - Ballonlea/Spikemuth/Hammerlocke",
    "Pokemon TCG: Champions Path Pin Collection",
  ]) {
    assert.doesNotMatch(key(title), /\|(?:(?:hulbury|ballonlea|hammerlocke|motostoke|circhester)-pin|pin-(?:turffield|spikemuth|side-stow))$/, title);
  }
});

test("every tin is some shop's collector's tin; the Collector Chest is not a tin", () => {
  all("tin|sm115|gx-raichu", ["Hidden Fates Tin [Raichu GX]", "Hidden Fates - Collector's Tin (Raichu GX)"]);
  all("tin|-|kanto-mewtwo-mini-power", ["Kanto Power Mini Tin [Mewtwo]", "Kanto Power - Mini Collector's Tin (Mewtwo)"]);
  all("tin|-|eevee-gx-snorlax-tag-team", ["TAG TEAM Tin [Eevee & Snorlax GX]", "Collector's Tag Team Tin (Eevee & Snorlax GX)"]);
  all("tin|-|triple-whammy", ["Pokemon TCG: Triple Whammy Tin - Assorted", "Triple Whammy Collector Tin (Assorted) | Pokemon TCG"]);
  all("collection|-|2025-chest-collector-fall", ["Collector Chest (Fall 2025)", "Pokémon TCG: Collector Tin Chest - Fall 2025"]);
  all("collection|cel25|chest-collector", ["Celebrations - Collector Chest", "Pokemon TCG 2021 Celebrations Collectors Chest", "Celebrations - Collector Chest - Lunch Box"]);
});

test("the German \"und\" says nothing of which product it is", () => {
  all("tin|swsh12pt5|charizard-leon-mini", ["Crown Zenith Mini Tin [Leon & Charizard]", "Pokémon Crown Zenith Mini-Tin Leon und Charizard EN"]);
  all("tin|pgo|pikachu", ["Pokémon Pokemon GO Tin Pikachu Englisch NEU Und OVP"]);
  all("tin|sv4pt5|ex-iron-treads", ["Pokémon Paldean-Fates Tin-Box 2024 Iron Treads ex Englisch Neu und OVP"]);
});

test("Shining Fates' Premium Collections and the Galarian birds' blister, by any of their names", () => {
  all("collection|swsh45|crobat-shiny-vmax", ["Shining Fates Premium Collection [Shiny Crobat]", "Pokemon - Shining Fates - Premium Collection - Crobat V", "Pokemon Shining Fates Shiny Crobat VMAX Premium Collection Box"]);
  all("collection|swsh45|dragapult-shiny-vmax", ["Shining Fates Premium Collection [Shiny Dragapult]", "Pokemon SWSH Shining Fates Premium Collection - Dragapult"]);
  all("blister|-|2pack-articuno-enhanced-galarian-moltres-zapdos", [
    "Enhanced 2-Pack Blister (Galarian Articuno, Galarian Zapdos, & Galarian Moltres)",
    "Pokemon Galarian Birds - Enhanced 2-Pack Blister (Englisch)",
    "Pokemon - Galarian Articuno/Zapdos/Moltres 2-Pack",
  ]);
});

test("SAME_PRODUCT leads to a page that stays, of a type and a set we have", () => {
  for (const [from, to] of SAME_PRODUCT_PAIRS) {
    assert.ok(!SAME_PRODUCT_PAIRS.has(to), `${from} leads to ${to}, which leads on`);
    for (const k of [from, to]) {
      const [type, set, signature, ...rest] = k.split("|");
      assert.equal(rest.length, 0, k);
      assert.ok(TYPE_BY_KEY.has(type as TypeKey), k);
      assert.ok(set === "-" || SET_BY_CODE.has(set), k);
      // Signatures are written as the title rules write them: sorted words, each once.
      assert.equal(signature, [...new Set(signature.split("-"))].sort().join("-"), k);
    }
  }
});

test("shops' misspellings are put right, in the shop's own capitals", () => {
  assert.equal(fixSpelling("POKEMON 30TH CELEBRATION GENINJA EX BOX"), "POKEMON 30TH CELEBRATION GRENINJA EX BOX");
  assert.equal(fixSpelling("Pokemon 30th Celebration sylvion Ex Box"), "Pokemon 30th Celebration sylveon Ex Box");
  assert.equal(fixSpelling("Pokemon: Black Blot & White Flare - Poster Collection"), "Pokemon: Black Bolt & White Flare - Poster Collection");
  all("tin|-|ex-gengar-mega-moonlit", ["Pokemon TCG Mega Moonlight Tin - Mega Gengar ex", "Pokemon - Mega Moonlite Tin - Mega Gengar ex"]);
  all("collection|-|cynthia-ex-garchomp", ["Pokemon TCG: Cynthias Garchomp ex Premium Collection", "Pokémon Ex Box Premium Collection - Cyntia's Garchomp"]);
  all("tin|me2pt5|cramorant-mini-zorua", ["Mega Evolution: Ascended Heroes - Mini Tin (Zorua & Chramorant)"]);
  all("sv5|etb", ["Pokémon Scarlet & Violet Temporal Forces Elite Trainner Box Walking Wake ex"]);
  // Eevee in German and French is a word, not a mistake.
  assert.equal(fixSpelling("Pokémon - 30th Celebration 2-Pack Blister Evoli - EN"), "Pokémon - 30th Celebration 2-Pack Blister Evoli - EN");
});
