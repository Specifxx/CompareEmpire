// Store title → Pokémon sealed product identity.
//
// Every price on the site passes through identify(). It answers three questions
// about a store's product title, in order, and refuses rather than guesses:
//
//   1. Is this English Pokémon SEALED product? (not a single, a graded slab, an
//      accessory, another game, another language, or a store-made bundle)
//   2. What type of product is it? (booster box, ETB, tin, …)
//   3. Which product is it, across stores? (the groupKey)
//
// Wrongly merging two products is worse than failing to merge them: a merge
// puts a $30 tin's price on a $150 collection's page as its "cheapest". So
// identity is strict. Set products ("Surging Sparks Elite Trainer Box") are
// identified by set + type and dropped when the set can't be read. Everything
// else (collections, tins, blisters, decks) is identified by type + set + the
// distinctive words in its title (usually the featured Pokémon), so two stores'
// different wordings merge and two different tins never do.
//
// Pure module (no DB, no fetch) so it is unit-tested directly
// (tests/sealed-title.test.ts) and shared by the importer and the store probe.
import { lineProduct, oneOfTwoName, sameProduct } from "./product-lines";
import { MONTH, SAYS_30TH, SET_BY_CODE, SETS, type PokemonSet } from "./sets";
import { displayCode, JA_SETS, jaSetCode, type JapaneseSet } from "./sets-ja";
import { fixSpelling } from "./title-spelling";

// ── product types ────────────────────────────────────────────────────────────

export type TypeKey =
  | "booster-box"
  | "booster-box-case"
  | "etb"
  | "pc-etb"
  | "etb-case"
  | "booster-bundle"
  | "booster-bundle-case"
  | "build-battle"
  | "build-battle-stadium"
  | "sleeved-booster"
  | "booster-pack"
  | "upc"
  | "collection"
  | "tin"
  | "blister"
  | "deck"
  // The Japanese section (identifyJapanese below): Japanese booster boxes and packs, never an English product's type.
  | "jp-booster-box"
  | "jp-booster-pack";

export interface ProductTypeInfo {
  key: TypeKey;
  label: string; // singular, as it reads in a product name
  plural: string; // for headings and category pages
  slug: string; // URL segment for /<region>/type/<slug>
  // "set": one product per set (identity = set + type).
  // "multi": several products per set (identity also needs the title's words).
  kind: "set" | "multi";
  // Lowest believable price, in US cents, converted per market (FLOOR_FX). A
  // listing below it is a $1 deposit variant, a single card or a mis-listing.
  floorUsdCents: number;
}

export const PRODUCT_TYPES: ProductTypeInfo[] = [
  { key: "booster-box", label: "Booster Box", plural: "Booster Boxes", slug: "booster-boxes", kind: "set", floorUsdCents: 7000 },
  { key: "etb", label: "Elite Trainer Box", plural: "Elite Trainer Boxes", slug: "elite-trainer-boxes", kind: "set", floorUsdCents: 2500 },
  { key: "pc-etb", label: "Pokémon Center Elite Trainer Box", plural: "Pokémon Center Elite Trainer Boxes", slug: "pokemon-center-elite-trainer-boxes", kind: "set", floorUsdCents: 4000 },
  { key: "booster-bundle", label: "Booster Bundle", plural: "Booster Bundles", slug: "booster-bundles", kind: "set", floorUsdCents: 1500 },
  { key: "upc", label: "Ultra-Premium Collection", plural: "Ultra-Premium Collections", slug: "ultra-premium-collections", kind: "multi", floorUsdCents: 5000 },
  { key: "collection", label: "Collection", plural: "Collections & Boxes", slug: "collections", kind: "multi", floorUsdCents: 800 },
  { key: "tin", label: "Tin", plural: "Tins", slug: "tins", kind: "multi", floorUsdCents: 400 },
  { key: "build-battle", label: "Build & Battle Box", plural: "Build & Battle Boxes", slug: "build-and-battle-boxes", kind: "set", floorUsdCents: 1000 },
  { key: "build-battle-stadium", label: "Build & Battle Stadium", plural: "Build & Battle Stadiums", slug: "build-and-battle-stadiums", kind: "set", floorUsdCents: 3000 },
  { key: "blister", label: "Blister", plural: "Blister Packs", slug: "blisters", kind: "multi", floorUsdCents: 500 },
  { key: "sleeved-booster", label: "Sleeved Booster", plural: "Sleeved Boosters", slug: "sleeved-boosters", kind: "set", floorUsdCents: 300 },
  { key: "booster-pack", label: "Booster Pack", plural: "Booster Packs", slug: "booster-packs", kind: "set", floorUsdCents: 250 },
  { key: "deck", label: "Deck", plural: "Decks", slug: "decks", kind: "multi", floorUsdCents: 500 },
  { key: "booster-box-case", label: "Booster Box Case", plural: "Booster Box Cases", slug: "booster-box-cases", kind: "set", floorUsdCents: 40000 },
  { key: "etb-case", label: "Elite Trainer Box Case", plural: "Elite Trainer Box Cases", slug: "elite-trainer-box-cases", kind: "set", floorUsdCents: 20000 },
  { key: "booster-bundle-case", label: "Booster Bundle Case", plural: "Booster Bundle Cases", slug: "booster-bundle-cases", kind: "set", floorUsdCents: 8000 },
];

// The Japanese section's types (identifyJapanese). Kept OUT of PRODUCT_TYPES, which every English list walks (the browse filters,
// the guides, the eBay type feeds, pack counts and MSRP), and in the lookups below, so a Japanese product's row, type page and
// links resolve. Their labels say "Japanese", so no filter on an English label ("Booster Box") ever picks one up. A Japanese
// booster box holds fewer, smaller packs than an English one, and the count differs by set, so neither type has a pack count.
// Floors: a Japanese box sells from about ¥5,500 in Japan, a pack from ¥180.
export const JAPANESE_TYPES: ProductTypeInfo[] = [
  { key: "jp-booster-box", label: "Japanese Booster Box", plural: "Japanese Booster Boxes", slug: "japanese-booster-boxes", kind: "set", floorUsdCents: 2500 },
  { key: "jp-booster-pack", label: "Japanese Booster Pack", plural: "Japanese Booster Packs", slug: "japanese-booster-packs", kind: "set", floorUsdCents: 100 },
];
export const JAPANESE_TYPE_LABELS: readonly string[] = JAPANESE_TYPES.map((t) => t.label);

const ALL_TYPES = [...PRODUCT_TYPES, ...JAPANESE_TYPES];
export const TYPE_BY_KEY = new Map(ALL_TYPES.map((t) => [t.key, t]));
export const TYPE_BY_SLUG = new Map(ALL_TYPES.map((t) => [t.slug, t]));
export const TYPE_BY_LABEL = new Map(ALL_TYPES.map((t) => [t.label, t]));

/** Display order: the order PRODUCT_TYPES is written in (chase products first). */
export function typeRank(label: string): number {
  const i = PRODUCT_TYPES.findIndex((t) => t.label === label);
  return i < 0 ? 99 : i;
}

// Rough units-per-USD, used ONLY to scale the per-type price floors into each
// market's currency, and to size up a marketplace ask against other markets'
// prices (roughUsdCents, the importer's placeholder check). Never used to show
// a price: every price on the site is the store's own, in the store's own
// currency.
const FLOOR_FX: Record<string, number> = { AU: 1.5, NZ: 1.65, US: 1, UK: 0.78, CA: 1.37, EU: 0.9, SG: 1.3 };

// Products that sell for less than their kind, told by their name or key, each with a floor of its own in US cents (DECISIONS.md, 2026-12-24).
const OWN_FLOORS: readonly { type: TypeKey; says: RegExp; floorUsdCents: number }[] = [
  // Shops ask from US$5 for the Deck Crafter's Collection, TCGplayer US$6.40.
  { type: "collection", says: /\bcrafter/i, floorUsdCents: 400 },
  // One pack and a promo card: US$4.99, CA$5.94. A premium one holds two or three promo cards and keeps the floor of a blister.
  { type: "blister", says: /^(?!.*premium).*\b(?:check\s*lane|(?:single|1)[\s-]*pack)\b/i, floorUsdCents: 350 },
];

/** The least a believable price of this type is in this market. `product`: its name or key, for one that is cheaper than its kind. */
export function floorCents(type: TypeKey, market: string, product = ""): number {
  const t = TYPE_BY_KEY.get(type);
  if (!t) return 0;
  const usd = OWN_FLOORS.find((o) => o.type === type && o.says.test(product))?.floorUsdCents ?? t.floorUsdCents;
  return Math.round(usd * (FLOOR_FX[market] ?? 1));
}

/** A price in a market's currency, very roughly in US cents. For comparisons only, never for display. */
export function roughUsdCents(cents: number, market: string): number {
  return cents / (FLOOR_FX[market] ?? 1);
}

/** The inverse: US cents in a market's currency, very roughly. For thresholds only (the eBay import's eligibility), never for display. */
export function fromRoughUsdCents(usdCents: number, market: string): number {
  return usdCents * (FLOOR_FX[market] ?? 1);
}

// ── normalisation ────────────────────────────────────────────────────────────

const ENTITIES: Record<string, string> = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">", nbsp: " ", ndash: "–", mdash: "—", eacute: "é", rsquo: "’", lsquo: "‘" };

export function decodeEntities(s: string): string {
  return s
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m);
}

/** Lowercase-insensitive working form: entities decoded, accents folded, dashes and brackets spaced. */
export function normalizeTitle(title: string): string {
  return decodeEntities(title)
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // é → e (Pokémon → Pokemon)
    .replace(/[‐-―]/g, " - ")
    .replace(/[’‘`´]/g, "'")
    .replace(/\s+/g, " ")
    .trim();
}

// ── gates ────────────────────────────────────────────────────────────────────

const POKEMON_WORD = /\bpokemon\b|\bpkmn\b|\bptcg\b/i;

// Other games' sealed product, misfiled in a store's Pokémon collection.
// One Piece singles and decks carry their card codes ("ST01-015", "OP-09"),
// "(Leader)", "(Parallel)" and "DON!!" whatever else the title says.
const OTHER_GAME =
  /\b(?:st|op|eb|prb)\d{2}\s*-\s*\d{3}\b|\bstraw\s*hat\b|\(\s*leader\s*\)|\(\s*parallel\s*\)|\bdon!!|\b(one\s*piece|lorcana|magic\s*the\s*gathering|\bmtg\b|yu-?gi-?oh|digimon|dragon\s*ball|flesh\s*(?:and|&)\s*blood|star\s*wars|weiss\s*schwarz|union\s*arena|gundam|riftbound|showdown\s*decks?|league\s*of\s*legends|sorcery|metazoo|grand\s*archive|battle\s*spirits|cardfight|vanguard|final\s*fantasy|disney|marvel|dc\s*comics|naruto|hololive|shadowverse|altered|topps|panini|upper\s*deck|nba|nfl|nhl|mlb|ufc|wwe|hockey|baseball|basketball|football|soccer)\b/i;

// The language named in English, French, German, Italian, Spanish or Dutch
// (EU stores name the edition in their own language: "Japonais", "Koreanisch",
// "Vereinfachtes Chinesisch", "giapponese", "Coreano"). Also read from the
// segments stripFiller drops: "Booster Box Black Bolt | POKÉMON | Coreano" is
// a Korean box, not a title with filler.
export const LANG_WORDS =
  "japanese|japan|jpn|jap|japonais|japonaise|japanisch|japanische[nrs]?|giapponese|japones|japons|japans|japanse" +
  "|korean|kor|coreen|coreenne|koreanisch|koreanische[nrs]?|coreano|koreaans" +
  "|chinese|chn|chs|cht|chinois|chinoise|chinesisch|chinesische[nrs]?|cinese|chino|chinees|vereinfacht\\w*|simplified|traditional|traditionnel|mandarin|cantonese" +
  "|thai|indonesian|indonesisch" +
  "|german|deutsch\\w*|allemand|tedesco|aleman|duits" +
  "|french|francais|francaise|francias|franzosisch\\w*|francese|frances|frans|vf" +
  "|italian|italiano|italiana|italienisch\\w*|italien|italiaans" +
  "|spanish|espanol|castellano|spanisch\\w*|espagnol|spagnolo|spaans" +
  "|russian|russisch\\w*|russe|russo|ruso" +
  "|portuguese|portugues|dutch|nederlands|niederlandisch\\w*|polish|polski|asia|asian";
const LANG_NAMES = `\\b(?:${LANG_WORDS}|jp|kr|cn)\\b`;
const LANG_NAMES_RE = new RegExp(LANG_NAMES, "i");

// Not English. CJK script anywhere, a language word, or a bracketed language
// code ("(JP)", "[DE]"). Bare two-letter codes are only trusted in brackets or
// after a dash at the end — "IT" and "ES" are also English words.
const FOREIGN = new RegExp(
  [
    // CJK / Thai script anywhere.
    "[\\u3040-\\u30ff\\u3400-\\u9fff\\uac00-\\ud7af\\u0e00-\\u0e7f]",
    // German, French, Italian, Spanish and Japanese words for a box named the same as the English one (2026-12-14: "18er Display",
    // "Chinesische Version" filed under the English booster box).
    "\\b(?:chinesisch|japanisch|koreanisch|deutsch|franz[oö]sisch|spanisch|italienisch|japonais)\\w*",
    LANG_NAMES,
    // A language code in brackets, or after a dash at the end: "(JAP)", "[DE]", "- FR".
    // ("[POR]" is Perfect Order's own code, never Portuguese.)
    "[(\\[]\\s*(?:jp|jpn|jap|kr|kor|cn|ch|sc|tc|th|id|de|deu|ger|dt|fr|fra|it|ita|es|esp|spa|pt|nl|pl)\\s*[)\\]]",
    "\\s-\\s*(?:jp|jpn|jap|kr|cn|de|deu|fr|it|ita|es|esp|pt|nl|pl)\\s*$",
    // Simplified and Traditional Chinese: "Greninja Card Box S-CH", "(Edicion china simplificada)", and the mainland's own set
    // codes ("White Flare CSV10.6C Jumbo Booster Box", EUR 80 on the English box's page).
    "\\b[st]\\s*-\\s*ch\\b|\\bedicion\\s*china\\b|\\bbox\\s*china\\s*$|\\bsimplificad[ao]\\b|\\bcsv\\s*\\d",
    // Two French set names hold an English one of another year: "Evolutions Prismatiques" and "Evolutions a Paldea" were filed as
    // XY Evolutions, a 2016 set. "Etincelles Deferlantes" (Surging Sparks) had a page of its own.
    "\\bevolutions?\\s*(?:prismatiques?|a\\s*paldea)\\b|\\betincelles?\\s*deferlantes?\\b",
    // "ES" after a product word at the very end is the Spanish edition ("Stellar Crown - Booster Box ES"): a bare ES alone is a word.
    "\\b(?:box|boxes|bundle|display|deck|collection|tin|blister|pack|packs|etb)\\s+es\\s*$",
    // A bare code at the very end ("Mew's Revenge FR"); not IT or ES, which are words.
    "\\s(?:jp|jpn|jap|kr|cn|de|fr|pt|nl|pl|spa)\\s*$",
    // Japanese set codes (English sets are "SV4.5", never "SV4a"): SV2A, SV11B, M6A, S12a.
    "\\b(?:sv|s|m|sm)\\d{1,2}[a-z]\\b",
    // Asia-only product lines.
    "\\bslim\\b|\\bgem\\s*packs?\\b|\\bmid-?\\s*autumn\\b",
    // Pokémon Center Japan's regional boxes ("Pokémon Center Hiroshima Special
    // Box", "Fukuoka Pikachu Pokémon Center Exclusive Box"), Japanese promo
    // numbers ("289/SV-P") and the Worlds Yokohama deck: Japanese product, in
    // English titles. "Pokémon Center Elite Trainer Box" is not touched.
    "\\b(?:fukuoka|hiroshima|tohoku|yokohama|osaka|kyoto|nagoya|sapporo|okinawa|shibuya|kanazawa)\\b|/sv-p\\)|\\bpokemon\\s*cent(?:er|re)\\s*(?:tokyo\\s*(?:dx\\s*)?)?(?:special|exclusive)\\s*box",
    // Other languages' product words: a German "Kollektion", a French "coffret",
    // an Italian "buste" is that language's edition, whatever set name it quotes.
    "\\b(?:kollektion|sammelkartenspiel|kampf\\s*-?\\s*deck|kampfdeck|karten|karte|sammlung|sammelkoffer|koffer|coffret|dresseur|boite|buste|bustine|championnat|monde|mazzo|collezione|coppia|scatola|destino|ita|sobres?|caja|lata|mazo|coleccion|verzameldoos)\\b",
    // …and their series names: "Karmesin & Purpur", "Schwert & Schild",
    // "Écarlate et Violet", "Épée et Bouclier", "Scarlatto e Violetto",
    // "Escarlata y Púrpura".
    "\\b(?:karmesin|purpur|schwert|schild|ecarlate|epee|bouclier|scarlatto|violetto|spada|scudo|escarlata|purpura|espada|escudo)\\b|\\bsonne\\s*(?:&|und)\\s*mond\\b|\\bsoleil\\s*(?:&|et)\\s*lune\\b|\\bsole\\s*e\\s*luna\\b|\\bsol\\s*y\\s*luna\\b",
  ].join("|"),
  "i",
);

// The French, German or Spanish edition in a title that names no language: "Display de 36 boosters ME01 : Méga-Évolution" (€300 on the
// English box's page), "Booster de 10 Cartes EV03.5", "Ultra-Premium Dracaufeu", "30 Jahre Ultra-Premium-Kollekt Tag". Read unless
// the title says English: a Spanish shop's "Noviembre Ultra Premium Collection (Inglés)" and "Box Méga-Latias ex - EN" are English.
// "Celebraciones 30 Aniversario | Celebrations 30th" is a Spanish shop's name for both and proves neither, so it needs the rest.
// The accent is the French name of a set English spells the same: "Méga-Évolution", "Booster Détective Pikachu" (konobacards, €50).
const FOREIGN_EDITION =
  /\bde\s+\d{1,2}\s+(?:boosters?|cartes)\b|\bev\s*-?\s*\d{2}(?:[.,]\d)?\b|\bset\s*de\s*base\b|\b(?:dracaufeu|amphinobi|noctali|mentali|miaouss|tortank|florizarre|originel(?:le)?|anniversaire|journee|soiree|jahre|kollekt)\b/i;
const FRENCH_ACCENT = /\b(?:m[éÉ]ga|d[éÉ]tective)\b/i;
// China's own First Partner boxes (one promo card, a frame and a Chinese pack: EUR 15 and A$28, next to the English collection's A$60).
// The English product is the "Illustration Collection", "Vol. 1" at some shops; China's is a "Gift Box" or a "Vol. 3 Box", and its
// title needn't say Chinese ("30th Anniversary First Partners Gift Box Vol.3", "First Partner Gift Box - Squirtle").
const CHINESE_FIRST_PARTNER = /^(?!.*\billustration\b).*\bfirst\s*partners?\b.*\b(?:gift\s*box|vol(?:ume)?\.?\s*-?\s*[1-9])\b/i;

// Singles, slabs and anything that isn't a factory-sealed product. Also a
// product that was sealed and isn't quite any more ("unshrinked", "no shrink",
// "box wear", "minor damage", "small tear", "torn wrap", "corner dent", "*may* have
// imperfections"): its price is not
// the product's. TCGplayer's single cards from collections read "Charizard 004
// - Holofoil Celebrations Classic Collection" and "(XY88) [XY: Black Star
// Promos]"; a store's "SWSH145" is a promo card's number, never a set code
// (those have two digits) — but "3 Pack Blister with Regigigas SWSH247" names
// the blister's promo, not a single; "20 x Basic Fire Energy" is an energy lot;
// "Arceus Figure (from Arceus V Figure Collection)" is a part of one.
// ("Dinged Corner", "(Rip in Wrapping)", German "ohne Folie" and Italian "senza pellicola" (no shrink wrap), Slovak "male nedostatky"
// (small faults) are shops' own notes on a box that is cheaper for a reason.)
// (Last alternative: a single card of a Classic Collection, "N (101) - ME: 30th Celebration Classic Collection (30C)", "_____'s
// Pikachu (24) [Celebrations: 25th Anniversary - Classic Collection]", "Palkia LV.X - ME: 30th Celebration Classic Collection":
// its number in brackets, or TCGplayer's card-set label "ME: … Classic Collection" after a card's name: a title with no product
// or game word ("Pokemon TCG - ME: 30th Celebration Classic Collection" is the product).)
// ("(Meowth Club)" is a New Zealand shop's rewards, priced in its members' points: "Paradox Rift Booster Pack (Meowth Club)", 1698.)
const NOT_SEALED =
  /\bmeowth\s*club\b|\bholofoil\b|\(\s*from\b|\bblack\s*star\s*promos?\b|\b\d{3}\s*-\s*(?:holo|rare|common|uncommon)\b|\bunshrink(?:ed)?\b|\bno\s*shrink\b|\bloose\s*wrap\b|\bbox\s*wear\b|\bimperfections?\b|\bminor\s*damage\b|\bcode\s*cards?\b|\b\d+\s*x\s*basic\s*\w+\s*energy\b|(?<!\bwith\s+[a-z'.-]+\s+|\bwith\s+)\b(?:swsh|svp|sv|sm|xy|bw|mep)\s*-?\s*(?!151\b)\d{3}\b|\b\d{1,3}[a-z]?\s*\/\s*\d{2,3}\b|\b[a-z]{1,4}\d{1,3}\s*\/\s*[a-z]{0,4}\d{2,3}\b|\b(?:ultra|secret|holo|illustration|hyper|double|shiny|amazing|radiant)\s*rare\b|\breverse\s*holo\b|\bfull\s*art\b|\b(psa|cgc|bgs|beckett|ace\s*grading|tag\s*grading|graded|slab|slabbed)\b|\bgem\s*mint\b|\bsingles\b|\bsingle\s*cards?\b|\bpokemon\s*single\s*$|\bnear\s*mint\b|\blightly\s*played\b|\b(nm|lp|mp|hp)\b(?!\s*-?\s*\d)|\bopened\b|\bempty\b|\bbox\s*only\b|\bcase\s*only\b|\bwrappers?\b|\bdamaged\b|\bdented\b|\bdinged\b|\bcrushed\b|\brip\s*in\s*(?:the\s*)?wrapping\b|\bohne\s*folie\b|\bsenza\s*pellicola\b|\bnedostatk\w*|\b(?:torn|creased|ripped|rips)\b|\bdent\b|\bseal\s+(?:has\s+)?cut\b|\b(?:box|seal|wrap|corner|plastic|packaging|cardboard)\s+(?:tears?|rips?|dents?|creases?|cuts?|damage)\b|\b(?:tears?|rips?|dents?|creases?|cuts?)\s+(?:in|on|to|of)\s+(?:the\s+)?(?:wrap|plastic|seal|box|cardboard|shrink|packaging)\b|\b(?:small|slight|slightly|minor|major|mild|tiny|light)\s+(?:\d+\s*cm\s+)?(?:(?:box|seal|corner|packaging)\s+)?(?:tears?|rips?|dents?|creases?|damage|cuts?)\b|\bimperfect\b|\bresealed\b|\brepack(?:ed|s)?\b|\bmystery\b|\blucky\s*(?:dip|bag|box)\b|\bgrab\s*bag\b|\bcustom\b|\bproxy\b|\blive\s*break\b|\bbreaks?\b|\brip\s*(?:&|and)\s*ship\b|\b\d+\s*-?\s*cards?\s*(?:box|lot|hit|pack|bundle)\b|\bvalue\s*(?:lot|box|pack)\b|\bhit\s*pack\b|\bpound\s*of\b|\bmoonshot\b|\bgod\s*pack\b|\bcodes?\b|\bptcgl\b|\bptcgo\b|\bonline\b|\bdigital\b|\(\s*\d{1,3}\s*\)\s*[-–[(]\s*[^|]*\bclassic\s*collection\b|^(?![^|]*\b(?:pok[eé]mon|tcg|pack|box|booster|sealed)\b)[^|]*\S\s*-\s*(?:me|swsh)\s*:\s*[^|]*\bclassic\s*collection\b/i;

// A box the shop itself says is not as new, in the words NOT_SEALED doesn't know: Dutch "(schade)" and "(KLEINE DAMAGE)", Portuguese
// "(Embalagem danificada)", Spanish "[ DAÑADA ]" and "con pequeña rotura", German "B-Ware" (seconds), and English "*Cosmetic Damage*",
// "(Small Hole In Wrap)", "(Wear to Seal)", "*See Pictures for Condition*", "**NO SEAL**". 70 listings on 22 December 2026 were on the
// new product's page, a 30th Celebration Elite Trainer Box at €130 among them.
const DAMAGED =
  /\bschade\b|\bdanificad[ao]s?\b|\bdanad[ao]s?\b|\bbeschadigt\w*|\brotura\b|\bb\s*-?\s*ware\b|\b(?:damage|dmg)\b(?!\s*-?\s*counter)|\b(?:small|minor|slight)\s*defects?\b|\bcondition\s*issues?\b|\bfor\s*condition\b|\bnot\s*mint\b|\bsun\s*-?\s*bleached\b|\bhole\s*in\b|\b(?:has\s*a|front|back|side)\s*tear\b|\(\s*tear\b|\bwear\s*(?:to|on)\b|\(\s*used\s*\)|\bsecond\s*hand\b|\bno\s*seal\b|\bwithout\s*(?:shrink|seal|wrap)/i;

// A graded card titled after the box it came from: "PIKACHU | 2021 POKEMON CELEBRATIONS ULTRA-PREMIUM COLLECTION 58 | … | PSA MINT 9"
// ($310 on the collection's page), "2021 POKEMON CELEBRATIONS ULTRA-PREMIUM COLLECTION #4 CHARIZARD". Read on the whole title: the
// grade is in a last segment that stripFiller drops.
const GRADED = /\b(?:psa|cgc|bgs|sgc|beckett|ace|tag)\s*(?:gem\s*)?(?:mint|mt|nm-mt|10|[1-9](?:\.5)?)\b|\b(?:19|20)\d{2}\s+pokemon\b.*#\s*\d{1,3}\b/i;

// A single card of the World Championships Decks, as TCGplayer names it: "Mew ex - 2025 (Riley McKay) - World Championship Decks",
// "Pokemon Collector - 2010 (Yuka Furusawa) 097  World Championship Decks - Uncommon", "Holon's Castform - WCD 2007 (World Championship
// Deck) [WCD07-HP 44]". The card comes first, then the year and the player, and the set last; a deck's own title starts with the deck's
// name or the year ("2022 World Championships Deck (Andre Chiasson)", "World Championship Decks 2025 (Riley McKay)").
const WORLDS_CARD =
  /^(?:(?!\bworld\s*championship).)*\b20\d\d\s*\([^)]*\)(?=.*\bworld\s*championships?\s*decks?\b)|\[\s*wcd\d\d\s*-/i;

// A language in capitals at the very end, where stripFiller drops it or a bare word would hide it: "Elite Trainer Box | ITA",
// "Oscuridad Absoluta | Pitch Black ES". Read on the title as written: "es" and "it" are words.
const LAST_CODE = /\|\s*(?:ITA|IT|ESP|ES|FRA|FR|DEU|DE)\s*$|\s(?:ESP|ES|ITA|DEU)\s*$/;

// Accessories and merchandise. Hard exclusions: a title naming one of these is
// never the sealed product itself ("Elite Trainer Box Sleeves" is sleeves).
// Figures and toys sold in TCG collections: Moncolle and Takara Tomy figures,
// Re-Ment and gashapon blind boxes, Bandai model kits, bath bombs. Figures,
// pencils and erasers are judged by merch(): the TCG's own Figure Collections,
// Pencil Tins and Eraser Blisters (boosters inside) stay. A folio is Ultra PRO's folder for a deck: "Tournament Folio 3-Pack" is three
// folders, and led the cheapest packs of the US and the UK as three booster packs at $2.83 each (2026-12-22).
const ACCESSORY =
  /\bfolios?\b|\blong\s*card\s*box\b|\bcard\s*storage\s*box\b|\bmoncolle\b|\btakara\s*tomy\b|\btomy\b|\bsanei\b|\bfunism\b|\bre-?ment\b|\bgashapon\b|\bblind\s*box\b|\bbath\s*bomb\b|\bwith\s*(?:sweets|candy|candies|gum|chewing\s*gum|snacks?)\b|\bpokepla\b|\bmodel\s*kit\b|\bquick\s*model\b|\bbandai\b|\bmetallic\s*figure\b|\bvinyl\b|\bbuilding\s*toy\b|\bmega\s*bloks\b|\bbox\s*sign\b|\bplastic\s*model\b|\bplamo\b|\bsleeves\b|\bfundas?\b|\bdeck\s*shields?\b|\bdeck\s*(?:box|case|protectors?)\b|\bd-?\s*box\b|\bultra\s*pro\b|\balcove\b|\bflip\s*box\b|\bcard\s*(?:case|holder|protectors?|saver)\b|\btop\s*-?\s*loaders?\b|\bplay\s*-?\s*mats?\b|\bportfolio\b|\balbums?\b|\bstorage\b|\bacryli(?:c|que)\b|\bprotectors?\b|\bmagnetic\b|\buv\s*(?:case|protection|resistant)\b|\bdisplay\s*(?:stand|frame)\b|\bcarry(?:ing)?\s*case\b|\bdice\b|\bdamage\s*counters?\b|\bplush(?:ie)?s?\b|\bfunko\b|\blego\b|\bmega\s*construx\b|\bkeychains?\b|\blanyards?\b|\bbackpacks?\b|\bt-?\s*shirts?\b|\bhoodie\b|\bmug\b|\bpuzzle\b|\bnintendo\b|\bswitch\b|\bvideo\s*game\b|\bstickers?\s*(?:book|sheet|pack)\b|\bbooster\s*box\s*protector\b/i;
// "Binder" is an accessory unless it's the sealed Binder Collection.
const BINDER = /\bbinder\b/i;

/**
 * A figure, pencil or eraser is merchandise unless it's inside a TCG product:
 * "Premium Figure Collection", "Figure Box", "Figure Blister" (the B&W
 * blisters), "Back to School Pencil Tin" / "Pencil Box", "Eraser Blister".
 * "Mega Lucario ex Premium Figure Collection with Promo Cards and Figure" names
 * the product and its figure; "Arceus Figure (from …)" is NOT_SEALED's.
 */
function merch(t: string): boolean {
  const s = t.toLowerCase();
  if (/\bfigur(?:es?|ines?)\b/.test(s) && !/\bpremium\s*figure\b|\bfigure\s*(?:&\s*pin\s*)?(?:collection|box|blister)\b/.test(s)) return true;
  if (/\bpencils?\b|\berasers?\b/.test(s) && !/\b(?:pencil|eraser)s?\s*(?:tin|box|case|blister)\b|\bblister\b|\btin\b|\bbooster/.test(s)) return true;
  return false;
}

// Store-made multiples ("3x Elite Trainer Box", "Booster Pack x5", "set of 4",
// "combo"): priced for several units, so never comparable with one. TCGplayer
// names them "[Set of 10]", "[Bundle of 2]" and "4 Mini Tins".
//
// Also (2026-09 import): "(Pair)", "Tin (3 Set)", "One of Each" ("X and Y Tin
// (1 each)", not "limit 1 of each"), "Display of
// 8", "Booster Pack x 50 (LIVE)", "24 Pack Bundle", "36 Booster Pack Bundle",
// "Complete Artwork of 4 packs", "Day and Night Bundle", "Tech Sticker
// Display", "3 Premium Checklane Blister Set". A "3-Pack Bundle" is only the
// 3-pack blister when the title says "blister" (see twoProducts).
const MULTIPLE =
  /\(\s*pair\s*\)|\bpairs?\b|\b(?:[2-9]|1\d)\s*sets?\b|(?<!\blimit:?\s)\b(?:one|1)\s*(?:of\s*)?each\b(?!\s*(?:per\s*)?(?:customer|person|household))|\bdisplay\s*of\s*\d|\bx\s*(?:[2-9]|[1-9]\d)\s*\((?!\s*(?:sealed\s*)?case)|\b(?:[4-9]|[1-9]\d)\s*(?:booster\s*)?packs?\s*(?:bundle|lot|set)\b|\b(?:decks|tins|boxes|blisters|collections)\s*bundle\b|\bcomplete\s*artwork\b|\bday\s*(?:and|&|\/|\+)\s*night\s*bundle\b|\bsticker\s*(?:collection\s*)?display\b|\bdisplay\s*\(\s*(?!36\b)\d+\b|\b(?:[2-9]|1\d)\s*(?:premium\s*)?(?:checklane|blisters?|decks?|boxes|collections?)\b[^|]*\b(?:set|bundle|lot)\b|^\s*[2-9]\d?\s*x\b|\bx\s*[2-9]\d?\s*\)?\s*$|[([]\s*[2-9]\d?\s*x\s*[)\]]|[([]\s*x\s*[2-9]\d?\s*[)\]]|\b(?:set|bundle)\s*of\s*(?:[2-9]|[1-9]\d|two|three|four|five|six|eight|ten)\b|\bdisplay\s*de\s*\d+\s*mini\b|\bblisters?\s*stack\b|\bloose\s*bundle\b|\bblister[^|]*\(\s*\d+\s*ct\s*\)|\bblister[^|]*\/[^|]*\bset\s*$|\b(?:[2-9]|1\d)\s*-?\s*(?:pack\s*)?(?:mini\s*)?tins\b|\btins\s*-?\s*(?:[2-9]|1\d)\s*-?\s*packs?\b|\blots?\s*(?:of|de)\b|\bbundle\s*deal\b|\bcombo\b|\bbulk\b|\bjob\s*lot\b|\bart\s*(?:bundle|set)\b/i;

// A retailer's own edition or bundle of a set product ("Elite Trainer Box and
// Pokeball (Sam's Club)", "Costco 2-Pack Trainer Box and Booster Bundle",
// "(Dollar General Exclusive)"). A set product's identity is only set + type,
// so without this it would be filed as the plain product at the bundle's price.
/**
 * A counted lot: "5 x Tins", "Display of 10x Tins", "x 36 Booster Packs",
 * "2 x Blisters". Not the product's own contents — a booster box "(36x
 * Packs)", a case "[6x Boxes]" or "25x Booster Bundle Sealed Case", a "3x
 * Booster Pack Blister", a tin "x4 Packs".
 */
function countedUnits(t: string): boolean {
  const s = t.toLowerCase();
  // "10 ETB SEALED" at EUR 1,750: a case that doesn't say so. ("SV 8 ETB" is the set's number.)
  if (/(?<![\d.]|\b(?:sv|meg?|swsh|sm|xy|set|series)\s*)\b(?:[2-9]|[1-9]\d)\s*(?:x\s*)?etbs?\b/.test(s) && !/\bcase\b/.test(s)) return true;
  const m =
    s.match(/\b(?:[2-9]|[1-9]\d)\s*x\s*(?:booster\s*|mini\s*)?(tins?|packs?|boxes|blisters?|bundles?)\b/) ??
    s.match(/\bx\s*(?:[2-9]|[1-9]\d)\s*(?:booster\s*|mini\s*)?(tins?|packs?|boxes|blisters?|bundles?)\b/);
  if (!m) return false;
  if (m[1].startsWith("pack")) return !/booster\s*box|\bdisplay\b|\bblister|\bbundle\b|\bcase\b|\btins?\b/.test(s);
  if (m[1].startsWith("box") || m[1].startsWith("bundle")) return !/\bcase\b/.test(s);
  return true;
}

// "Storm Emeralda Booster Pack (10packs)": ten packs at the price of ten, on the page of one. Only a booster pack's title is read
// for it: a box, a tin or a blister says how many packs it holds.
const PACKS_IN_BRACKETS = /[([]\s*(?:[2-9]|[1-9]\d)\s*(?:booster\s*)?packs?\s*[)\]]/i;
// The same lot counted with an x, where countedUnits doesn't look: "MEGA Dream ex Booster Pack x 5" (A$84.95), "10x Abyss Eye Booster
// Pack", "Storm Emeralda M6 Japanese Booster Pack PCJ x10" (S$70), "Sleeved Pack X 10". Never "(10X Per Customer)", the shop's limit.
const PACK_LOT = /^\W*(?:pokemon\W+)?(?:tcg\W+)?(?:[2-9]|[1-9]\d)\s*x\s|\bpacks?\s*x\s*(?:[2-9]|[1-9]\d)\b|\bx\s*(?:[2-9]|[1-9]\d)\s*$/i;
/** Is this title, read as one pack, really several of them? */
const packsTogether = (t: string): boolean => PACKS_IN_BRACKETS.test(t) || PACK_LOT.test(t);

// Several tins in one listing, read in a tin's title only: "Display Mini Tin 151" (EUR 254), "Mini Tin (10pcs)", "Mini Tin CDU",
// "Paradox Destinies Tin - Bundle", "Paldea Friends Mini Tins Set", "Galar Pals Mini Tin - Full Set", "Tins - Gallade V/Giratina V/Rotom
// V (3-set)", "Mega Forces Tin (Assorted 3-Pack)", "Ascended Heroes Costco Mini Tins Box" (EUR 180). A tin's own packs are "(4 Packs)"
// or "5-Pack Tin", and "151 Mini Tin Box [Gengar and Poliwag]" is one tin.
const TINS_TOGETHER =
  /\bcdu\b|\bdisplayer\b|\bsealed\s*display\b|\bdisplay\b[\s:|-]*mini\b|\btins?\b[\s:|-]*display\b|\b(?:[2-9]|[1-9]\d)\s*-?\s*(?:pcs?|ct|count)\b|(?<!\bgift\s)\bbundle\b|\bfull\s*set\b|\bset\s*(?:(?:of|van)\b|\d)|\b[2-9]\s*-\s*set\b|\btins?\b[\s:|(-]*(?:sealed\s*|complete\s*)?sets?\b|\btins?\b[^+]*\b3-pack\b|\bmini\s*tins\s*box\b/i;
// Costco's and Sam's Club's own packs of mini tins are products with shops of their own ("151 Mini Tin 5-pack (Meowth)", US$250 on the
// page of a US$45 tin). A mini tin holds two packs, so three or more are tins; ten are a display.
const MINI_TIN_PACK = /\b([3-8])\s*-?\s*packs?\b|\b([3-8])\s*mini\s*-?\s*tins?\s*bundle\b/i;

/** The number of mini tins in a retailer's own pack of them, or null for one tin, or for tins that aren't mini. */
function miniTinPack(t: string): number | null {
  const m = /\bmini\b/i.test(t) ? t.match(MINI_TIN_PACK) : null;
  return m ? Number(m[1] ?? m[2]) : null;
}

// ─── A case's quantity (visitor feedback 2026-11-07, an eBay seller) ──────────────
// On MTG Compare a 120-pack sleeved case was a six-box case's cheapest offer, "26% below the median". A Pokémon case is a fixed
// number of units: six Booster Boxes (216 packs), ten Elite Trainer Boxes (90 packs), ten or twenty-five Booster Bundles (60 or
// 150 packs: both are sold as "the case", every store title on 2026-11-07 says one or the other). A title that states a count,
// none of them the case's ("Booster Case x2", "Master Case (60 bundles)", "Sleeved Booster Box Case - 144 packs"), is another
// product. Only stated counts are read ("6x", "x6", "[x10]", "case of 10", "6 Boxes", "25 Bundles", "10-Box", "216 Packs");
// several "Nx" that add up to the case ("5x Koraidon, 5x Miraidon") are the case. Silence passes.
export const CASE_UNITS: Partial<Record<TypeKey, readonly number[]>> = { "booster-box-case": [6], "etb-case": [10], "booster-bundle-case": [10, 25] };
export const CASE_PACKS: Partial<Record<TypeKey, readonly number[]>> = { "booster-box-case": [216], "etb-case": [90], "booster-bundle-case": [60, 150] };
const CASE_X = /(?<![\d.])\b(\d{1,2})\s*x\b(?!\s*\d)|\bx\s*(\d{1,2})\b(?!\s*(?:booster\s*)?packs?\b)/g;
const CASE_NAMED = /\bcase\s+of\s+(?:x\s*)?(\d{1,2})\b|(?<![\d.])\b(\d{1,2})\s*(?:(?:booster|sealed|factory)\s+){0,2}(?:boxes|displays|bundles|etbs|elite\s+trainer\s+boxes)\b|\b(\d{1,2})-(?:box|display|bundle|etb)\b/g;
const CASE_PACK_COUNT = /\b(\d{2,3})\s*(?:x\s*)?(?:(?:sleeved|booster)\s*)*(?:packs?|boosters)\b/g;

/** Does this title, read as a case `type`, state only quantities that are not the case's, or sleeved boosters? Only refuses. */
export function wrongCaseQuantity(title: string, type: TypeKey): boolean {
  const units = CASE_UNITS[type];
  if (!units) return false;
  const t = normalizeTitle(title).toLowerCase();
  if (type === "booster-box-case" && /\bsleeved\b/.test(t)) return true;
  const xs = [...t.matchAll(CASE_X)].map((m) => Number(m[1] ?? m[2])).filter((n) => n > 1);
  const named = [...t.matchAll(CASE_NAMED)].map((m) => Number(m[1] ?? m[2] ?? m[3])).filter((n) => n > 1);
  const stated = [...xs, ...named];
  const sum = xs.reduce((a, b) => a + b, 0);
  if (stated.length && !stated.some((n) => units.includes(n)) && !(xs.length > 1 && units.includes(sum))) return true;
  const packs = [...t.matchAll(CASE_PACK_COUNT)].map((m) => Number(m[1])).filter((n) => n >= 40);
  return packs.length > 0 && !packs.some((n) => CASE_PACKS[type]!.includes(n));
}

// Words that name a kind of product, for twoProducts.
const PRODUCT_WORD = "(?:elite\\s*trainer\\s*box|etb|booster\\s*box|booster\\s*bundle|booster\\s*packs?|display|tins?|blisters?|decks?|collection|calendar|pin|box|kit)";
const PRODUCT_WORD_RE = new RegExp(`\\b${PRODUCT_WORD}\\b`, "g");
// A whole product on one side of a "+": what a store bundles, never a pack or a promo.
const SIDE_PRODUCT = /\b(?:booster\s*box|booster\s*bundle|elite\s*trainer\s*box|etb|(?:premium|special|collection|ultra[\s-]*premium)\s*collection|collection\s*box|tins?|battle\s*(?:decks?|box)|build\s*(?:&|and)\s*battle|blisters?)\b/;

/**
 * Two products sold as one listing: "Pitch Black Booster Box + Prismatic
 * Evolutions Bundle", "Elite Trainer Box & Booster Box Bundle", "Victini +
 * Gardevoir - V Battle Decks Bundle", "Surging Sparks 2-Pack Bundle" (a
 * store's two packs; "3-Pack Bundle" without "blister" is the same). The
 * set's own Booster Bundle is a product and never counts.
 */
function twoProducts(t: string): boolean {
  // "Chilling Reign Booster Box + Crobat Premium Collection Box": a "+" with a
  // product on both sides. "Surprise Box (Promo + 4 Booster Packs)" and "Tin –
  // Darkrai Promo + Booster Packs" have one product and its contents.
  const plus = t.toLowerCase().split(/\s\+\s/);
  if (plus.length > 1 && plus.filter((x) => SIDE_PRODUCT.test(x)).length >= 2) return true;
  const s = t.toLowerCase().replace(/booster\s*bundles?/g, " ");
  if (/\bpacks?\s*bundle\b/.test(s) && !/\bblister/.test(s)) return true;
  if (!/\bbundle\b/.test(s)) return false;
  if (/\+/.test(s)) return true;
  // "<product> & <product> … Bundle" (an "&" inside one product's name, like
  // "Espeon & Umbreon Battle Deck Bundle", names one product word).
  return (s.match(PRODUCT_WORD_RE) ?? []).length >= 2 && new RegExp(`${PRODUCT_WORD}s?\\s*(?:&|\\band\\b)\\s*`).test(s);
}

const RETAIL_EDITION =
  /\bcostco\b|\bsam'?s\s*club\b|\bdollar\s*general\b|\bwalmart\b|\btarget\b|\bgamestop\b|\bbest\s*buy\b|\bmeijer\b|\bwalgreens\b|\bkmart\b|\bretail\s*exclusive\b/i;

// ── set detection ────────────────────────────────────────────────────────────

interface SetMatcher {
  set: PokemonSet;
  re: RegExp;
  len: number;
}

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function nameRe(name: string): string {
  return escapeRe(normalizeTitle(name))
    .replace(/&/g, "(?:&|and)")
    .replace(/'/g, "'?")
    .replace(/\s+/g, "[\\s:\\-]*");
}

// ("3x Booster Pack Blister" and "Single Booster Blister" are product words too.)
const GENERIC_TAIL =
  "(?=(?:\\s*(?:me|sv|swsh|sm)\\s*-?\\s*0?1\\b)?\\s*(?:[:|-]\\s*)?(?:base\\b|regular\\b|standard\\b|booster|elite|etb|trainer|build|sleeved|blister|checklane|single|one\\b|two|three|\\d\\s*x?\\s*-?\\s*(?:pack|booster)|packs?\\b|display|bundle|case|premium|collection|tin|mini|ultra|pokemon\\s*center\\s*(?:elite|etb)|\\(|\\[|$))";

let MATCHERS: { specific: SetMatcher[]; generic: SetMatcher[] } | null = null;

function matchers() {
  if (MATCHERS) return MATCHERS;
  const specific: SetMatcher[] = [];
  const generic: SetMatcher[] = [];
  for (const set of SETS) {
    // A series-named set only counts when nothing but a product word follows
    // it: "Mega Evolution Elite Trainer Box" is the Mega Evolution set, but
    // "Mega Evolution: Pitch Black Booster Box" is Pitch Black — and if Pitch
    // Black weren't in SETS yet, it must come out as "no set", never as the
    // series' first set.
    const tail = set.generic ? GENERIC_TAIL : "";
    const sources = [`\\b${nameRe(set.name)}\\b${tail}`, ...(set.aliases ?? [])];
    const re = new RegExp(sources.map((s) => `(?:${s})`).join("|"), "i");
    (set.generic ? generic : specific).push({ set, re, len: set.name.length });
  }
  // Longest name first, so "Prismatic Evolutions" beats "Evolutions".
  specific.sort((a, b) => b.len - a.len);
  MATCHERS = { specific, generic };
  return MATCHERS;
}

/**
 * "Celebrations" is 2021's set, but shops and eBay sellers write it for 2026's 30th Celebration too ("Celebrations Elite Trainer Box 30th
 * Anniversary", "Celebrations Ultra-Premium Collection Box Day Version"). It is the 30th's when the title says so and never names the 25th.
 */
function the30ths(t: string): boolean {
  return (SAYS_30TH.test(t) || /\b(?:day|night)\s*version\b/i.test(t)) && !/\b25\s*(?:th|\.)?\s*(?:anniversary|celebrations?)\b|\b25th\b|\b2021\b/i.test(t);
}

/**
 * The set a title names, or null. Series-named sets ("Scarlet & Violet") are
 * only returned when no other set matches, because every set in a series is
 * sold as "Scarlet & Violet—<set>".
 */
export function detectSet(title: string): PokemonSet | null {
  const t = normalizeTitle(title);
  const m = matchers();
  for (const s of m.specific) if (s.re.test(t)) return s.set.code === "cel25" && the30ths(t) ? SET_BY_CODE.get("cel30")! : s.set;
  if (SAYS_30TH.test(t)) return SET_BY_CODE.get("cel30")!;
  for (const s of m.generic) if (s.re.test(t)) return s.set;
  return null;
}

/**
 * How many sets a title names, series names aside. The longest name first and each one taken out, so "Prismatic Evolutions" is not
 * also "Evolutions".
 */
function setsNamed(title: string): number {
  let rest = normalizeTitle(title);
  let n = 0;
  for (const s of matchers().specific) {
    if (!s.re.test(rest) || (s.set.code === "cel25" && the30ths(title))) continue;
    n++;
    rest = rest.replace(new RegExp(s.re.source, "gi"), " ");
  }
  return n;
}

// ── classification ───────────────────────────────────────────────────────────

/** The product type a title describes, or null when it isn't one we compare. */
export function classify(title: string): TypeKey | null {
  const t = normalizeTitle(title).toLowerCase();
  const etb = /elite[\s-]*trainer[\s-]*box(?:es)?|\betbs?\b|\btrainer[\s-]*box\b/.test(t);
  const bundle = /booster\s*bundle/.test(t);
  const box = /booster\s*(?:box|display)|display\s*box|\b36\s*(?:booster\s*)?packs?\b|\bbox\b.*\b36\s*boosters?\b/.test(t);
  const caseWord = /\bcase\b|\bcases\b/.test(t);

  // Wholesale displays of small products (10 tins, 24 sleeved packs, …). Real
  // products, but priced per display, and rarely stocked by more than one store.
  // ("Chaos Rising Display 24 Sleeved Booster ENG" says it the other way round.)
  if (/\b(?:sleeved|blister|tin|tins|build\s*(?:&|and|n|\/)?\s*battle|collection|checklane|decks?|pre-?release)\b[^|]*\b(?:display|case)\b|\bdisplay\b[^|]*\bsleeved\b/.test(t) && !etb && !bundle && !/booster\s*box/.test(t)) {
    return null;
  }
  // A display of booster bundles, a case of those displays, a distributor's
  // master carton: none is the set's bundle or its standard case.
  if (/booster\s*bundles?\s*(?:sealed\s*)?display|\bdisplay\s*(?:of\s*)?booster\s*bundles?|\bcartons?\b/.test(t)) return null;
  // Two products in one listing ("Elite Trainer Box and Booster Bundle").
  if (etb && bundle && !caseWord) return null;
  // The 25th-anniversary First Partner Packs (an oversize card and two
  // boosters) are a collection-style product, not a set's booster pack.
  if (/\bfirst\s*partner\s*packs?\b/.test(t)) return "collection";

  // Promotional and miniature packs (Fun Packs, Mini Packs, McDonald's and
  // cereal-box packs, POP Series): a few cards each, not the set's booster pack.
  // "3-Card Booster Pack" (the dollar-store pack, 2 or 3 cards) and "Fun Booster Pack" are the same thing under other names, and so is
  // "Guardians Rising Booster - … - Sun & Moon Sample Pack" (three cards). Chinese "Jumbo" packs ("Collect 151 Vol.1 "Journey": Jumbo
  // Booster Pack", "Azure Shadows "Zhu" (Lost Origin) Jumbo Pack Box") and the "Kyodai Pack Set" of giant cards are no set's pack either, nor is
  // Japan's "Movie Special Pack Detective Pikachu Box" the English set's.
  if (
    /\bfun\s*(?:booster\s*)?packs?\b|\bmini\s*(?:booster\s*)?packs?\b|\bpromo\s*(?:booster\s*)?packs?\b|\b(?:[23]|two|three)\s*-?\s*cards?\s*(?:booster\s*)?packs?\b|\bpop\s*series\b|\bmcdonald'?s\b|\bgeneral\s*mills\b|\bsample\s*(?:booster\s*)?packs?\b|\bjumbo\s*(?:booster|packs?)\b|\bkyodai\s*packs?\b|\bmovie\s*special\s*packs?\b/.test(
      t,
    )
  ) {
    return null;
  }
  // Black Bolt and White Flare's Japanese "Deluxe" packs hold 35 cards and come four to a box: A$101.99 a pack beside A$15 ones, and a box
  // of its own. ("Deluxe Battle Deck" and "Deluxe Pin Collection" are products named so.)
  if (/\bdeluxe\b|\b35\s*-?\s*(?:cards?|cartes?|karten)\b/.test(t) && /\bboosters?\b|\bpacks?\b|\bdisplay\b/.test(t) && !/\bdecks?\b|\bpins?\b|\bcollections?\b/.test(t)) return null;
  // "Booster Box/Case": one listing with a box and a case to choose from. The price read is the box's, and it was the case's cheapest.
  if (/\bbox\s*\/\s*case\b|\bcase\s*\/\s*box\b/.test(t)) return null;

  // Half boxes and "enhanced" displays are different pack counts from the
  // set's real booster box, so they can't share its price.
  // Plurals too: Team Card Game (SG) titles one "Pitch Black Half Booster Boxes",
  // which the singular-only rule let through as the set's booster box at S$135
  // (2026-10-16).
  if (/\bhalf\s*(?:booster\s*)?(?:box(?:es)?|displays?)\b|\benhanced\s*(?:booster\s*)?(?:box(?:es)?|displays?)\b/.test(t)) return null;
  // An 18-pack box or display is the half display under another name: a
  // eurozone store's "Pitch Black Booster Box (18 Boosters)" was ranked as the
  // set's €132.99 booster box (2026-10-16).
  if (/booster\s*(?:box|display)|display\s*box|\bdisplay\b/.test(t) && /\b18(?:[\s-]*x?[\s-]*(?:booster\s*)?(?:packs?|boosters?)\b|er\b)|\(\s*18\s*\)/.test(t)) return null;

  // "Elite Booster Box" is an Elite Trainer Box with a word wrong, and it says
  // booster box: Table TCG's "Delta Reign Elite Booster Box" at $89.99 was the
  // booster box's lowest price on four days of November, so a month later the
  // page said "+67% dearer" (2026-12-22).
  if (/\belite\s*booster\s*(?:box(?:es)?|displays?)\b/.test(t)) return null;

  // "Elite Trainer Box Plus" (more packs, a different price) and cases of
  // Pokémon Center ETBs are not the plain ETB or its case.
  const etbVariant = /\bplus\b/.test(t) ? "plus" : /pokemon\s*center|\bpc\b/.test(t) ? "pc" : null;
  if (caseWord) {
    const c: TypeKey | null = etb ? (etbVariant ? null : "etb-case") : bundle ? "booster-bundle-case" : box || /\bdisplay\b|booster\s*case/.test(t) ? "booster-box-case" : null;
    return c && wrongCaseQuantity(title, c) ? null : c;
  }
  // A title naming both an ETB and a booster box is whichever it names first:
  // "Booster Box 151 Pokemon Center Elite Trainer Box (Exclusive)" sells the box.
  if (etb && box && t.search(/booster\s*(?:box|display)|display\s*box|\b36\s*(?:booster\s*)?packs?\b/) < t.search(/elite[\s-]*trainer[\s-]*box|\betbs?\b|\btrainer[\s-]*box\b/)) return "booster-box";
  if (etb) return etbVariant === "plus" ? null : etbVariant === "pc" ? "pc-etb" : "etb";
  if (box) return "booster-box";
  if (bundle) return "booster-bundle";
  if (/build\s*(?:&|and|n|\/)?\s*battle\s*stadium/.test(t)) return "build-battle-stadium";
  if (/build\s*(?:&|and|n|\/)?\s*battle|pre-?release\s*(?:kit|box|pack)/.test(t)) return "build-battle";
  // The promo cards out of an Ultra-Premium Collection, sold without it: "151 Ultra-Premium Collection Mew & Mewtwo Promos" (EUR 222.50,
  // Europe's cheapest "collection"), "Pokemon Ultra Premium 151 Promo Mew Mewtwo Mew Gold ENG".
  if (/ultra\s*-?\s*premium/.test(t) && !/\bpacks?\b|\bbox\b/.test(t) && (/\bpromos\b/.test(t) || (/\bpromo\b/.test(t) && !/\bcollection\b/.test(t)))) return null;
  // ("30th Ann. Umbreon UPC". On any other title "UPC" may be a barcode, or the box a single card came from.)
  if (/ultra\s*-?\s*premium/.test(t) || (/\bupc\b/.test(t) && UPC_30TH.test(t) && !/\b(?:metal|promo|card)\b/.test(t))) return "upc";
  // A Collector Chest is one product whether a store (or TCGplayer) calls it a tin or not: "Collector Chest Tin - Fall 2024" and
  // "Collector Chest (Fall 2024)" were two pages, only one with TCGplayer's id (2026-11-26).
  if (/collect(?:or'?s?|ion)\s*(?:tin\s*)?chest/.test(t)) return "collection";
  // Pokemon GO's "Premier Deck Holder", with or without "Collection": a holder with packs in it, never a deck.
  if (/\bpremier\s*deck\s*holder\b/.test(t)) return "collection";
  if (/\bmini\s*tins?\b|\btins?\b/.test(t)) return "tin";
  // "Tech Sticker Blister Collection" is the Tech Sticker Collection, sold in a
  // blister: the product's own name wins over its packaging.
  if (/\bcollections?\b/.test(t)) return "collection";
  // "Sleeved Blister" is a sleeved booster on a blister card, not a 3-pack. ("Perfect Order Sleeve Pack" is one too.)
  if (/\bsleeved\b|\bsleeve\s*(?:booster\s*)?packs?\b/.test(t)) return "sleeved-booster";
  // ("Base Set 2 Booster Pack" is a pack of the set Base Set 2.)
  if (/\bblisters?\b|\bcheck\s*-?\s*lane\b|(?<!\b(?:set|series)\s)\b[23]\s*-?\s*(?:booster\s*)?packs?\b|\b(?:two|three)\s*-?\s*(?:booster\s*)?packs?\b/.test(t)) return "blister";
  if (/battle\s*deck|league\s*battle|theme\s*deck|starter\s*deck|trainer\s*kit|battle\s*academy|world\s*championships?\s*deck|\bdecks?\b/.test(t)) return "deck";
  if (
    /\bcollections?\b|\bshowcase\b|\bpin\s*box\b|\bex\s*box\b|\bv\s*box\b|\bvmax\s*box\b|\bvstar\s*box\b|\bgx\s*box\b|premium\s*box|special\s*box|surprise\s*box|\bcalendar\b|trainer'?s\s*toolkit|gift\s*box|\bchest\b/.test(
      t,
    )
  ) {
    return "collection";
  }
  // A display named beside its boosters is the box, not one pack (17 Dec: "Booster-Display (Japanisch)", "Display 36 Booster",
  // "Display de 36 Boosters" sat on Japanese and English single-pack pages at €79-€270). "Booster / Display" and "Booster (Display
  // 36b)" are how some shops sell ONE pack from a display (€6.95, €9.50), so a pack word joined to "display" by a slash or a bracket
  // is no product at all: a wrong match is worse than none.
  if (/\bdisplay\b/.test(t) && /booster|\bpacks?\b|\bbuste\b|\bsobres?\b/.test(t)) {
    if (/(?:boosters?|packs?)\s*[/(]\s*display|display\s*\/\s*(?:boosters?|packs?)/.test(t)) return null;
    return "booster-box";
  }
  if (/booster\s*packs?|\bboosters?\b|\bpacks?\b/.test(t)) return "booster-pack";
  // Any other named box ("Morpeko V Union Box", "Paldea Box", "Let's Play
  // Box") is a collection-style product.
  if (/\bbox(?:es)?\b|\bbox\s*sets?\b/.test(t)) return "collection";
  // A bare display ("Surging Sparks Display") is a booster box.
  if (/\bdisplay\b/.test(t)) return "booster-box";
  return null;
}

// ── identity ─────────────────────────────────────────────────────────────────

// Words that say nothing about WHICH product a title is. Removed before the
// remaining words become the identity of a collection, tin, blister or deck.
const NOISE = new Set(
  (
    "pokemon pkmn ptcg tcg trading card cards game games the a an of and with w for to on by from english eng en " +
    "sealed new brand box boxes official product products pre order preorder preorders presale release released releases date " +
    "dated in stock instock limited edition series sv swsh sm xy me promo promos exclusive au us uk nz ca eu sg australian " +
    "version ver wave restock item items collection collections premium special tin tins blister blisters booster boosters " +
    "pack packs deck decks kit display factory retail genuine authentic sale free shipping ship ships only each piece pcs " +
    "includes including contains featuring feat ft tcgp store online available now coming soon assorted random varies various design designs styles style choice two three four bundle " +
    // English-edition markers in several languages, and store filler.
    "english anglais englisch ingles inglese engels single x1 1x pick choose your or at br " +
    // Store notes and retailer names (2026-09 import): "[ENGLISH VER]", "(Random
    // Select)", "Willekeurige", "Neu & OVP", "Collectors Item", "(Sam's Club)",
    // "Wave 2", "Date TBD", "Nov 6", "MAX 1 PER CUSTOMER", "Local Pickup Only",
    // "(LIVE)", "MSRP DEAL", "0% VAT", "Flygon Line", "Box Set", "Base Set".
    "upc ver version random assorted willekeurig willekeurige zufallig aleatorio aleatoire ovp neu collectors item sams sam club costco target walmart " +
    "delay delayed backorder backordered wave tbd jan feb mar apr jun jul aug sep sept oct nov dec max per customer household person account limit local pickup pick up store livestream " +
    "live stream msrp vat deal webstore presale gvms select see description line set base artwork artworks collectible collectable variant both unit units " +
    // Store notes that split one product into several pages, each without TCGplayer's id (2026-11-26: "30th Celebration Ex Tin
    // [Sylveon ex] expected", "(Late Nov)", "release December 4, 2026", "Receive 1 at Random", "CCG 30th Celebration Figure
    // Collection", "ready to ship", "(Unopened)"). Full month names: the abbreviations are above; "may" is read only as "may vary" and "may differ".
    "usa ccg expected arrival arriving receive late ready unopened shrinked vary january february march april june july august september " +
    "october november novemeber december " +
    // More of the same (2026-12-22, every page with one or two shops read): "On Hand", "(Limit 2 PP)", "One Chosen at Random", "Zufalliges
    // Motiv", "1 variante", "(LA CARTE ALEATORIA)", "Consignment", "[Orders Apply Cancellation Fees]", "Paquet", "6th" of a month.
    "hand pp 2pp 4pp one chosen choices randomly selected selection assortment assorti al azar arte aleatoria zufalliges motiv variante " +
    "varianten individual pc art consignment allocated orders sets boxen foil preventa vorbestellung exklusiver bundartikel baraja combate " +
    "apply cancellation fees paquet paquets vs versus randomized picked any varios vertical estimated mid till expansion sammelkarten " +
    "themen a24 d25 l25 h24 portada pok " +
    // "PKM", "SPC" (Super-Premium Collection), "(Reprint)", a blister card's "(1-Tab)" or "(3-Tab)" hanger, the coin in a blister, a Spanish
    // shop's "Noviembre Ultra Premium Collection", TCGplayer's label for a product of no set, "Miscellaneous Cards & Products", and a
    // German shop's "Pin Box Bulbasaur - englisch trading cards, 3 Pokemon Boosterpacks".
    "pkm spc reprint tab coin noviembre miscellaneous boosterpack boosterpacks " +
    // The German "and": "Mini-Tin Leon und Charizard", "Tin Pikachu Englisch NEU und OVP".
    "und"
  ).split(" "),
);
// Kept: they distinguish real products (mini tin ≠ tin, checklane ≠ 3-pack,
// super-premium ≠ premium, ex ≠ V).
const KEEP_SHORT = new Set(["ex", "v", "gx", "mega", "mini", "super"]);

// "Special Collection" is usually just a name: stores list the Morpeko V-UNION
// Special Collection as "V-Union Box - Morpeko" too, so "special" is noise. But
// these Pokémon were sold as BOTH a Special and a Premium Collection, at
// different prices (TCGplayer lists both of each), so for them "Special
// Collection" is part of the identity. Keys are the rest of the signature.
export const SPECIAL_AND_PREMIUM: ReadonlySet<string> = new Set(["charizard-ex", "kleavor-vstar", "lucario-vstar", "pikachu-vmax"]);

// Set-less titles that name a Pokémon but no product, as `<type>|<signature>`:
// refused, never given a page of their own (Beaches TCG, 2026-10-19). "Pokemon
// Kyurem ex box": Kyurem's ex boxes are Black Kyurem's and White Kyurem's (the
// store's photo is the Black). "Mega Gengar tin": Mega Gengar's tin is the Mega
// Moonlit Tin; no tin is called "Mega Gengar". Exact signatures, not a rule for
// every Pokémon: "Mega Charizard Tin" is a tin's own name, and "Mega Gengar ex
// Tin" already has a page of its own.
const UNQUALIFIED = new Set(["collection|ex-kyurem", "tin|gengar-mega"]);

// Mega Charizard X and Mega Charizard Y are two products at one price, as are Mega Mewtwo's. A title that names one form is that
// product's; one that names both or neither ("Mega Charizard Tin", "X & Y Tin", "(Random)", "- Assorted") is whichever of the two the
// shop sends, a page of its own. (Until 22 December 2026 X was unmarked, and the random tin's listings sat on the X tin's page.)
// A lone "y" is also the Spanish "and" ("Mew y Mewtwo") and the "X & Y" series, and a lone "x" a quantity, a collab ("Re-Ment x Pokémon")
// and "Lv.X", so they count only in a title that says Mega Charizard or Mega Mewtwo. ("XY Furious Fists … Mega Charizard Y" says "xy", not
// "x", so it is still Y.)
function megaForm(t: string): "x" | "y" | null {
  if (!/\bmega\b/.test(t) || !/\b(?:charizard|mewtwo|glurak)\b/.test(t) || /\b(?:assorted|random)\b/.test(t)) return null;
  const x = /\bx\b/.test(t.replace(/\blv\.?\s*x\b|\bx\s*\d+|\d+\s*x\b/g, " "));
  const y = /\by\b/.test(t);
  if (x === y) return null;
  return x ? "x" : "y";
}

// Words that describe a KIND of product rather than which one it is. A title
// whose only remaining words are these ("Pokémon Mini Tin", "Poster
// Collection") could be any of a dozen products, so without a set it is too
// vague to merge with anything.
const DESCRIPTORS = new Set(
  (
    "ex v gx vmax vstar mega mini super ultra stacking figure figures poster pin pins binder sticker stickers tech " +
    "surprise accessory pouch checklane holiday advent calendar toolkit trainer trainers gift chest battle league " +
    "starter theme kit portfolio lunch special premium 1pack 2pack 3pack 4pack 5pack 6pack 7pack 8pack y"
  ).split(" "),
);

// What a one-pack blister's title may say of its card and coin without naming the Pokémon: "Single Pack Blister with Metallic Coin", "Blister Hanger".
const BLISTER_CARD = new Set("hanger hangers hanging hangtab peg metallic coin card foil holo rare giant random english 100x".split(" "));

// SKU brackets stores append: "[CRI - 3]", "[MCAP - 0]", "[ASC]", "[30C]",
// "(UPC)", "(SBC)". Upper-case codes only, read before the title is
// lowercased: "[Day]", "(151)" and "(2025)" are part of the name, and so are
// the capitalised words that say which product ("(IONO)", "(SINGLE)",
// "[BLUE]"). A set's code in capitals ("[MEW]", "[MEW - 000]" for 151,
// "[MEGA]") goes — the curated UPC list names the Pokémon.
const SKU_WORD = "(?!(?:IONO|SINGLE|BLUE|PINK|PURPLE|RED|GOLD|DAY|NIGHT|MINI|PLUS)\\s*[)\\]])";
// The celebration sets' own codes lead with digits: "[30C]", "[30C - 2]", "(30C)", "[25C]". Only those: a count like "(16Ct)",
// "[3PK]" or "(12P)" is untouched.
const SKU_BRACKET = new RegExp(
  `\\[\\s*${SKU_WORD}(?:[A-Z][A-Z0-9]{1,5}|30C|25C)(?:\\s*-\\s*\\d{1,4})?\\s*\\]|\\(\\s*${SKU_WORD}(?:[A-Z][A-Z0-9]{1,5}|30C|25C)\\s*\\)`,
  "g",
);
// Unbracketed store notes, removed before tokenising: "MAX 1 PER CUSTOMER",
// "Limit 2", "Local Pick-Up Only", "Livestream Only", "Wave 2 - Date TBD",
// "(Ships 12/9)", "0% VAT".
const STORE_NOTE =
  /\b(?:max(?:imum)?\s*)?\d*\s*(?:x\s*)?per[\s-]*(?:customer|client|klant|household|person|order|account|day)\b|\blim(?:it(?:ed)?)?\s*(?:of\s*)?\d+\b|\bno\s*limit\b|\bpackaging\s*(?:type\s*)?var(?:y|ies)\b|\brandomly\s*selected\s*type\b|\b(?:local|in[\s-]*store)\s*pick[\s-]*ups?(?:\s*only)?\b|\bpick[\s-]*up\s*only\b|\blive\s*-?\s*stream(?:\s*only)?\b|\bstream\s*only\b|\b\d{1,2}%\s*vat\b|\b(?:read|see)\s*(?:item\s*)?description\b|\bdate\s*tbd\b|\bwave\s*\d\b|\bmsrp\s*deal\b|\b(?:release|releases|releasing|ships?|shipping|limit|max|eta|due|arriving)\b[^)\]]*[)\]]/g;
// Years say which product only for the lines that repeat every year: the Poké
// Ball tins ("Pokeball Tin 2025" is not the 2022 one), the seasonal tins and
// chests, the Enhanced 2-Pack Blisters (2023, 2026).
const YEARLY =
  /world\s*championships?|collect(?:or'?s?|ion)\s*chest|trick\s*or\s*trade|calendar|advent|back\s*to\s*school|pencil|eraser|toolkit|battle\s*academy|stacking|pokemon\s*day|\bballs?\s*tins?\b|\bpok[eé]\s*-?\s*balls?\b|\bpokeball|\benhanced\b|\b(?:spring|summer|fall|autumn|winter|q[1-4])\b/;

const MONTH_DAY = new RegExp(`\\b${MONTH}\\.?\\s*\\d{1,2}(?:st|nd|rd|th)\\b`, "g");

/** Does a one-pack blister's title say it is the premium one: by the word, or by its two or three promo cards? */
export const saysPremiumBlister = (title: string): boolean => /\bpremium\b|\b(?:[23]|two|three)\s+promos?\b/i.test(title);

function signatureTokens(title: string, set: PokemonSet | null, type: TypeKey): string[] {
  const yearly = YEARLY.test(normalizeTitle(title).toLowerCase());
  // "*Limit Two per Client*", "*See Pictures for Condition*": a store's note in stars.
  let t = normalizeTitle(title).replace(SKU_BRACKET, " ").replace(/\*+[^*]*\*+/g, " ").toLowerCase();
  // Synonyms, so one product's wordings tokenise alike: "3PK" / "Triple" /
  // "Three" / "3x Booster Pack" blisters, "Collector's Box", "Collection
  // Chest" (the Collector Chest), "S&V". A blister "with either Latias/Tinkaton
  // Promo" or "Manaphy or Togetic Promo" is the assorted one: the store ships
  // one, so the choices aren't its identity.
  t = t
    // "Three Booster Blister [ONE BLISTER AT RANDOM]": one of several cards, not a one-pack blister.
    .replace(/\bone\s+(?:blister\s+)?at\s+random\b/g, " ")
    // "EX Power Trio Tin (Venusaur EX) 2016 Reprint" (CA$300) beside the first printing's US$1,300. A bare "Reprint" is the same product.
    .replace(/\b(201\d)\s*reprint\b/g, " reprint$1 ")
    .replace(/\b3\s*-?\s*p[ck]\b|\bthree\b/g, " 3 pack ")
    // "2er Pack Blister" and "3er Blister" in German, "blister 1bs" in Italian, "Blister 1 paquet" and "3 paquets" in French.
    .replace(/\b([1-3])\s*(?:er|bs|paquets?)\b/g, " $1 pack ")
    // "Blister de 3 Chaos Rising | Inglés"
    .replace(/\bblister\s+de\s+([1-3])\b/g, " blister $1 pack ")
    .replace(/\btriple\s*(?=(?:booster\s*|pack\s*)*blister|pack|booster)/g, " 3 pack ")
    .replace(/\b([23])\s*x\s*(?=(?:booster\s*)?(?:packs?\s*)?blister)/g, " $1 pack ")
    // A product's own pack count ("Great Tusk x4 Packs", "(36x Packs)"): countedUnits let it through.
    .replace(/\bx\s*(\d{1,2})\s*(?=(?:booster\s*)?packs?\b)|\b(\d{1,2})\s*x\s*(?=(?:booster\s*)?packs?\b)/g, " $1$2 ")
    .replace(/\beither\b(?:(?!\bpromo\b|\bcards?\b|\s-\s|\|).)*/g, " ")
    .replace(/\b[a-z0-9'-]+\s+or\s+[a-z0-9'-]+\s+(?=promo\b)/g, " ")
    // The promo card's number ("3 Pack Blister with Regigigas SWSH247").
    .replace(/\b(?:swsh|svp|sv|sm|xy|bw|mep)\s*-?\s*\d{3}\b/g, " ")
    .replace(/\bcollector'?s?\s*box\b/g, " box ")
    .replace(/\bcollect(?:or'?s?|ion)\s*(?:tin\s*)?chest\b/g, " collector chest ")
    // "Hidden Fates - Collector's Tin (Raichu GX)" is TCGplayer's "Hidden Fates Tin [Raichu GX]", "Kanto Power Mini Collector's Tin" the
    // mini tin: every tin is sold as a collector's tin by some shop.
    .replace(/\bcollector'?s?\s*(?=(?:tag\s*team\s*|mini\s*)?tins?\b)/g, " ")
    .replace(/\bknockout\b/g, " knock out ")
    .replace(/\bpok[eé]\s*-?\s*balls?\b/g, " pokeball ")
    .replace(/\brocket'?s\b/g, " rocket ")
    // Ascended Heroes' "First Partner Deluxe Pin Collection" and "First Partners Deluxe Pin Collection" are one product.
    .replace(/\bfirst\s+partner\s+(?=deluxe\s+pin\b)/g, " first partners ")
    // The January 2027 box: "Valentine's Day Box" to TCGplayer, "Valentine's Box" or "Valentines Collection Box" to the shops (2026-12-27).
    .replace(/\bvalentine(?:['’]?s)?(?:\s+day)?\b/g, " valentine ")
    .replace(/\bs\s*(?:&|and)\s*v\b/g, " scarlet & violet ")
    // "(Styles May Vary)": the assorted listing, as "Assorted" is.
    .replace(/\b(?:pack\s*lineup\s*)?may\s*(?:vary|differ)\b/g, " ")
    .replace(STORE_NOTE, " ");
  // Markers read from the whole title, before its punctuation goes.
  const markers: string[] = [];
  // A blister's pack count when it isn't the usual three: a single-pack, a
  // 2-pack and a 3-pack blister of the same Pokémon are three products. Both
  // word orders: "Single Pack Blister [Wooper]" and "Blister Pack - Single
  // Booster - Wooper", "2 Pack Blister" and "Two-Booster Blister". A checklane
  // is a single pack by definition and has its own token, which a single pack
  // that names its Pokémon takes too (below).
  if (type === "blister") {
    // ("… BLISTER PACKS - 1 PACK", "(1 RANDOM PACK)" too, but never a title that also says 3: "Three-Booster Blister (Single Pack)" is one
    // three-pack blister.)
    if (
      !/check\s*-?\s*lane/.test(t) &&
      !/\b(?:3|three)\s*-?\s*(?:x\s*)?(?:boosters?|packs?)\b/i.test(title) &&
      (/\bsingle\b|\b(?:one|1)\s*-?\s*(?:booster\s*)?(?:pack\s*)?blister|\b(?:1|one)\s*-?\s*booster\b/.test(t) || (/\b(?:1|one)\s*(?:random\s*)?pack\b/.test(t) && !/\b[23]\s*-?\s*(?:x\s*)?(?:booster\s*)?packs?\b/.test(t)))
    ) {
      markers.push("1pack");
    } else if (/\b(?:two|2)\s*-?\s*(?:booster\s*)?packs?\b|\b(?:two|2)\s*-?\s*boosters?\b/.test(t)) {
      markers.push("2pack");
    }
  }
  const tins = type === "tin" ? miniTinPack(t) : null;
  if (tins) markers.push(`${tins}pack`);
  // Two decks in one box, at twice the price of one: "V Battle Deck Bundle [Lycanroc V / Corviknight V]", "V Battle Decks Mewtwo vs
  // Melmetal" (C$42 to C$60). "Mewtwo V / Melmetal V" with neither word is one of the two (C$13 to C$20), and so is "Bundle Zeraora V
  // or Deoxys V".
  if (type === "deck" && /\b(?:vs|versus|bundle)\b/.test(t) && !/\bor\b|\bsingle\s+deck\b/.test(t)) markers.push("vs");
  const form = megaForm(t);
  if (form) markers.push(form);
  // "Mega Lucario Z" is another Pokemon than Mega Lucario, with products of its own (its first, March 2027, sat on an older box's
  // page). All of them are "ex", so a title that leaves the "ex" out is the same product.
  if (/\bmega\s+[a-z]+\s+z\b/.test(t)) markers.push("ex", "z");
  const special = /\bspecial\s+collection\b/.test(t);
  if (set) {
    const m = matchers();
    const own = [...m.specific, ...m.generic].find((x) => x.set.code === set.code);
    // ("Mega Chaos Rising Blister": the series' "Mega", not a Mega Evolution's.)
    if (own) t = t.replace(new RegExp(`${set.series === "Mega Evolution" ? "(?:\\bmega\\s*[:-]?\\s*)?" : ""}(?:${own.re.source})`, "gi"), " ");
    // The celebration sets' own words, whatever order a store puts them in ("30th Anniversary - Celebration Figure Collection",
    // "30th Celebration (Anniversary) Mini Tins"): the set, not which product of it.
    if (set.code === "cel30" || set.code === "cel25") t = t.replace(/\b(?:30th|25th|30c)\b|\bann(?:i|iv|iversary)?\b|\bcel(?:ebrations?|ebraciones)?\b|\bjahre\b/g, " ");
  }
  // Series prefixes and bracketed store notes ("(Release 12/9)", "[Limit 1]").
  t = t
    // Hobbiesville's "Mega Set 7 Flowing Fists" (2026-11-18): the series' set number, not a "Mega" Pokémon. Before the series
    // strip, so only "mega set <n>" goes and "Mega Charizard" keeps its word.
    .replace(/\bmega\s*set\s*-?\s*\d{1,2}\b/g, " ")
    .replace(/scarlet\s*(?:&|and)\s*violet|sword\s*(?:&|and)\s*shield|sun\s*(?:&|and)\s*moon|mega[\s-]*evolutions?/g, " ")
    .replace(/check\s*-?\s*lane/g, "checklane")
    // A numbered series is its own product: "First Partner Illustration Collection (Series 2)".
    .replace(/\bseries\s*-?\s*(\d{1,2})\b/g, " series$1 ")
    // Set codes stores prefix titles with: "ME02", "SV4.5", "SWSH12.5", "(SV8)", "[Mega ME4.0]", "SV: Black Bolt (ZSV10.5)", "M2.5".
    .replace(/\b(?:mega\s*)?(?:meg?|[rz]?sv|swsh|ss?|sm|xy)\s*-?\s*\d{1,2}(?:\.\d|pt\d|a)?\b|\bm\s*2\.5\b/g, " ")
    // Trailing dates: "- 2026-11-06", "May 22, 2026", "Dec 4th", "Jan 30th". (With no month, not the 20th, 25th and 30th, which are
    // anniversaries, nor a "1st edition".)
    .replace(/\b(?:19|20)\d\d\s*-\s*\d\d\s*-\s*\d\d\b/g, " ")
    .replace(MONTH_DAY, " ")
    .replace(/\b(?:[2-9]|1\d|2[1-46-9]|31)(?:st|nd|rd|th)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ");
  const words = new Set<string>();
  for (const raw of t.split(" ")) {
    const w = ONE_WORD.get(raw) ?? raw;
    if (!w || NOISE.has(w)) continue;
    // Counts are not identity. Nor are years ("2025 Mega Charizard X ex UPC"),
    // except for the products that come out every year (YEARLY).
    if (/^\d+$/.test(w) && !(yearly && /^(?:19|20)\d\d$/.test(w))) continue;
    if (w.length < 2 && !KEEP_SHORT.has(w)) continue;
    words.add(w);
  }
  if (special && SPECIAL_AND_PREMIUM.has([...words].sort().join("-"))) markers.push("special");
  // A blister card shows the whole family and shops name one or all of it: "Checklane Blister [Mareep/Flaaffy/Ampharos]".
  for (const [last, ...before] of FAMILIES) if (words.has(last)) before.forEach((w) => words.delete(w));
  // Every one of these Mega Evolutions is an "ex", so "Mega Charizard Tin" and "Mega Charizard ex Tin" are one tin.
  if (words.has("mega") && [...words].some((w) => MEGA_EX.has(w)) && (set || !NOT_EX.has(`${type}|${[...words].sort().join("-")}`))) words.add("ex");
  // One pack and a promo card: "Single Pack Blister [Slowpoke]" to TCGplayer and most US shops, "Checklane Blister - Slowpoke" to the
  // rest. One product, so one key, and the same when no Pokemon is named. A "Premium Checklane Blister" with none is the other kind, with
  // two or three promo cards and at up to twice the price. (One that names its Pokemon needs no mark: no Pokemon is on both kinds.)
  if (type === "blister") {
    // "3-pack Checklane Blister Wimpod" (blockhousegames, EUR 19.90): a checklane holds one pack, so the count says which blister it is.
    if (words.has("checklane") && /\b3\s*-?\s*(?:booster\s*)?packs?\s*checklane\b/.test(t)) words.delete("checklane");
    if (markers.includes("1pack")) markers[markers.indexOf("1pack")] = "checklane";
    const names = [...words].some((w) => !DESCRIPTORS.has(w) && !BLISTER_CARD.has(w));
    if (!names && saysPremiumBlister(title) && (words.has("checklane") || markers.includes("checklane")) && !markers.includes("2pack")) markers.push("premium");
  }
  return [...new Set([...words, ...markers])].sort();
}

// Two spellings of one word: "World Championships Deck", "Deck Crafters Collection", "Trainers Toolkit", "Tech Stickers".
const ONE_WORD = new Map([
  ["championships", "championship"],
  ["crafters", "crafter"],
  ["trainers", "trainer"],
  ["stickers", "sticker"],
  ["folios", "folio"],
]);
const FAMILIES = [
  ["ampharos", "mareep", "flaaffy"],
  ["armarouge", "charcadet"],
  ["delphox", "fennekin", "braixen"],
  ["vileplume", "oddish", "gloom"],
  ["silvally", "type", "null"],
  ["wooper", "paldean"],
];
// ... but for a title that is refused as it stands (UNQUALIFIED), and the collections of 2014 and 2015, which are not the ex ones of 2026:
// "Mega Lucario Collection" (US$600 and up; Mega Lucario ex, US$55), "Mega Charizard X Collection" and "Y" (US$750 to 2,200; ex, US$35).
const NOT_EX = new Set([...UNQUALIFIED, "collection|lucario-mega", "collection|charizard-mega"]);
const MEGA_EX = new Set(
  (
    "beedrill charizard clefable darkrai diancie dragonite emboar feraligatr gardevoir gengar greninja kangaskhan latias lucario " +
    "meganium rayquaza sharpedo venusaur zeraora zygarde"
  ).split(" "),
);

// The Ultra-Premium Collections, by the Pokémon on the box. Twelve products
// were 93 pages in the 2026-09 import, split by store noise ("[MEW - 000]",
// "(Cassius Marsh Stream Only)", "Verzegeld & Authentiek"), so a UPC is
// identified by this list first and by its title's words only when no entry
// matches. Order matters: "Mega Charizard X" before "Charizard". A 30th
// Celebration UPC that names neither Day nor Night (or both) is too vague to
// file. `sets`: the set whose only UPC this is, for titles that name the set
// but not the Pokémon ("Phantasmal Flames Ultra Premium Collection").
const UPC_CANON: { key: string; name: string; re: RegExp; sets?: string[] }[] = [
  { key: "30th-day", name: "30th Celebration Ultra-Premium Collection (Day)", re: /\b(?:30th|celebration)\b[^|]*\b(?:day|espeon)\b|\b(?:day|espeon)\b[^|]*\b30th\b/ },
  { key: "30th-night", name: "30th Celebration Ultra-Premium Collection (Night)", re: /\b(?:30th|celebration)\b[^|]*\b(?:night|umbreon)\b|\b(?:night|umbreon)\b[^|]*\b30th\b/ },
  { key: "mega-charizard-x", name: "Mega Charizard X ex Ultra-Premium Collection", re: /\bmega\s*-?\s*(?:charizard|glurak)|\b(?:charizard|glurak)\s*-?\s*x\b/, sets: ["me2"] },
  { key: "charizard", name: "Charizard Ultra-Premium Collection", re: /\bcharizard\b|\bglurak\b/, sets: ["swsh11"] },
  { key: "zacian-zamazenta", name: "Zacian & Zamazenta Ultra-Premium Collection", re: /\bzacian\b|\bzamazenta\b/ },
  { key: "arceus", name: "Arceus VSTAR Ultra-Premium Collection", re: /\barceus\b/ },
  { key: "mew", name: "Scarlet & Violet—151 Ultra-Premium Collection", re: /\bmew\b/, sets: ["sv3pt5"] },
  { key: "terapagos", name: "Terapagos ex Ultra-Premium Collection", re: /\bterapagos\b/ },
  { key: "greninja", name: "Greninja ex Ultra-Premium Collection", re: /\bgreninja\b/ },
  { key: "moltres", name: "Team Rocket's Moltres ex Ultra-Premium Collection", re: /\bmoltres|\brocket/ },
  { key: "celebrations", name: "Celebrations Ultra-Premium Collection", re: /\bcelebrations\b|\b25th\b/, sets: ["cel25"] },
  { key: "hidden-fates", name: "Hidden Fates Ultra-Premium Collection", re: /\bhidden\s*fates\b|\brayquaza\b/, sets: ["sm115"] },
];
/** The twelve curated UPC product names (the guides list only these, never a store-noise duplicate). */
export const UPC_NAMES: readonly string[] = UPC_CANON.map((c) => c.name);
const UPC_30TH = /\b30(?:th|e|eme)\b|\b30\s*(?:\.?\s*[ºo]\b|years?\b|jahre\b)|\bcelebration\b(?!s)/;

/** The curated UPC a title names, "vague" for a 30th Celebration UPC that doesn't say which, or null. */
function canonicalUpc(t: string, set: PokemonSet | null): (typeof UPC_CANON)[number] | "vague" | null {
  const s = t.toLowerCase().replace(SKU_BRACKET, " ");
  const thirtieth = set?.code === "cel30" || UPC_30TH.test(s);
  if (thirtieth) {
    const day = UPC_CANON[0].re.test(s) || /\b(?:day|espeon)\b/.test(s);
    const night = UPC_CANON[1].re.test(s) || /\b(?:night|umbreon)\b/.test(s);
    if (day !== night) return day ? UPC_CANON[0] : UPC_CANON[1];
    return "vague";
  }
  for (const c of UPC_CANON.slice(2)) if (c.re.test(s) || (set && c.sets?.includes(set.code))) return c;
  return null;
}

// The First Partner Illustration Collection (2026): three series, each sold as the collection and, by shops that open it, as the promo
// pack inside it ("Series 3 Booster Pack": 3 of its 9 promo cards, $14.95, on the page of a $26 collection). Shops word it a dozen ways
// ("First Partners …", "Serie 2", "S3", "First Partner Collection 2026", "30th Anniversary - First Partner …"), which made ten pages of
// three products, so it is read by its series and not by its other words.
const FIRST_PARTNER_KEY = /^collection\|-\|first-(illustration-)?partner-series([1-9])$/;

/** That collection's key, "vague" when the title names no series or more than one, or null when it is another product. */
function firstPartner(title: string): string | null {
  // The whole title: a shop's "| (Series 3)" is a last segment that stripFiller drops.
  const s = normalizeTitle(title).toLowerCase();
  if (!/\bfirst\s*partners?\b/.test(s) || /\bpin\b/.test(s)) return null;
  const SERIES = /\b(?:series?|vol(?:ume)?\.?)\s*-?\s*([1-9])\b|\bs([1-9])\b/g;
  const series = new Set([...s.matchAll(SERIES)].map((m) => m[1] ?? m[2]));
  if (!series.size) return /\billustration/.test(s) ? "vague" : null;
  if (series.size > 1) return "vague";
  const rest = s.replace(SERIES, " ");
  // One pack, not "(2 Packs)": the collection's own two boosters. A year is no count ("Collection 2026 Series 2 Booster Pack").
  const pack = /\bpack\b/.test(rest) && !/\b(?:\d{1,2}|two|three)\s*x?\s*-?\s*(?:booster\s*)?packs?\b/.test(rest);
  return `collection|-|first-${pack ? "" : "illustration-"}partner-series${[...series][0]}`;
}

function firstPartnerName(groupKey: string): string | null {
  const m = FIRST_PARTNER_KEY.exec(groupKey);
  if (!m) return null;
  return m[1] ? `First Partner Illustration Collection (Series ${m[2]})` : `First Partner Illustration Collection Series ${m[2]} Booster Pack`;
}

/** The fixed name of a curated product key (a UPC, a First Partner collection, or a Japanese section product), or null. The importer applies it on full runs. */
export function canonicalName(groupKey: string): string | null {
  return UPC_CANON.find((c) => `upc|${c.key}` === groupKey)?.name ?? firstPartnerName(groupKey) ?? jaCanonicalName(groupKey) ?? oneOfTwoName(groupKey);
}

export interface SealedIdentity {
  groupKey: string;
  type: TypeKey;
  typeLabel: string;
  set: PokemonSet | null; // an ENGLISH set; null for every Japanese product (jaSet)
  setCode: string | null; // what the product row stores: the English set's code, "ja-<code>" for a Japanese set, or null
  jaSet?: JapaneseSet; // the Japanese section's products only (identifyJapanese)
  name: string; // display name for a NEW product row
  slugBase: string; // preferred slug for a NEW product row
}

export type Rejection =
  | "foreign"
  | "not-sealed"
  | "accessory"
  | "multiple"
  | "retail-edition"
  | "not-pokemon"
  | "unclassified"
  | "no-set"
  | "vague";

export function slugify(s: string): string {
  return normalizeTitle(s)
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 90)
    .replace(/-+$/g, "");
}

// SEO tails some stores append after a dash: "… – Chaos Rising Expansion, 3
// Booster Packs with Charmeleon Promo Card, Collectible Trading Card Game Set".
const SEO_TAIL = /\b(?:collectible|collectable|expansion|card\s*game\s*set|great\s*gift|for\s*(?:kids|fans|collectors))\b/i;

/**
 * A title without its filler: trailing " | …" segments that name no product
 * ("| Pokemon TCG", "| Hobby Collectors Australia", "| 30th Anniversary") and
 * SEO tails after a dash. Leading segments stay ("Pokemon TCG | Kingdra ex
 * Special Collection"), and so does any segment with a product word in it.
 */
function stripFiller(t: string): string {
  let segs = t.split(/\s\|\s/);
  if (segs.length > 1) {
    let last = segs.length - 1;
    while (last > 0 && classify(segs[last]) === null && !detectSet(segs[last])) last--;
    segs = segs.slice(0, last + 1);
  }
  const parts = segs.join(" ").split(/\s-\s/);
  while (parts.length > 1 && parts[parts.length - 1].length >= 20 && SEO_TAIL.test(parts[parts.length - 1]) && classify(parts.slice(0, -1).join(" - "))) parts.pop();
  return parts.join(" - ");
}

// Store notes that appear unbracketed in names: "MAX 1 PER CUSTOMER", "Pre
// Order", "Presale", "WEBSTORE", "Date TBD", "Local Pickup Only", "Livestream
// Only", "In-Store Only", "Brand New", "Factory Sealed", "English Ver", a
// trailing ISO date, "Wave 2", "0% VAT".
const NAME_NOTE = new RegExp(
  [
    "\\b(?:max(?:imum)?\\s*)?\\d*\\s*(?:x\\s*)?per\\s*(?:customer|household|person|order|account)\\b",
    "\\blimit\\s*(?:of\\s*)?\\d+\\b",
    "\\bpre[\\s-]?orders?\\b",
    "\\bpresale\\b",
    "\\bwebstore\\b",
    "\\bdate\\s*tbd\\b",
    "\\btbd\\b",
    "\\b(?:local|in[\\s-]*store)\\s*pick[\\s-]*ups?(?:\\s*only)?\\b",
    "\\bpick[\\s-]*up\\s*only\\b",
    "\\blive\\s*-?\\s*stream(?:\\s*only)?\\b",
    "\\bstream\\s*only\\b",
    "\\bin[\\s-]*store\\s*only\\b",
    "\\bmsrp\\s*deal\\b",
    "\\b\\d{1,2}%\\s*vat\\b",
    "\\b(?:read|see)\\s*(?:item\\s*)?description\\b",
    "\\bwave\\s*\\d\\b",
    "\\bbrand\\s*new\\b",
    "\\b(?:official\\s*)?factory\\s*sealed\\b",
    "\\bsealed\\b",
    "\\benglish\\s*ver(?:sion)?\\b",
    "\\b(?:19|20)\\d\\d-\\d\\d-\\d\\d\\b",
  ].join("|"),
  "gi",
);
// Brackets that hold nothing but an edition marker or a store note.
const NAME_BRACKET_NOISE =
  /\s*[([]\s*(?:pok[eé]mon|english|eng|en|anglais|ingl[eé]s|englisch|inglese|english\s*ver(?:sion)?|sealed|new|upc|live|presale|pre[\s-]?orders?|in\s*stock|instock|(?:19|20)\d\d-\d\d-\d\d)\s*[)\]]\s*/gi;
// A trailing segment that is the store's category, not the product: "- Pokemon
// TCG", "- Pokémon Products", "- Scarlet & Violet Products English / No".
const NAME_TAIL =
  /\s*[-–—|:]\s*(?:(?:the\s+)?pok[eé]mon(?:\s*tcg)?|tcg|(?:(?:scarlet\s*&\s*violet|sword\s*&\s*shield|sun\s*&\s*moon|mega\s*evolution|pok[eé]mon(?:\s*tcg)?)\s*)?products?\b[^-–—|]*|english|new|sealed|pre-?order|tbd)\s*$/i;

const ACRONYMS = new Set(["TCG", "ETB", "UPC", "GX", "V", "VMAX", "VSTAR", "PC", "XY", "SV", "ME", "SWSH", "SM", "HS", "BW", "DX", "II", "III"]);
const SMALL_WORDS = new Set(["of", "and", "the", "a", "an", "in", "on", "with", "&"]);

/**
 * An ALL-CAPS name in title case ("PALDEA PALS MINI TIN" → "Paldea Pals Mini
 * Tin"), keeping the game's acronyms. "EX" is upper-case in the XY era (an XY
 * set, or "XY" in the name: "XY Mega Mewtwo EX Box") and "ex" since Scarlet &
 * Violet.
 */
export function titleCase(t: string): string {
  const xyEra = detectSet(t)?.series === "XY" || /\bxy\b/i.test(t);
  return t.replace(/[\p{L}\p{N}'’]+/gu, (w, i: number) => {
    const up = w.toUpperCase();
    if (ACRONYMS.has(up)) return up;
    // A set code inside a name: "SV3.5 Zapdos ex Collection".
    if (/^(?:SV|ME|SWSH|SM|XY|BW|HS)\d+$/.test(up)) return up;
    if (up === "EX") return xyEra ? "EX" : "ex";
    const low = w.toLowerCase();
    // "of", "the"… stay small except at the start or after a separator ("- The Don").
    if (i > 0 && SMALL_WORDS.has(low) && !/[-–—:(\[|]\s*$/.test(t.slice(0, i))) return low;
    return low.replace(/^\p{L}/u, (c) => c.toUpperCase());
  });
}

/** Is a name shouted? Two or more words of three letters in capitals, and most such words are. */
function isAllCaps(t: string): boolean {
  const words = (t.match(/\p{L}{3,}/gu) ?? []).filter((w) => !ACRONYMS.has(w.toUpperCase()));
  const caps = words.filter((w) => w === w.toUpperCase());
  return caps.length >= 2 && caps.length >= words.length * 0.6;
}

/**
 * The store's title, tidied into a product name (for collections, tins, …).
 * Idempotent: the importer re-runs it over every stored name on a full run.
 */
export function cleanName(title: string): string {
  let t = decodeEntities(title)
    .replace(/[\u2063\u200b\u200c\u200d\ufeff]/g, "")
    .replace(/\u00a0/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  // Store notes first, so a lead-in they hid ("(Local Pickup Only) Pokemon
  // Scarlet & Violet: …", "WEBSTORE 1 PER CUSTOMER Pokémon TCG: …") is at the
  // start when the lead-in strips run.
  t = t
    .replace(SKU_BRACKET, " ")
    .replace(NAME_BRACKET_NOISE, " ")
    // Bracketed store notes: "(Pre-Order)", "(Ships 12/9)", "[Limit 2]", "(One Per Customer)",
    // "[PRE-ORDER DELAYED]", "(Delayed)", "(Backorder)".
    // Whole words only: "[Unlimited Edition]", "(Metal Coin)" and
    // "(World Championships 2023)" are part of the name.
    .replace(/\s*[([][^)\]]*(?:\bpre[-\s]?orders?|\breleas|\bships?\b|\beta\b|\blimit|\barriv|\bper\s*(?:customer|household|order|person)\b|\bstream\s*only|\bpick[\s-]*up|\bmsrp|\bmax\s*\d|\bdelay|\bback[-\s]?order)[^)\]]*[)\]]\s*/gi, " ")
    .replace(/\*+[^*]*\*+/g, " ")
    .replace(NAME_NOTE, " ")
    .replace(/\(\s*\)|\[\s*\]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  t = t
    // "Pokémon TCG:" / "Pokémon -" lead-ins go; "Pokémon GO", "Pokémon Center",
    // "Pokémon Collector Chest", "Pokémon Day", "Pokémon World Championships"
    // and "Pokémon Trainer's Toolkit" are names.
    .replace(/^\s*(?:the\s+)?pok[eé]mon(?!\s*(?:go|center|centre|collector|day|world|trainer)\b)\s*(?:tcg|trading\s*card\s*game)?\s*[:\-–—|]?\s*/i, "")
    .replace(/^\s*(?:tcg|ptcg)\s*[:\-–—|]\s*/i, "")
    // A leading set code or series name: "(SV4.5) …", "ME02 - …", "ME Lumiose
    // City …", "Scarlet & Violet - …". ("XY Elite Trainer Box" is a name.)
    .replace(/^\s*[([]?\s*(?:me|sv|swsh|sm|xy)\s*-?\s*\d{1,2}(?:\.\d|pt\d)?\s*[)\]]?\s*[:\-–—|]?\s*/i, "")
    .replace(/^\s*(?:me|sv|swsh|sm)\s*[:\-–—|]?\s+(?=[a-z])/i, "")
    .replace(/^\s*(?:scarlet\s*(?:&|and)\s*violet|sword\s*(?:&|and)\s*shield|sun\s*(?:&|and)\s*moon|mega\s*evolution|xy)\s*(?:(?:me|sv|swsh|sm|xy)?\s*-?\s*\d{1,2}(?:\.\d)?)?\s*[:\-–—|]\s*/i, "")
    .replace(/\s+/g, " ");
  // Trailing " | Pokemon TCG" / " | <store name>": segments after a bar that
  // name no product.
  const segs = t.split(/\s\|\s/);
  if (segs.length > 1) {
    let last = segs.length - 1;
    while (last > 0 && classify(segs[last]) === null) last--;
    t = segs.slice(0, last + 1).join(" | ");
  }
  t = t.replace(NAME_TAIL, "").replace(NAME_TAIL, "");
  // A set named twice ("Paradox Rift 3 Pack Blister - Paradox Rift", "… Radiant
  // Eevee — Pokémon GO"): the trailing repeat is a store's category suffix.
  const set = detectSet(t);
  if (set) {
    const own = [...matchers().specific, ...matchers().generic].find((x) => x.set.code === set.code);
    if (own && (normalizeTitle(t).match(new RegExp(own.re.source, "gi")) ?? []).length >= 2) {
      // The matcher reads accent-folded text; the name still has its "é".
      t = t.replace(new RegExp(`\\s*[-–—|:]\\s*(?:pok[eé]mon\\s*)?(?:tcg\\s*)?(?:${own.re.source.replace(/e/g, "[eé]")})\\s*$`, "i"), "");
    }
  }
  t = t
    .replace(/(?:\s*[-–—|:]\s*){2,}/g, " - ")
    .replace(/\s+/g, " ")
    .replace(/^[\s:\-–—|,]+|[\s:\-–—|,]+$/g, "")
    .trim();
  if (isAllCaps(t)) t = titleCase(t);
  return t.length >= 4 ? t : decodeEntities(title).trim();
}

/**
 * Identify a store title as a comparable Pokémon sealed product.
 *
 * `strict` is for titles read from a collection that isn't Pokémon-specific
 * ("pre-orders", "booster-boxes"): those must say "Pokémon" outright, since a
 * set name alone could be another game's.
 */
// A store's category label in front of the name, never part of it: "Poke: Celebrations Collector Chest", "English TCG: Lumiose
// City Mini Tin". Left in, the label became one of the product's signature words and the listing a one-store twin of the real
// product, missing from its comparison (2026-11-03). "Pokémon:" / "TCG:" lead-ins are cleanName's; this one runs before
// identification so the groupKey agrees too.
const STORE_PREFIX = /^\s*(?:poke|english\s*tcg)\s*[:\-–—|]\s*/i;

// A blister that says it holds three packs, in any of the ways shops do.
const SAYS_THREE_PACKS = /\b3\s*-?\s*(?:x\b|er\b|p[ck]\b|packs?\b|paquets?\b|boosters?\b|blisters?\b)|\bthree\b|\btriple\b|\btri\s*-?\s*pack\b|\bx\s*3\b|\bblister\s+de\s+3\b/i;

export function identify(title: string, opts: { strict?: boolean } = {}): SealedIdentity | Rejection {
  title = fixSpelling(title.replace(STORE_PREFIX, ""));
  // "S&V" is Scarlet & Violet; a trailing " | Pokemon TCG" / " | <store>" is
  // filler (stripFiller) that would otherwise read as the title's words.
  // ("Mega Evolutions Mini Tin" is the Mega Evolution series, not XY Evolutions; nor are Sword & Shield's "Eevee Evolutions"
  // tins and Premium Collection, which sat on that set's page.)
  const t = stripFiller(
    normalizeTitle(title)
      .replace(/\bS\s*(?:&|and|\/)\s*V\b/gi, "Scarlet & Violet")
      .replace(/\bMega[\s-]*Evolutions\b/gi, "Mega Evolution")
      .replace(/\bEevee\s+Evolutions\b/gi, "Eevee Evolution")
      // "Pokemon: Perfect Order - Booster: Box [ME03]" (meeplesandbeyond), before any rule on half, enhanced or 18-pack boxes reads it.
      .replace(/\bbooster\s*:\s*(?=(?:box|display))/gi, "Booster ")
      // A Canadian shop's note on single mini tins: "Mini Tin - Espeon (No Sealed Displays)".
      .replace(/\(?\s*\bno\s+sealed\s+displays?\b\s*\)?/gi, " ")
      // A protective case thrown in with ONE box, which read as a case of ten: "Celebrations Elite Trainer Box (Free ETB Case)", "Lost
      // Origin Elite Trainer Box (ETB) with Soft Case".
      .replace(/\(\s*free\s+(?:etb\s+)?case\s*\)|\bwith\s+soft\s+case\b/gi, " "),
  );
  if (!t) return "unclassified";
  if (FOREIGN.test(t) || LANG_NAMES_RE.test(normalizeTitle(title)) || LAST_CODE.test(decodeEntities(title).trim())) return "foreign";
  if ((FOREIGN_EDITION.test(t) || FRENCH_ACCENT.test(title) || CHINESE_FIRST_PARTNER.test(t)) && !SAYS_ENGLISH.test(title)) return "foreign";
  if (NOT_SEALED.test(t) || DAMAGED.test(normalizeTitle(title)) || GRADED.test(normalizeTitle(title)) || WORLDS_CARD.test(normalizeTitle(title))) return "not-sealed";
  if (ACCESSORY.test(t)) return "accessory";
  if (BINDER.test(t) && !/binder\s*collection/i.test(t)) return "accessory";
  if (merch(t)) return "accessory";
  if (MULTIPLE.test(t) || twoProducts(t) || countedUnits(t)) return "multiple";

  // In a store's Pokémon collection the collection itself says it's Pokémon
  // (stores routinely drop the word: "Charizard ex Premium Collection"). In any
  // other collection the title must say so.
  if (OTHER_GAME.test(t)) return "not-pokemon";
  if (opts.strict && !POKEMON_WORD.test(t)) return "not-pokemon";
  let set = detectSet(t);

  // "Top Trainer Box" is a German shop's Elite Trainer Box, "Paradoxrift" the German Paradox Rift: the German edition, unless the
  // title says English ("Pitch Black - Top Trainer Box - englisch").
  if (/\btop[\s-]*trainer[\s-]*box\b|\bparadoxrift\b/i.test(t) && !SAYS_ENGLISH.test(title)) return "foreign";

  const type = classify(t);
  if (!type) return "unclassified";
  if ((type === "booster-pack" || type === "sleeved-booster") && packsTogether(t)) return "multiple";
  if (type === "tin" && !miniTinPack(t) && TINS_TOGETHER.test(t)) return "multiple";
  const info = TYPE_BY_KEY.get(type)!;

  if (info.kind === "set") {
    if (!set) return "no-set";
    if (RETAIL_EDITION.test(t)) return "retail-edition";
    // "Prismatic Evolutions Booster Box (36 Packs)": the set has no booster
    // box, so this is a store's bundle of loose packs.
    if ((type === "booster-box" || type === "booster-box-case") && set.noBoosterBox) return "multiple";
    // "Booster Bundle - Temporal Forces, Twilight Masquerade & Stellar Crown", "Pitch Black + Chaos Rising Booster Box Duo", "Black
    // Bolt / White Flare Booster Bundle": several boxes, or a choice of one. It was filed under whichever name came first in our list.
    if (setsNamed(t) > 1) return "multiple";
    return {
      groupKey: `${set.code}|${type}`,
      type,
      typeLabel: info.label,
      set,
      setCode: set.code,
      name: `${set.name} ${info.label}`,
      slugBase: slugify(`${set.slug} ${info.label}`),
    };
  }

  // A series name on a collection, tin, blister or deck ("Sword & Shield
  // Checklane Blister - Grookey", "Scarlet & Violet Ultra Premium Collection -
  // Terapagos") is the era, not the set: stores add it and drop it at random,
  // and the same product then split into two pages. Nor does "Base" keep it:
  // "Scarlet & Violet Base Set 3 Pack Blister - Arcanine" and "Scarlet &
  // Violet 3 Pack Blister - Arcanine" are one product, filed by its Pokémon.
  // It stays when the title names nothing else ("Mega Evolution 3 Pack
  // Blister", "Scarlet & Violet Checklane Blister" are the base set's, not
  // vague).
  if (set?.generic && signatureTokens(t, set, type).some((w) => !DESCRIPTORS.has(w))) set = null;
  if (type === "upc") {
    const canon = canonicalUpc(t, set);
    if (canon === "vague") return "vague";
    if (canon) {
      return { groupKey: `upc|${canon.key}`, type, typeLabel: info.label, set, setCode: set?.code ?? null, name: canon.name, slugBase: slugify(canon.name) };
    }
  }
  if (type === "collection") {
    const key = firstPartner(title);
    if (key === "vague") return "vague";
    if (key) {
      const name = firstPartnerName(key)!;
      return { groupKey: key, type, typeLabel: info.label, set: null, setCode: null, name, slugBase: slugify(name) };
    }
  }
  const tokens = signatureTokens(t, set, type);
  // The lines whose shops never settled on one wording are read by the maker's own list of products (lib/product-lines.ts).
  const line = lineProduct(t, type, set?.code ?? null, tokens);
  if (typeof line === "string") return line;
  const why = line ? null : vagueTokens(t, set, type, tokens);
  if (why) return why;
  const product = line ?? sameProduct({ type, set: set?.code ?? null, signature: tokens.join("-") }, SAYS_THREE_PACKS.test(t));
  const name = cleanName(title);
  return {
    groupKey: `${product.type}|${product.set ?? "-"}|${product.signature}`,
    type: product.type,
    typeLabel: TYPE_BY_KEY.get(product.type)!.label,
    set: product.set ? SET_BY_CODE.get(product.set)! : null,
    setCode: product.set,
    name,
    slugBase: slugify(name),
  };
}

/** "vague" when what is left of a title doesn't say which collection, tin, blister, deck or UPC it is, else null. */
function vagueTokens(t: string, set: PokemonSet | null, type: TypeKey, tokens: string[]): "vague" | null {
  // "30th Celebration Box Set", "30th Celebration 3 Blister": which of its products?
  if (set?.code === "cel30" && !tokens.length) return "vague";
  // A set's blister that says neither how many packs nor which card. Shops that leave both out mean the one-pack hanger: 24 of the 25
  // in stock on 22 December cost half the 3-pack or less, and one was the "cheapest" on a page of 68 shops (C$7 against C$24.99).
  // Nor does "Blister & Coin" (C$7): the one-pack or the checklane blister.
  if (type === "blister" && set && !SAYS_THREE_PACKS.test(t) && (!tokens.length || (/\bcoin\b/i.test(t) && !/\b[12]pack\b|\bchecklane\b/.test(tokens.join(" "))))) return "vague";
  // Pokemon GO's Special Collections are Team Instinct's, Mystic's and Valor's; its Premium Collection is Radiant Eevee's, at twice
  // the price. A "Pokemon GO Special Collection" that names no team is one of three.
  if (type === "collection" && set?.code === "pgo" && !tokens.length && !/\bpremium\b/i.test(t)) return "vague";
  // "Mega Evolution Ultra Premium Collection" names a series, not which UPC.
  if ((!set || (type === "upc" && set.generic)) && !tokens.some((w) => !DESCRIPTORS.has(w))) return "vague";
  // For the Pokémon sold as both a Special and a Premium Collection, a
  // collection naming neither, and no set, could be either: Beaches TCG's
  // "Pokemon - Charizard Ex Box" is, by its photo, the Special Collection, and
  // four "Charizard EX Box" listings at C$360 and up were filed as the Premium
  // Collection with it (2026-10-19). ("Special Collection" adds a marker, so the
  // key no longer matches; "Super-Premium" keeps the word "super"; a set's own
  // box, "Evolutions Charizard EX Box" or "Crown Zenith Pikachu VMAX Box", is
  // named by its set.)
  if (type === "collection" && !set && SPECIAL_AND_PREMIUM.has(tokens.join("-")) && !/\bpremium\b/i.test(t)) return "vague";
  if (!set && UNQUALIFIED.has(`${type}|${tokens.join("-")}`)) return "vague";
  return null;
}

/** The booster box of a booster pack's set, or null for any other product and for a set that has none. English only. */
export function boxOfPack(id: SealedIdentity): SealedIdentity | null {
  if (id.type !== "booster-pack" || !id.set || id.set.noBoosterBox) return null;
  const { label } = TYPE_BY_KEY.get("booster-box")!;
  return {
    groupKey: `${id.set.code}|booster-box`,
    type: "booster-box",
    typeLabel: label,
    set: id.set,
    setCode: id.set.code,
    name: `${id.set.name} ${label}`,
    slugBase: slugify(`${id.set.slug} ${label}`),
  };
}

export function isIdentity(x: SealedIdentity | Rejection): x is SealedIdentity {
  return typeof x === "object";
}

// ── the Japanese section ─────────────────────────────────────────────────────
//
// identify() refuses every Japanese title ("foreign"), and still does: an
// English product's page never carries a Japanese price. identifyJapanese()
// reads the titles identify() refused as foreign and files Japanese booster
// boxes and packs as products of their own, keyed "ja-<code>|<type>"
// ("ja-sv8a|jp-booster-box"), with types whose labels say "Japanese". It is as
// strict as identify() and stricter where Japanese product is easy to confuse:
//
//   • The title must SAY it is Japanese: the word (in English or a European
//     store's language), "JP"/"JPN", or Japanese kana. A set code alone is not
//     enough: Korean editions carry the same codes and names, and are cheaper.
//   • Any other language named beside it (Korean, Chinese, Thai, English…), or
//     an Asia-only line (Gem Packs, slim packs), and it is refused.
//   • Booster boxes and booster packs only, of a set in JA_SETS, named by its
//     code ("SV8a") or its English name ("Terastal Festival ex"). A title that
//     names two sets, or whose code and name disagree, is refused. Cases, half
//     boxes, special boxes, decks and collections are refused.
//   • Every gate identify() applies to English titles (singles, slabs,
//     accessories, lots and multiples, damaged or opened product, other games,
//     retailer editions) applies here too.

const JA_MARKER =
  /[぀-ヿ]|\b(?:japanese|japan|jpn|jap|jp|japonais|japonaise|japanisch\w*|giapponese|japones|japons|japans|japanse)\b/i;
// Other editions and markets. "English" too: "Japanese & English" is not one product.
const JA_OTHER_LANGUAGE = new RegExp(
  [
    "[\\uac00-\\ud7af\\u0e00-\\u0e7f]",
    "\\b(?:korean|kor|coreen|coreenne|koreanisch\\w*|coreano|koreaans|chinese|chn|chs|cht|chinois|chinoise|chinesisch\\w*|cinese|chino|chinees|vereinfacht\\w*|simplified|traditional|traditionnel|mandarin|cantonese|thai|indonesian|indonesisch|asia|asian|kr|cn|english|eng|anglais|englisch|ingles|inglese|engels)\\b",
    "[(\\[]\\s*(?:kr|kor|cn|sc|tc|th|id|en|eng)\\s*[)\\]]",
    "\\bslim\\b|\\bgem\\s*packs?\\b|\\bmid-?\\s*autumn\\b",
  ].join("|"),
  "i",
);
// A Pokémon Center Japan regional or exclusive box, a special box or set, a deck: not a set's booster box.
const JA_NOT_A_BOX = /\bpokemon\s*cent(?:er|re)\b|\bspecial\s*(?:box|set)\b|\bpremium\s*(?:trainer\s*)?box\b|\bdeck\s*build\b|\bstart(?:er)?\s*(?:deck|set)\b|\bgift\s*box\b|\bcollection\s*box\b/i;
// Lots ("Booster Box 8x Lot", "2 box lot", a Spanish shop's "Pack 5 Sobres Pokemon Abyss Eye - Japones"): several units at one price.
const JA_LOT = /\blots?\b|\bpack\s*(?:de\s*)?\d+\s*sobres\b/i;
// A French shop's box: "Boîte de 10 boosters japonais – Mega Dream" (€150 on the page of a pack).
const JA_FRENCH_BOX = /\bboite\s*de\s*\d+\s*boosters?\b/gi;
// A box named by its packs: "High Class Pack VSTAR Universe Box S12a" (C$499.99 on the pack's page), "Expansion Pack Ninja Spinner Box",
// "151 sv2a - Booster Pack Box JAP 20 bustine". Not "Booster Pack/Box", a choice, nor "Japanese Box Single Packs".
const JA_PACK_BOX = /\b(?:high\s*class|expansion|booster)\s*packs?\b(?!\s*\/)[^/]*\bbox\b/i;

interface JaMatcher {
  set: JapaneseSet;
  code: RegExp;
  name: RegExp | null;
  len: number;
}

let JA_MATCHERS: JaMatcher[] | null = null;

function jaMatchers(): JaMatcher[] {
  if (JA_MATCHERS) return JA_MATCHERS;
  JA_MATCHERS = JA_SETS.map((set) => {
    // "sv8a" → SV8a, SV-8a, SV 8a, SV08a; "m2" never matches "M2a" (the letter is a word character, so \b fails).
    const m = /^([a-z]+)(\d+)([a-z]?)$/.exec(set.code)!;
    const code = new RegExp(`\\b${m[1]}\\s*-?\\s*0?${m[2]}\\s*${m[3]}\\b`, "i");
    const sources = set.nameless ? [...(set.aliases ?? [])] : [`\\b${nameRe(set.name)}\\b`, ...(set.aliases ?? [])];
    const name = sources.length ? new RegExp(sources.map((x) => `(?:${x})`).join("|"), "i") : null;
    return { set, code, name, len: set.name.length };
  });
  return JA_MATCHERS;
}

/**
 * The Japanese set a title names, "conflict" when it names two (two codes, two names, or a code and a different name), or null.
 * Names are matched longest first, and a name inside a longer one is the longer one's ("Mega Dream ex" is not "Mega Brave").
 */
export function detectJaSet(title: string): JapaneseSet | "conflict" | null {
  const t = normalizeTitle(title);
  const byCode = new Set(jaMatchers().filter((m) => m.code.test(t)).map((m) => m.set));
  if (byCode.size > 1) return "conflict";
  const byName: JapaneseSet[] = [];
  let rest = t;
  for (const m of [...jaMatchers()].sort((a, b) => b.len - a.len)) {
    if (m.name && m.name.test(rest)) {
      byName.push(m.set);
      rest = rest.replace(new RegExp(m.name.source, "gi"), " ");
    }
  }
  if (byName.length > 1) return "conflict";
  const code = [...byCode][0] ?? null;
  const name = byName[0] ?? null;
  if (code && name && code !== name) return "conflict";
  return code ?? name;
}

/** Does the title say it is Japanese product (and nothing else)? */
export function isJapaneseTitle(title: string): boolean {
  const t = normalizeTitle(title);
  return JA_MARKER.test(t) && !JA_OTHER_LANGUAGE.test(t);
}

export const JA_TYPE: Partial<Record<TypeKey, TypeKey>> = { "booster-box": "jp-booster-box", "booster-pack": "jp-booster-pack" };

/** A Japanese title as a Japanese section product, or why not. See the section's header. */
export function identifyJapanese(title: string, opts: { strict?: boolean } = {}): SealedIdentity | Rejection {
  const t = stripFiller(normalizeTitle(title));
  if (!t) return "unclassified";
  if (!isJapaneseTitle(t) || !isJapaneseTitle(title)) return "foreign";
  if (NOT_SEALED.test(t) || DAMAGED.test(normalizeTitle(title)) || GRADED.test(normalizeTitle(title)) || WORLDS_CARD.test(normalizeTitle(title))) return "not-sealed";
  if (ACCESSORY.test(t) || (BINDER.test(t) && !/binder\s*collection/i.test(t)) || merch(t)) return "accessory";
  if (MULTIPLE.test(t) || twoProducts(t) || countedUnits(t) || JA_LOT.test(t)) return "multiple";
  if (OTHER_GAME.test(t)) return "not-pokemon";
  if (opts.strict && !POKEMON_WORD.test(t)) return "not-pokemon";
  if (RETAIL_EDITION.test(t)) return "retail-edition";
  if (JA_NOT_A_BOX.test(t)) return "unclassified";
  // The type words, read without the language words: "Booster Box (Japans)" is a booster box.
  const english = classify(t.replace(JA_FRENCH_BOX, "booster box").replace(new RegExp(JA_MARKER.source, "gi"), " "));
  const type = english ? JA_TYPE[english === "booster-pack" && JA_PACK_BOX.test(t) ? "booster-box" : english] : undefined;
  if (!type) return "unclassified";
  if (type === "jp-booster-pack" && packsTogether(t)) return "multiple";
  const set = detectJaSet(t);
  if (set === "conflict") return "vague";
  if (!set) return "no-set";
  const info = TYPE_BY_KEY.get(type)!;
  return {
    groupKey: `${jaSetCode(set)}|${type}`,
    type,
    typeLabel: info.label,
    set: null,
    setCode: jaSetCode(set),
    jaSet: set,
    name: jaName(set, type),
    slugBase: slugify(`${set.slug} ${set.code} japanese ${type === "jp-booster-box" ? "booster box" : "booster pack"}`),
  };
}

/** A Japanese product's fixed name: "Terastal Festival ex Japanese Booster Box (SV8a)". Never re-cleaned (canonicalName). */
function jaName(set: JapaneseSet, type: TypeKey): string {
  return `${set.name} Japanese ${type === "jp-booster-box" ? "Booster Box" : "Booster Pack"} (${displayCode(set)})`;
}

/** The fixed name of a Japanese product key ("ja-sv8a|jp-booster-box"), or null. */
function jaCanonicalName(groupKey: string): string | null {
  const m = /^ja-([a-z0-9]+)\|(jp-booster-box|jp-booster-pack)$/.exec(groupKey);
  const set = m ? JA_SETS.find((x) => x.code === m[1]) : undefined;
  return m && set ? jaName(set, m[2] as TypeKey) : null;
}

/**
 * identify(), then, for a title it refused as another language, identifyJapanese(). What the importer, the store probe and
 * the eBay import call. identify() alone stays English-only: a Japanese title is never an English product.
 */
export function identifyAny(title: string, opts: { strict?: boolean } = {}): SealedIdentity | Rejection {
  const en = identify(title, opts);
  return en === "foreign" ? identifyJapanese(title, opts) : en;
}

// A title that says English in a shop's own language ("Englisch", "Inglés", "Anglais", "(EN)").
export const SAYS_ENGLISH = /\b(?:english|englisch|ingl[eé]s|anglais|inglese|engels|engelsk|eng)\b|[([]\s*en\s*[)\]]|\s-?\s*en\s*$/i;

/**
 * The store's URL handle names another language where its title does not (2026-12-17, the One Piece wrong-cheapest audit run here
 * too): a Spanish shop's "Pokémon TCG: Pitch Black Elite Trainer Box" at /products/…-oscuridad-absoluta-…-spanish, a Canadian
 * shop's duplicated listings whose handles end in Chinese "copy" (副本, 复制) and are often another product. A title that says English
 * outranks a handle copied from the shop's other-language listing. Only refuses.
 */
export function foreignByHandle(url: string, title: string): boolean {
  const m = /\/products\/([^/?#]+)/.exec(url);
  if (!m) return false;
  let h = m[1];
  try {
    h = decodeURIComponent(h);
  } catch {}
  if (/[\u3040-\u30ff\u3400-\u9fff\uac00-\ud7af]/.test(h)) return true;
  if (SAYS_ENGLISH.test(title)) return false;
  const words = h.replace(/[-_+.]+/g, " ").toLowerCase();
  return LANG_NAMES_RE.test(words) || /(?<!\b(?:the|of|and|a|to))\s(?:jp|jpn|jap|kr|cn|de|fr|pt|nl|pl|vf)\s*$/.test(words);
}

// The words for a damaged box in an address, where the hyphens are spaces.
const DAMAGED_HANDLE = /\b(?:damaged?|dented|unsealed|cosmetic|no shrink|seal tear|has a tear|imperfect (?:box|wrap))\b/;

/**
 * The store's address says the box is not as new where its title doesn't: "Pokémon TCG: Charizard EX Super Premium Collection" at
 * …-super-premium-collection-damaged (EUR 89.99), "Abyss Eye Japanese Booster Box" at …-booster-box-no-shrink. Only refuses.
 */
export function damagedByHandle(url: string): boolean {
  const handle = /^https?:\/\/[^/]+\/(?:[^?#]*\/)?([^/?#]+)\/?(?:[?#]|$)/.exec(url)?.[1] ?? "";
  return DAMAGED_HANDLE.test(handle.replace(/[-_+.]+/g, " ").toLowerCase());
}
