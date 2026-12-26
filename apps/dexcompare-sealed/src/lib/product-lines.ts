// Product lines read by the maker's own list: 30th Celebration's tins, decks, blisters and collections, the Black Bolt & White Flare
// products sold for both sets at once, the Lumiose City mini tins and the World Championships Decks. Then, at the end, the single products
// that shops name in two ways (SAME_PRODUCT).
//
// Any other collection, tin, deck or blister is identified by the words left in its title (signatureTokens in lib/sealed-title.ts),
// which holds while shops use the same words. For these they didn't: on 22 December 2026 the 35 or so products of 30th Celebration
// sat on 237 pages, 173 of them with one or two shops. "ex Tin [Greninja ex]", "Tin - Night", "Greninja ex Collector's Tin" and "Tin
// Greninja (1 Foil Promo Card, 4 Booster Packs)" were four pages of one tin, each missing the others' prices. So a title that names
// one of a line's products is that product, whatever else it says. One that names none ("Mini Tin (Random)", "ex Box") is the line's
// own page, as before, and only when it says nothing else: a product we don't know yet keeps a page of its own.
//
// The signatures are the ones each product's biggest page already had, so those pages keep their address and the small ones join them.

import type { TypeKey } from "./sealed-title";

/** A line's product: what the key is made of. `set` is null for the lines sold under no set, or under two. */
export interface LineProduct {
  type: TypeKey;
  set: string | null;
  signature: string;
}

interface Named {
  signature: string;
  is: RegExp;
}

// "Set", "Bundle", "COMBI", "both": several at once, unless the title names exactly one of them ("ex Tin Gift Bundle [Greninja ex]"
// is one tin at the price of one). "Box Set" is what some shops call any box, and is gone by then.
const SEVERAL = /\b(?:sets?|bundles?|combi|combo|both|pairs?|duo|lot|displays?)\b/;

// The ten mini tins by the Pokemon on the lid. Shops that leave it out name the one beside it ("Mini Tin - Vivillon").
const MINI_TINS: Named[] = [
  { signature: "mew-mini", is: /\bmew\b/ },
  { signature: "espeon-mini", is: /\bespeon\b/ },
  { signature: "mini-moltres", is: /\bmoltres\b/ },
  { signature: "lapras-mini", is: /\blapras\b/ },
  { signature: "mewtwo-mini", is: /\bmewtwo\b/ },
  { signature: "greninja-mini", is: /\bgreninja\b/ },
  { signature: "mini-umbreon", is: /\bumbreon\b/ },
  { signature: "mini-zapdos", is: /\bzapdos\b/ },
  // Pikachu is on two: with Vivillon by day, with Toxtricity by night.
  { signature: "day-mini-pikachu", is: /\bpikachu\b(?=.*\b(?:day|vivillon)\b)|\b(?:day|vivillon)\b(?=.*\bpikachu\b)/ },
  { signature: "mini-night-pikachu", is: /\bpikachu\b(?=.*\b(?:night|toxtricity)\b)|\b(?:night|toxtricity)\b(?=.*\bpikachu\b)/ },
];
const MINI_TINS_BESIDE: Named[] = [
  { signature: "mew-mini", is: /\bexeggutor\b/ },
  { signature: "espeon-mini", is: /(?<!\balolan\s*)\bmeowth\b/ },
  { signature: "mini-moltres", is: /\barticuno\b/ },
  { signature: "lapras-mini", is: /\b(?:drifloon|maushold)\b/ },
  { signature: "mewtwo-mini", is: /\bscraggy\b/ },
  { signature: "greninja-mini", is: /\billumise\b/ },
  { signature: "mini-umbreon", is: /\balolan\s*meowth\b/ },
  { signature: "mini-zapdos", is: /\bzorua\b/ },
  { signature: "day-mini-pikachu", is: /\bvivillon\b/ },
  { signature: "mini-night-pikachu", is: /\btoxtricity\b/ },
];
// The two ex Tins, sold by day and by night. Shops that say neither "ex" nor "mini" ask the ex Tin's price.
const EX_TINS: Named[] = [
  { signature: "ex-greninja", is: /\b(?:greninja|night)\b/ },
  { signature: "ex-sylveon", is: /\b(?:sylveon|day)\b/ },
];
const EX_TINS_INTERNATIONAL: Named[] = [
  { signature: "ex-greninja-international", is: EX_TINS[0].is },
  { signature: "ex-international-sylveon", is: EX_TINS[1].is },
];
const EX_BOXES: Named[] = [
  { signature: "ex-greninja", is: /\bgreninja\b/ },
  { signature: "ex-sylveon", is: /\bsylveon\b/ },
];
const BATTLE_DECKS: Named[] = [
  { signature: "battle-espeon-ex", is: /\b(?:espeon|victini)\b/ },
  { signature: "battle-ex-umbreon", is: /\b(?:umbreon|zeraora)\b/ },
];
const FIGURES: Named[] = [
  { signature: "figure-mew", is: /\bmew\b/ },
  { signature: "figure-mewtwo", is: /\bmewtwo\b/ },
];
const TECH_STICKERS: Named[] = [
  { signature: "lucario-sticker-tech", is: /\blucario\b/ },
  { signature: "alolan-exeggutor-sticker-tech", is: /\b(?:exeggutor|alolan)\b/ },
];
// The collections there is only one of.
const COLLECTIONS: Named[] = [
  { signature: "poster", is: /\bposter\b/ },
  { signature: "binder", is: /\bbinder\b/ },
  { signature: "ditto", is: /\bditto\b/ },
  { signature: "classic", is: /\bclassic\b/ },
  { signature: "knock-out", is: /\bknock\s*out\b/ },
];

// Every word that tells these products apart, and the ones they are described with. Anything else in the title of an unnamed one is a
// product we don't know.
const LINE_WORDS = new Set(
  (
    "ex mini day night international battle league figure tech sticker 2pack mega " +
    "mew mewtwo greninja sylveon espeon umbreon victini zeraora lucario alolan exeggutor eevee evoli pikachu vivillon toxtricity " +
    "illumise hisuian zorua articuno moltres lapras zapdos drifloon maushold scraggy meowth"
  ).split(" "),
);

/** "Box Set" is any box to some shops, and "Per-Person Per-Day" is no Day tin. */
function lineText(title: string): string {
  return title
    .toLowerCase()
    .replace(/\bbox\s*sets?\b/g, " box ")
    .replace(/\bper[\s-]*(?:person|customer|client|household|order|day)\b/g, " ");
}

/**
 * The product a 30th Celebration title names, "multiple" for several at once, "foreign" for the Japanese Premium Deck Set, or null
 * when it names none of them.
 */
function celebration30(s: string, type: TypeKey, words: readonly string[]): LineProduct | "multiple" | "foreign" | null {
  const nothingElse = words.every((w) => LINE_WORDS.has(w));
  const product = (signature: string, as: TypeKey = type): LineProduct => ({ type: as, set: "cel30", signature });

  /** The one named, or the line's own page. */
  const oneOf = (named: Named[], unnamed: string, as: TypeKey = type): LineProduct | "multiple" | null => {
    const hits = named.filter((n) => n.is.test(s));
    if (hits.length === 1) return product(hits[0].signature, as);
    if (SEVERAL.test(s)) return "multiple";
    return nothingElse ? product(unnamed, as) : null;
  };

  if (type === "tin") {
    if (/\bmini\b/.test(s)) {
      // A mini tin holds two packs: "Mini Tin (10-Pack)" is ten tins, and "x5" is five.
      if (/\b(?:9|[1-9]\d)\s*-?\s*packs?\b|\bx\s*(?:[2-9]|[1-9]\d)\b|\bdisplay\b/.test(s)) return "multiple";
      return oneOf(MINI_TINS.some((n) => n.is.test(s)) ? MINI_TINS : MINI_TINS_BESIDE, "mini");
    }
    return /\binternational\b/.test(s) ? oneOf(EX_TINS_INTERNATIONAL, "ex-international") : oneOf(EX_TINS, "ex");
  }
  if (type === "deck") {
    // Japan's own set of both decks (US$130 to $290, titled in English), not two Battle Decks.
    if (/\b(?:premium|deluxe)\s*deck\b/.test(s)) return "foreign";
    return oneOf(BATTLE_DECKS, "battle");
  }
  if (/\btech\b|\bstickers?\b/.test(s)) return oneOf(TECH_STICKERS, "sticker-tech", "collection");
  if (type === "blister") {
    if (/\bpack\s*lot\b/.test(s)) return "multiple";
    // The Tech Sticker Collection is a three-pack blister, so a shop names it "3-Pack Blister Lucario".
    if (TECH_STICKERS.some((n) => n.is.test(s))) return oneOf(TECH_STICKERS, "sticker-tech", "collection");
    // The other blister holds two packs and an Eevee.
    if (words.includes("2pack") || /\b(?:eevee|evoli)\b/.test(s)) return product("2pack");
    // "3 Pack Blister - Randomly Selected Type": either Tech Sticker Collection.
    return nothingElse && /\b(?:3|three)\s*-?\s*(?:booster\s*)?packs?\b|\b3er\b/.test(s) ? product("sticker-tech", "collection") : null;
  }
  if (type === "collection") {
    // The Pokemon Day 2026 Collection says "30th Anniversary" too, and is sold under no set.
    if (/\bpokemon\s*day\b/.test(s)) return { type, set: null, signature: "2026-day" };
    const single = COLLECTIONS.filter((n) => n.is.test(s));
    if (single.length) return single.length === 1 ? product(single[0].signature) : "multiple";
    if (/\bfigures?\b/.test(s)) return oneOf(FIGURES, "figure");
    if (/\bex\b/.test(s) || EX_BOXES.some((n) => n.is.test(s))) return oneOf(EX_BOXES, "ex");
  }
  return null;
}

// Black Bolt and White Flare came out on one day, and these are one product for both: its packs are from either. Shops file it under
// Black Bolt, White Flare, both or "Unova", which made up to four pages of each. (The Binder and Tech Sticker Collections are sold once
// for each set, so they are not here; nor is Celebrations' Unova mini tin, or the First Partner Pack.)
const UNOVA_MINI_TINS: Named[] = [
  { signature: "excadrill-krookodile-mini-unova", is: /\b(?:krookodile|excadrill)\b/ },
  { signature: "emolga-mini-unova-volcarona", is: /\b(?:volcarona|emolga)\b/ },
  { signature: "chandelure-mini-unova-zorua", is: /\b(?:chandelure|zorua)\b/ },
  { signature: "amoonguss-garbodor-mini-unova", is: /\b(?:garbodor|amoonguss)\b/ },
  { signature: "alomomola-axew-mini-unova", is: /\b(?:alomomola|axew)\b/ },
  { signature: "klinklang-mienshao-mini-unova", is: /\b(?:mienshao|klinklang)\b/ },
  { signature: "eelektross-galvantula-mini-unova", is: /\b(?:eelektross|galvantula)\b/ },
  { signature: "lilligant-mini-unova-whimsicott", is: /\b(?:lilligant|whimsicott)\b/ },
];
const UNOVA_COLLECTIONS: Named[] = [
  { signature: "heavy-hitters-unova", is: /\bheavy\s*hitters?\b/ },
  { signature: "illustration-unova-victini", is: /\bvictini\b/ },
  { signature: "poster-unova", is: /\bposter\b/ },
];

function unova(s: string, type: TypeKey): LineProduct | null {
  if (type === "tin" && /\bmini\b/.test(s)) {
    const hits = UNOVA_MINI_TINS.filter((n) => n.is.test(s));
    return hits.length > 1 ? null : { type, set: null, signature: hits[0]?.signature ?? "mini-unova" };
  }
  if (type !== "collection" && type !== "upc") return null;
  const hit = UNOVA_COLLECTIONS.filter((n) => n.is.test(s));
  return hit.length === 1 ? { type: "collection", set: null, signature: hit[0].signature } : null;
}

// The Lumiose City mini tins, by either Pokemon on the lid.
const LUMIOSE_MINI_TINS: Named[] = [
  { signature: "city-gallade-goomy-lumiose-mini", is: /\b(?:gallade|goomy)\b/ },
  { signature: "city-lumiose-meganium-meowstic-mini", is: /\b(?:meganium|meowstic)\b/ },
  { signature: "budew-city-feraligatr-lumiose-mini", is: /\b(?:feraligatr|budew)\b/ },
  { signature: "city-litleo-lumiose-mini-salamence", is: /\b(?:salamence|litleo)\b/ },
  { signature: "city-emboar-inkay-lumiose-mini", is: /\b(?:emboar|inkay)\b/ },
];

// Champion's Path's Pin Collections, one for each gym's badge. Shops add "Gym", the number of the wave ("Pin Collection #1") or the
// Pokemon on the promo card ("Hulbury Gym Drednaw"), which made two or three pages of each.
const CHAMPIONS_PATH_PINS: Named[] = [
  { signature: "pin-turffield", is: /\btur+f+ield\b/ },
  { signature: "hulbury-pin", is: /\b[hn]ulbury\b/ },
  { signature: "motostoke-pin", is: /\bmotostoke\b/ },
  { signature: "pin-side-stow", is: /\bstow\b/ },
  { signature: "circhester-pin", is: /\bcirchester\b/ },
  { signature: "ballonlea-pin", is: /\bballonlea\b/ },
  { signature: "hammerlocke-pin", is: /\bhammerlocke?\b/ },
  { signature: "pin-spikemuth", is: /\bspikemuth\b/ },
];

// The World Championships Decks by year, four of each: a shop writes its player, its deck's name, its main Pokemon or all of them.
// ("KSI's Gardevoir" was the first name of Riley McKay's Flutter Devo Gardevoir: Bulbapedia, "KSI's Gardevoir (TCG)". Five shops sell
// a "Tord Reklev - Lost Box Kyogre", which is two of 2023's: it names both, so it is neither.)
const WORLDS_DECKS: Record<string, Named[]> = {
  "2022": [
    { signature: "2022-championship-ice-ohashi-palkia-rider-rikuto-world", is: /\brikuto\b|\bohashi\b|\bice\s*rider\b/ },
    { signature: "2022-again-championship-cheryl-lashmet-sebastian-world", is: /\bsebastian\b(?!\s*rikuto)|\blashmet\b|\bcherr?yl\b/ },
    { signature: "2022-adp-championship-ondrej-skubal-world", is: /\bondrej\b|\bskubal\b|\badp\b/ },
    { signature: "2022-andre-championship-chiasson-mew-shape-world", is: /\bandre\b|\bchiasson\b|\bshape\s*of\s*mew\b/ },
  ],
  "2023": [
    { signature: "2023-championship-kyogre-lost-shao-tong-world-yen", is: /\byen\b|\bkyogre\b/ },
    { signature: "2023-championship-elegance-psychic-reklev-tord-world", is: /\breklev\b|\bp(?:sy|ys)chic\s*elegance\b/ },
    { signature: "2023-championship-kelley-mew-revenge-vance-world", is: /\bkelley\b|\bmew'?s?\s*revenge\b/ },
    { signature: "2023-championship-colorless-fernandez-gabriel-lugia-world", is: /\bfernandez\b|\bcolou?rless\s*lugia\b/ },
  ],
  "2024": [
    { signature: "2024-championship-don-jesse-parker-world", is: /\bjesse\s*parker\b|\bthe\s*'?\s*don\b/ },
    { signature: "2024-championship-cifuentes-crushing-fernando-thorn-world", is: /\bfernando\b|\bcifuentes\b|\bcrushing\s*thorn\b/ },
    { signature: "2024-ancient-championship-ota-sakuya-toolbox-world", is: /\bsakuya\b|\bancient\s*toolbox\b/ },
    { signature: "2024-championship-evan-pavelski-regidrago-vstar-world", is: /\bevan\b|\bpavelski\b|\bregidrago\b/ },
  ],
  "2025": [
    { signature: "2025-bomb-championship-cruz-galindo-jose-pult-resendiz-world", is: /\bjose\b|\bgalindo\b|\bpult\s*bomb\b|\bdragapult\b/ },
    { signature: "2025-championship-fu-guan-joltdengo-liao-world", is: /\bliao\b|\bjoltdengo\b|\bgholdengo\b/ },
    { signature: "2025-championship-devo-flutter-gardevoir-mckay-riley-world", is: /\briley\b|\bmckay\b|\bflutter\s*devo\b|\bgardevoir\b/ },
    { signature: "2025-championship-okita-world-yuya", is: /\bokita\b|\byuya\b|\braging\s*bolt\b/ },
  ],
};
// What a title that names none of the four may say beside the year, the host city included: the shop sends any of them.
const WORLDS_WORDS = new Set("championship world london yokohama honolulu anaheim types options multiple variantes accessories replica".split(" "));

function worldsDeck(s: string, words: readonly string[]): LineProduct | "multiple" | null {
  const year = Object.keys(WORLDS_DECKS).filter((y) => s.includes(y));
  if (year.length !== 1) return null;
  const hits = WORLDS_DECKS[year[0]].filter((n) => n.is.test(s));
  if (hits.length === 1) return { type: "deck", set: null, signature: hits[0].signature };
  if (!/\bworld\b/.test(s)) return null;
  // The four at once: "Deck Set", "Bundle", "(4 Count)", "Ensemble de 4", "All Four Decks" (CA$65 to $120, a deck is CA$30).
  if (/\b(?:set|bundle|ensemble|all\s*four|4\s*count)\b/.test(s)) return "multiple";
  return words.every((w) => w === year[0] || WORLDS_WORDS.has(w)) ? { type: "deck", set: null, signature: `${year[0]}-championship-world` } : null;
}

/**
 * The product of one of those lines a title names, why it is none ("multiple", "foreign"), or null when it is no line's or none we
 * know: the title's own words then say which product it is. `title` is the normalised title, `words` its signature words.
 */
export function lineProduct(title: string, type: TypeKey, set: string | null, words: readonly string[]): LineProduct | "multiple" | "foreign" | null {
  const s = lineText(title);
  // "30th Celebration Mini Tin 4-Pack (Sam's Club)": a retailer's own pack of tins is none of the line's.
  if (type === "tin" && words.some((w) => /^[3-8]pack$/.test(w))) return null;
  if (set === "cel30") return celebration30(s, type, words);
  if (set === "zsv10pt5" || set === "rsv10pt5" || (!set && words.includes("unova") && !/\bfirst\s*partner\b/.test(s))) return unova(s, type);
  if (type === "tin" && /\blumiose\b/.test(s) && /\bmini\b/.test(s)) {
    const hits = LUMIOSE_MINI_TINS.filter((n) => n.is.test(s));
    return hits.length === 1 ? { type, set: null, signature: hits[0].signature } : null;
  }
  if (type === "collection" && set === "swsh35" && words.includes("pin")) {
    const hits = CHAMPIONS_PATH_PINS.filter((n) => n.is.test(s));
    return hits.length === 1 ? { type, set, signature: hits[0].signature } : null;
  }
  return type === "deck" && /\bchampionships?\b/.test(s) ? worldsDeck(s, words) : null;
}

// One product under two wordings: pages that a word only some shops use, or a set only some name, had kept apart. A list and not a rule,
// because the same word is another product elsewhere: "Charizard ex" has a Special and a Premium Collection, and Celebrations' "Prime
// Collection" is not its "Dragapult Prime" one. Every title of each pair was read and their prices compared (22 December 2026).
const SAME_PRODUCT = new Map<string, string>([
  // Celebrations and Pokemon GO have one of each.
  ["collection|cel25|deluxe-lv-pin-zacian", "collection|cel25|deluxe-pin"],
  ["collection|cel25|deluxe-pin-zacian", "collection|cel25|deluxe-pin"],
  ["collection|cel25|2021-chest-collector", "collection|cel25|chest-collector"],
  ["collection|cel25|chest-collector-lunch", "collection|cel25|chest-collector"],
  ["collection|cel25|chest-collector-lunchbox", "collection|cel25|chest-collector"],
  ["collection|pgo|", "collection|pgo|eevee-radiant"],
  ["deck|pgo|battle-melmetal", "deck|-|battle-melmetal-v"],
  ["deck|pgo|battle-melmetal-theme-v", "deck|-|battle-melmetal-v"],
  // Battle Decks without the "ex", "Mega", "VSTAR" or "League" of their name.
  ["deck|-|battle-ex-league-mewtwo-rocket", "deck|-|battle-ex-league-mewtwo-rocket-team"],
  ["deck|-|battle-league-mewtwo-rocket-team", "deck|-|battle-ex-league-mewtwo-rocket-team"],
  ["deck|-|battle-forme-league-origin-palkia", "deck|-|battle-forme-league-origin-palkia-vstar"],
  ["deck|-|battle-deluxe-meowscarada-quaquaval", "deck|-|battle-deluxe-ex-meowscarada-quaquaval"],
  ["deck|-|battle-ex-greninja-league", "deck|-|battle-ex-greninja-league-mega"],
  ["deck|-|battle-greninja-league", "deck|-|battle-ex-greninja-league-mega"],
  ["deck|-|battle-ex-greninja-mega", "deck|-|battle-ex-greninja-league-mega"],
  ["deck|-|battle-ex-league-lucario", "deck|-|battle-ex-league-lucario-mega"],
  ["deck|-|battle-ex-lucario-mega", "deck|-|battle-ex-league-lucario-mega"],
  ["deck|swsh8|battle-league-mew-vmax", "deck|-|battle-league-mew-vmax"],
  // Ascended Heroes. Erika's and Larry's Collections are two packs on a card, so half the shops call them 2-Pack Blisters and some name
  // the promo (Erika's Tangela, Larry's Komala).
  ["blister|me2pt5|2pack", "collection|me2pt5|erika-larry"],
  ["blister|me2pt5|2pack-erika", "collection|me2pt5|erika"],
  ["blister|me2pt5|2pack-erika-tangela", "collection|me2pt5|erika"],
  ["collection|me2pt5|erika-tangela", "collection|me2pt5|erika"],
  ["blister|me2pt5|2pack-larry", "collection|me2pt5|larry"],
  ["blister|me2pt5|2pack-komala-larry", "collection|me2pt5|larry"],
  ["collection|me2pt5|komala-larry", "collection|me2pt5|larry"],
  ["collection|me2pt5|deluxe-pin", "collection|me2pt5|deluxe-first-partners-pin"],
  ["collection|me2pt5|ex", "collection|me2pt5|ex-mega"],
  ["collection|me2pt5|emboar-ex-feraligatr-mega-meganium", "collection|me2pt5|ex-mega"],
  ["collection|me2pt5|lucario-poster", "collection|me2pt5|ex-lucario-mega-poster"],
  ["collection|-|ex-lucario-mega-poster", "collection|me2pt5|ex-lucario-mega-poster"],
  ["collection|-|ex-gardevoir-mega-poster", "collection|me2pt5|ex-gardevoir-mega-poster"],
  // Sold under the set whose packs are in the box, or under none.
  ["collection|me3|ex-mega-zygarde", "collection|-|ex-mega-zygarde"],
  ["collection|me4|ex-greninja-mega", "collection|-|ex-greninja-mega"],
  ["collection|me6|ex-mega-rayquaza-tournament", "collection|-|ex-mega-rayquaza-tournament"],
  ["collection|cel30|crafter", "collection|-|crafter"],
  ["collection|me5|crafter", "collection|-|crafter"],
  ["collection|-|2026-crafter-q4", "collection|-|crafter"],
  ["collection|-|crafter-meowth", "collection|-|crafter-ex-meowth"],
  ["collection|-|illustration-victini", "collection|-|illustration-unova-victini"],
  ["collection|sv8pt5|sticker", "collection|sv8pt5|sticker-tech"],
  ["collection|-|ex-masks-ogerpon", "collection|-|masks-ogerpon"],
  // Shining Fates' two Premium Collections, each with its Pokemon's shiny VMAX: "[Shiny Crobat]", "Crobat V", "Crobat VMAX".
  ["collection|swsh45|crobat", "collection|swsh45|crobat-shiny-vmax"],
  ["collection|swsh45|crobat-shiny", "collection|swsh45|crobat-shiny-vmax"],
  ["collection|swsh45|crobat-shiny-v", "collection|swsh45|crobat-shiny-vmax"],
  ["collection|swsh45|crobat-v", "collection|swsh45|crobat-shiny-vmax"],
  ["collection|swsh45|crobat-vmax", "collection|swsh45|crobat-shiny-vmax"],
  ["collection|swsh45|dragapult", "collection|swsh45|dragapult-shiny-vmax"],
  ["collection|swsh45|dragapult-ex", "collection|swsh45|dragapult-shiny-vmax"],
  ["collection|swsh45|dragapult-shiny", "collection|swsh45|dragapult-shiny-vmax"],
  ["collection|swsh45|dragapult-shiny-v", "collection|swsh45|dragapult-shiny-vmax"],
  ["collection|swsh45|dragapult-v", "collection|swsh45|dragapult-shiny-vmax"],
  ["collection|swsh45|dragapult-vmax", "collection|swsh45|dragapult-shiny-vmax"],
  // Tins named by one of the two Pokemon on the lid, or without the "ex".
  ["tin|-|persian-rocket-team", "tin|-|ex-persian-rocket-team"],
  ["tin|-|destinies-fire-gouging-paradox", "tin|-|destinies-ex-fire-gouging-paradox"],
  ["tin|-|kanto-mew-mini-power-psyduck", "tin|-|kanto-mew-mini-power"],
  ["tin|-|mini-sinnoh-star", "tin|-|mini-sinnoh-stars"],
  // The Mega Forces Tins of autumn 2026, whose three lids share one barcode (196214141667): "3D" in the Netherlands, for the raised lid, and
  // "Mega Zeraora ex Tin Box" in Germany.
  ["tin|-|3d-forces-mega", "tin|-|forces-mega"],
  ["tin|-|3d-darkrai-ex-forces-mega", "tin|-|darkrai-ex-forces-mega"],
  ["tin|-|3d-dragonite-ex-forces-mega", "tin|-|dragonite-ex-forces-mega"],
  ["tin|-|3d-ex-forces-mega-zeraora", "tin|-|ex-forces-mega-zeraora"],
  ["tin|-|darkrai-ex-mega", "tin|-|darkrai-ex-forces-mega"],
  ["tin|-|dragonite-ex-mega", "tin|-|dragonite-ex-forces-mega"],
  ["tin|-|ex-mega-zeraora", "tin|-|ex-forces-mega-zeraora"],
  // 2026's Enhanced 2-Pack Blisters, with and without "Enhanced" and "Team Rocket's".
  ["blister|-|2pack-vileplume", "blister|-|2pack-enhanced-vileplume"],
  ["blister|-|2pack-enhanced-gengar-marshadow-mimikyu", "blister|-|2pack-enhanced-gengar-marshadow-mimikyu-rocket-team"],
  // "Single Pack Blister Target Exclusive Xerneas Promo Card Pack Collector ...": the shop's own last words, not the collector's pin.
  ["blister|me6|checklane-collector-xerneas", "blister|me6|checklane-xerneas"],
  // "Galarian Birds", "Galarian Legendary Birds": Articuno, Zapdos and Moltres of Galar. (The blister of the three Kanto ones is another.)
  ["blister|-|2pack-birds-galarian", "blister|-|2pack-articuno-enhanced-galarian-moltres-zapdos"],
  ["blister|-|2pack-birds-enhanced-galarian", "blister|-|2pack-articuno-enhanced-galarian-moltres-zapdos"],
  ["blister|-|2pack-birds-enhanced-galarian-legendary", "blister|-|2pack-articuno-enhanced-galarian-moltres-zapdos"],
  ["blister|-|2pack-articuno-galarian-moltres-zapdos", "blister|-|2pack-articuno-enhanced-galarian-moltres-zapdos"],
  // "Premium-Blister Flygon", "Delta Reign Delphox Blister Pack" (EUR 8 to 10): the Premium Checklane Blister of that Pokemon. Each set's
  // three-pack blister has another one on the card.
  ["blister|me4|flygon", "blister|me4|checklane-flygon"],
  ["blister|me4|pawmot", "blister|me4|checklane-pawmot"],
  ["blister|me5|luxray", "blister|me5|checklane-luxray"],
  ["blister|me6|ampharos", "blister|me6|ampharos-checklane"],
  ["blister|me6|delphox", "blister|me6|checklane-delphox"],
  // The same of the plain one: "Delta Reign Spritzee Blister Pack" (EUR 7.50 to $11). The three-pack blister's Pokemon is Seel.
  ["blister|me6|spritzee", "blister|me6|checklane-spritzee"],
]);

/** The product a title's own words name, or the one it is another wording of. A title that says three packs is never a checklane blister. */
export function sameProduct(p: LineProduct, saysThreePacks = false): LineProduct {
  const to = SAME_PRODUCT.get(`${p.type}|${p.set ?? "-"}|${p.signature}`);
  if (!to || (saysThreePacks && /^blister\|.*\bchecklane\b/.test(to))) return p;
  const [type, set, signature] = to.split("|");
  return { type: type as TypeKey, set: set === "-" ? null : set, signature };
}

/** For tests/sealed-title.test.ts. */
export const SAME_PRODUCT_PAIRS: ReadonlyMap<string, string> = SAME_PRODUCT;

/**
 * Products the maker sells as a pair of designs and shops sell ONE of ("Gengar ex OR Diancie ex [CHOOSE ONE]", "random"). A name with
 * "and" or "&" reads as both boxes at that price, so each has a fixed name that says "or" (26 Dec 2026). Only the name: the slug stays.
 * Each name must read back as its own key (tests/sealed-title.test.ts), or the importer would call the product misfiled. The Pokemon GO
 * "Mewtwo vs Melmetal Bundle" really is both decks and is not here.
 */
const ONE_OF_TWO = new Map<string, string>([
  ["deck|-|battle-diancie-ex-gengar-mega", "Mega Gengar ex or Mega Diancie ex Battle Deck (One Deck)"],
  ["deck|-|battle-deluxe-ex-meowscarada-quaquaval", "Meowscarada ex or Quaquaval ex Deluxe Battle Deck (One Deck)"],
  ["deck|-|battle-ex-houndoom-melmetal", "Melmetal ex or Houndoom ex Battle Deck (One Deck)"],
  ["deck|-|battle-ex-iron-koko-leaves-tapu", "Tapu Koko ex or Iron Leaves ex Battle Deck (One Deck)"],
  ["deck|-|battle-deluxe-ex-koraidon-miraidon", "Miraidon ex or Koraidon ex Deluxe Battle Deck (One Deck)"],
  ["deck|-|battle-marnie-rival-steven", "Marnie or Steven Rival Battle Deck (One Deck)"],
  ["deck|-|battle-deluxe-ex-ninetales-zapdos", "Ninetales ex or Zapdos ex Deluxe Battle Deck (One Deck)"],
  ["deck|pgo|battle-melmetal-mewtwo-v", "Pokemon GO Mewtwo V or Melmetal V Battle Deck (One Deck)"],
  ["tin|-|clefable-ex-gengar-mega-moonlit", "Mega Gengar ex or Mega Clefable ex Mega Moonlit Tin (One Tin)"],
  ["blister|-|arceus-darkrai-pin", "Arceus or Darkrai Pin Blister"],
]);

export const oneOfTwoName = (groupKey: string): string | null => ONE_OF_TWO.get(groupKey) ?? null;
/** For tests/sealed-title.test.ts. */
export const ONE_OF_TWO_NAMES: ReadonlyMap<string, string> = ONE_OF_TWO;
