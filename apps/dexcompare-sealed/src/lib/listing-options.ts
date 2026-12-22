// Which of a listing's OPTIONS is the product its title names.
//
// A shop sells several things under one title and tells them apart in the option: "Case of 6", "15 Boosters (sans quotas)", "NO
// SHRINK (sans film)", "Español", "Dented Box", "In-Store Pick Up". On a single card titled after the box it came from, the options
// are a card's conditions ("Lightly Played"). Taking the cheapest option put all of those on a box's page as the box.
//
// Only Shopify's feed names its options (feeds.ts). Every other listing reads as one unnamed option, which is the product itself.
//
// Rules only refuse; what is left is priced by priceOf (importer.ts). They were written against the 24,016 listings with named
// options our shops had on 2026-12-22 (DECISIONS.md), and tests/listing-options.test.ts holds the real ones.
//
// Pure module (no DB, no fetch), like sealed-title.ts, whose words it shares.
import {
  canonicalName,
  CASE_PACKS,
  CASE_UNITS,
  detectSet,
  identifyAny,
  isIdentity,
  JA_TYPE,
  LANG_WORDS,
  normalizeTitle,
  SAYS_ENGLISH,
  TYPE_BY_KEY,
  type SealedIdentity,
  type TypeKey,
} from "./sealed-title";
import { jaSetCode } from "./sets-ja";

/** What the listing's title was read as (identifyAny). */
export type OptionProduct = Pick<SealedIdentity, "type" | "groupKey" | "set" | "jaSet">;

export type OptionFault =
  | "card" // a single card's condition or finish: the whole listing is a card
  | "language"
  | "damaged"
  | "unsealed" // opened, or sold without its shrink wrap
  | "deposit"
  | "event"
  | "pickup"
  | "other"; // several of the product, or another product

// ── reading an option ────────────────────────────────────────────────────────

const NUMBERS = ["one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve"];
const NUMBER_WORD = new RegExp(`\\b(?:${NUMBERS.join("|")})\\b`, "g");

// Set codes and numbers ("SV8", "S&V 8", "Scarlet & Violet 3.5"), and dropstore's shelf labels ("Mint (M) / Booster pack / Anime").
const SET_CODE = /\b(?:s\s*&\s*v|sv|ss|swsh|sm|xy|bw|me|m)\s*\d{1,2}(?:\.\d)?\b|\b\d{1,2}\.\d\b/g;
const SHELF_LABEL = /\b(?:box|tin|(?:booster|blister) pack)\s*(?=\/(?:[^/]*\/)?\s*anime$)/;

/**
 * An option's words in one form: lower case, accents folded, numbers in digits. Left out because they say nothing about what is
 * sold: where a loose pack came from ("(From Booster Boxes)"), a limit per customer, prices, barcodes, years, "001", set codes and
 * the set called 151.
 */
function fold(option: string): string {
  return normalizeTitle(option)
    .toLowerCase()
    .replace(/[([]\s*(?:from|limit|max(?:imum)?)\b[^)\]]*[)\]]/g, " ")
    .replace(/[$€£]\s*\d[\d.,]*|\b\d+[.,]\d{2}\s*[$€£]|^\d+[.,]\d{2}$/g, " ")
    .replace(/\b(?:\d{8,}|(?:19|20)\d{2}|0\d+|151)\b/g, " ")
    .replace(SET_CODE, " ")
    .replace(SHELF_LABEL, " ")
    .replace(NUMBER_WORD, (w) => String(NUMBERS.indexOf(w) + 1))
    .replace(/\s+/g, " ")
    .trim();
}

/** The option without its bracketed remarks: "Booster Box (6 per case)" is a box. An option that is all brackets keeps its words. */
function withoutBrackets(t: string): string {
  const bare = t.replace(/[([][^)\]]*[)\]]?/g, " ").replace(/\s+/g, " ").trim();
  return /[a-z\d]/.test(bare) ? bare : t.replace(/[()[\]]/g, " ").trim();
}

// ── a card's condition ───────────────────────────────────────────────────────

// Conditions and finishes only a card has. "Near Mint" alone is not one: shops grade boxes with it too ("Near Mint" beside "Dented").
const CARD =
  /\b(?:light(?:ly)?|moderate(?:ly)?|heav(?:y|ily)|slightly)\s*-?\s*play(?:ed)?\b|(?:^|\/\s*)(?:lp|mp|hp|dmg|played|poor)(?:\s*\/|$)|\bholofoil\b|\breverse\s*holo\b|\bnon\s*-?\s*foil\b|\b(?:psa|cgc|bgs|sgc)\s*-?\s*\d/;
// CardTrader's option on a card: language, condition, printing ("English / Good / Normal", "Giapponese / Mint / Prima edizione").
const CARDTRADER = /^[^/]+\/\s*(?:near mint|mint|excellent|good|light played|played|poor)\s*\/\s*(?:normale?|regolare|reguliere|regular|1st\s*-?\s*edition|prima edizione|1ere edition)$/;
const NEAR_MINT = /\bnear\s*mint\b|(?:^|\/\s*)nm\b/;
// Beside "Near Mint", words only a box has: sealed or new, or what is wrong with its corners.
const SAYS_BOXED = /\b(?:sealed|unopened|new|scelle|neu|nuevo|dent(?:s|ed)?|corners?)\b/;
// Types whose titles single cards are filed under ("Celebrations: Classic Collection", "Battle Academy", "World Championship Deck").
const CARD_TITLED = new Set<TypeKey>(["deck", "collection", "tin", "blister"]);

function isCard(options: string[], type: TypeKey): boolean {
  if (options.some((t) => CARD.test(t) || CARDTRADER.test(t))) return true;
  return CARD_TITLED.has(type) && options.some((t) => NEAR_MINT.test(t)) && !options.some((t) => SAYS_BOXED.test(t));
}

// ── language ─────────────────────────────────────────────────────────────────

const ENGLISH_CODE = /(?:^|\/\s*)en(?:g|gl)?(?:\s*\/|$)/;
const JAPANESE = /\b(?:japan\w*|jpn|jap|jp|japon\w*|giapponese)\b|[\u3040-\u30ff]/;
// A language's name anywhere, or its code where only a code stands: the whole value, in brackets, or after a dash at the end.
const LANGUAGE = new RegExp(
  `\\b(?:${LANG_WORDS})\\b|(?:^|[([/]\\s*|\\s-\\s*)(?:jp|kr|cn|de|deu|ger|fr|fra|es|esp|spa|it|ita|pt|nl|pl)\\s*(?:[)\\]/]|$)`,
);

function wrongLanguage(t: string, japanese: boolean): boolean {
  const english = SAYS_ENGLISH.test(t) || ENGLISH_CODE.test(t);
  if (japanese) return english || (LANGUAGE.test(t) && !JAPANESE.test(t));
  return !english && LANGUAGE.test(t);
}

// ── condition, and what is not a sale to post ────────────────────────────────

const NO_DAMAGE = /\b(?:no|non|not|without|zero)\s*-?\s*(?:rips?|tears?|damaged?|dents?|dings?|holes?|imperfections?|wear)\b|\bundamaged\b/g;
const DAMAGED =
  /\b(?:damag(?:e|ed|es|ing)|danad[ao]s?|dano|desperfectos?|gedamaged|beschadigt?|poskodovan[ao]?|udrta|dent(?:ed|s)?|ding(?:ed|s)?|creas(?:e|ed|es|ing)|crushed|torn|tears?|rip(?:s|ped)?|holes?|scheur(?:tje)?|loch|seams?|imperfect(?:ions?)?|cosmetic|blemish(?:ed|es)?|defects?|wear|seconds|[bc]\s*-?\s*(?:grade|ware|stock)|grade\s*[bc])\b/;
const UNSEALED =
  /\bopened\b|\bopen\s*(?:box|live|on|in|flaps?)\b|\blive\s*(?:break|open|rip)\w*|\blivebreak\b|\bodprta\b|\bunsealed\b|\bnot\s*sealed\b|\bun-?shrink(?:ed|wrapped)?\b|\b(?:no|non|without|w\/o|sans|ohne|senza|sin)\s*-?\s*(?:the\s*)?(?:shrink\w*|srhink|wrap\w*|seal(?:ed)?|scelle|film|fim|cello\w*|folie|pellicola|plastico|precinto|peri\w*|box|boite)\b|\bpas\s*scelle\b|\bshrink\s*-?\s*(?:wrap\s*)?removed\b|\buntabbed\b|\bbulk\b|\bvrac\b|\bcontents?\s*only\b|^box\s*only$|\bbroken\s*from\b/;
const LOOSE = /\bloose\b/;
const DEPOSIT = /\bdeposit[oe]?\b|\bacompte\b|\banzahlung\b|\bacconto\b|\bdown\s*payment\b/;
const EVENT = /\bsession\b|\b(?:mon|tues|wednes|thurs|satur|sun)day\b|(?<!\bblack\s)\bfriday\b|\b\d{1,2}(?::\d{2})?\s*[ap]\.?m\b|\b(?:entry|ticket|tournament(?!\s*collections?)|participation)\b/;
const PICKUP = /\bpick\s*-?\s*up\b|\bin\s*-?\s*store\b|\bclick\s*(?:&|and)\s*collect\b|\babholung\b|\britiro\b|\bretrait\b|\brecogida\b/;

// ── several of it, or something else ─────────────────────────────────────────

const BOOSTER_BOX = "booster\\s*box(?:es)?";
const BOX = "(?:booster\\s*)?box(?:es)?|cajas?|boites?";
const DISPLAY = "(?<!\\bassorted\\s)displays?";
const CASE = "cases?|caisses?|cartons?|inners?";
const PACK = "packs?|paquets?|sobres?|bustin[ae]|boosters?(?!\\s*(?:box|display|bundle|pack))";
const BUNDLE = "(?<!\\biron\\s)bundles?";
const ETB = "etb'?s?|elite\\s*trainer(?:\\s*box(?:es)?)?";
const TIN = "tins?";
const BLISTER = "blisters?";
const KIT = "kits?|build\\s*(?:&|and)\\s*battle(?:\\s*(?:box(?:es)?|kits?))?|stadiums?";
const SLEEVED = "sleeved?|sleeves";
const LARGER = [CASE, DISPLAY, BUNDLE];

interface Shape {
  /** The product's own names. */
  own: string[];
  /** Names of other products: an option that uses one is that product. */
  not: string[];
  /** The fewest and most packs one of it holds, where that tells a box from a pack: "Boîte de 36 paquets", "36 Packs". */
  packs?: [number, number];
}

const SHAPES: Record<TypeKey, Shape> = {
  "booster-box": { own: [BOX, DISPLAY], not: [CASE, BUNDLE, ETB, TIN, BLISTER, KIT, SLEEVED], packs: [18, 36] },
  "jp-booster-box": { own: [BOX, DISPLAY], not: [CASE, BUNDLE, ETB, TIN, BLISTER, SLEEVED], packs: [5, 50] },
  "booster-pack": { own: [PACK], not: [BOX, ...LARGER, ETB, TIN, BLISTER, KIT, SLEEVED] },
  "jp-booster-pack": { own: [PACK], not: [BOX, ...LARGER, SLEEVED] },
  "sleeved-booster": { own: [PACK, SLEEVED], not: [BOX, ...LARGER, ETB, TIN, BLISTER, KIT] },
  "booster-bundle": { own: [BUNDLE, BOX], not: [BOOSTER_BOX, CASE, DISPLAY, ETB, TIN, BLISTER, KIT, SLEEVED], packs: [6, 6] },
  etb: { own: [ETB, BOX], not: [BOOSTER_BOX, ...LARGER, TIN, BLISTER, SLEEVED], packs: [8, 11] },
  "pc-etb": { own: [ETB, BOX], not: [BOOSTER_BOX, ...LARGER, TIN, BLISTER, SLEEVED], packs: [8, 11] },
  upc: { own: [BOX, "collections?|upcs?"], not: [BOOSTER_BOX, ...LARGER, ETB, TIN, BLISTER, SLEEVED], packs: [10, 20] },
  collection: { own: [BOX, TIN, BLISTER, "collections?|chests?|calendars?|toolkits?"], not: [BOOSTER_BOX, ...LARGER, ETB] },
  tin: { own: [TIN, BOX], not: [BOOSTER_BOX, ...LARGER, ETB, BLISTER, SLEEVED] },
  blister: { own: [BLISTER], not: [BOX, ...LARGER, ETB, TIN] },
  deck: { own: ["decks?", BOX], not: [BOOSTER_BOX, ...LARGER, ETB, TIN, BLISTER, SLEEVED] },
  "build-battle": { own: [KIT, BOX], not: [BOOSTER_BOX, ...LARGER, ETB, TIN, BLISTER, SLEEVED] },
  "build-battle-stadium": { own: [KIT, BOX], not: [BOOSTER_BOX, ...LARGER, ETB, TIN, BLISTER, SLEEVED] },
  "booster-box-case": { own: [CASE], not: [SLEEVED, BUNDLE, ETB] },
  "etb-case": { own: [CASE], not: [SLEEVED, BUNDLE] },
  "booster-bundle-case": { own: [CASE], not: [SLEEVED] },
};
const RULES = new Map(
  Object.entries(SHAPES).map(([type, s]) => [
    type as TypeKey,
    {
      own: new RegExp(`\\b(?:${s.own.join("|")})\\b`),
      not: new RegExp(`\\b(?:${s.not.join("|")})\\b`),
      // "2x Booster Boxes", "4 Sleeved Booster Packs": a number, a few words, then the product's name.
      count: new RegExp(`\\b(\\d{1,3})\\s+(?:[a-z'&]+\\s+){0,4}?(?:${s.own.join("|")})\\b`, "g"),
      packs: s.packs,
    },
  ]),
);
const UNIT_WORDS = new RegExp(`\\b(?:${[BOX, DISPLAY, PACK, BUNDLE, ETB].join("|")})\\b`);
const NAMES = (nouns: string) => new RegExp(`\\b(?:${nouns})\\b`);
const NAMES_CASE = NAMES(CASE);
const NAMES_PACK = NAMES(PACK);
const NAMES_SLEEVED = NAMES(SLEEVED);
const NAMES_ETB = NAMES(ETB);
const POKEMON_CENTER = /\bpokemon\s*cent(?:er|re)\b|\bpc\s*etb\b/;

// Several of it under one price: "Artwork Pack Set", "Set van 3 stuks", "Both", "1 of each", "All 5 designs", "Twin Pack".
const SEVERAL =
  /\b(?:complete|full|art(?:work)?)\s*(?:pack\s*)?sets?\b|\bartset\b|\bsets?\s*(?:of|van|de|von)\b|\b\d+\s*(?:er)?\s*-?\s*set\b|^(?:\d+\s*x?\s*)?set\b|\bset\s*bundle\b|\bboth\b|\bbeide\b|\bof\s*each\b|\ball\s*\d|\btwin\s*pack\b|\bensemble\s*de\b|\b(?:lot|pair)\b/;
// Half a box, the dearer "Enhanced" box, and what is sold beside the product: an acrylic case, a playmat, a folio.
const NOT_THIS = /\bhalf\b|(?<!\bnon\s?-?\s?)\benhanced\b|\bacryli\w*|\btop\s*-?\s*loaders?\b|\bplay\s*-?\s*mats?\b|\btapete\b|\bdeck\s*box(?:es)?\b|\bzip\s*binder\b|\bcard\s*sleeves\b|\b(?:port)?folio\b/;

// A pack count is what is inside, not how many are sold: "Boîte de 36 paquets", "2x 3-Pack Blisters".
const PACKS_INSIDE = /\b(\d{1,3})\s*(?:x\s*|-\s*)?(?:(?:booster|sealed|sleeved|loose)\s+)*(?:packs?|pk|pc|paquets?|boosters?(?!\s*(?:box|display|bundle|pack))|sobres?|bustine)\b/g;
const CARDS_INSIDE = /\b(\d{1,3})\s*(?:cards?|cartes?|karten|cartas)\b/g;
const CARDS_IN_A_PACK = 12; // at most, in any set of either language: "Paquet de 35 cartes" is the Japanese Deluxe box's
const PACK_TYPES = new Set<TypeKey>(["booster-pack", "jp-booster-pack", "sleeved-booster"]);

/** How many of the product one option sells: "Booster Pack x 5", "6x", "4 Tins", "3". 1 when it does not say. */
function howMany(t: string, count: RegExp): number {
  const found = [...t.matchAll(count), ...t.matchAll(/\b(\d{1,3})\s*x\b|\bx\s*(\d{1,3})\b|\b(\d{1,3})\s*(?:ct|count|pcs|pieces|units?|stuks?)\b|^(\d{1,3})$/g)];
  return Math.max(1, ...found.map((m) => Number(m.slice(1).find((d) => d))));
}

/** The packs in a blister, from its key: 'checklane' and '1pack-…' hold one, '2pack-…' and the eraser blisters two, the rest three. */
function blisterPacks(groupKey: string): number {
  const kind = groupKey.split("|")[2] ?? "";
  if (/^1pack|checklane/.test(kind)) return 1;
  return /^2pack|eraser/.test(kind) ? 2 : 3;
}

/** "Yanmega + Scrafty" beside "Yanmega": both of them. Beside "Quaxly + Miraidon" only, "Quaxly + Koraidon" is one box's name. */
function joinsOthers(t: string, options: string[]): boolean {
  if (/^\+/.test(t)) return true;
  const parts = t.split(/\s*[+&]\s*|\sand\s/).filter((p) => p.length > 2);
  return parts.length > 1 && options.some((o) => o !== t && !/[+&]|\sand\s/.test(o) && parts.some((p) => o.includes(p)));
}

function isOther(full: string, options: string[], raw: string, product: OptionProduct): boolean {
  const { type } = product;
  const rule = RULES.get(type)!;
  const caseType = rule.own.source === NAMES_CASE.source;
  // A pack's brackets say what is sold ("Sleeved Booster Pack (144 pack box)"); a box's say what is in it ("Booster Box (36 Packs)").
  const t = PACK_TYPES.has(type) ? full : withoutBrackets(full);
  if (NOT_THIS.test(full) || SEVERAL.test(full) || rule.not.test(t) || joinsOthers(t, options)) return true;
  if (type !== "pc-etb" && type !== "etb-case" && POKEMON_CENTER.test(t) && NAMES_ETB.test(t)) return true;
  const named = detectSet(raw);
  if (named && !named.generic && product.set && !product.set.generic && named.code !== product.set.code) return true;

  if (caseType) return !NAMES_CASE.test(t) && (UNIT_WORDS.test(t) || options.some((o) => NAMES_CASE.test(o)));
  if (PACK_TYPES.has(type)) {
    if ([...t.matchAll(CARDS_INSIDE)].some((m) => Number(m[1]) > CARDS_IN_A_PACK)) return true;
    if (howMany(t.replace(CARDS_INSIDE, " "), rule.count) > 1) return true;
    return type === "sleeved-booster" && NAMES_PACK.test(t) && !NAMES_SLEEVED.test(t) && options.some((o) => NAMES_SLEEVED.test(o));
  }
  const inside = [...(rule.packs ? full : t).matchAll(PACKS_INSIDE)].map((m) => Number(m[1]));
  const outside = t.replace(PACKS_INSIDE, " ").replace(/\s+/g, " ").trim();
  if (type === "blister" && inside.some((n) => n !== blisterPacks(product.groupKey))) return true;
  if (rule.packs) {
    // "Boîte de 36 paquets" is the box; "15 boosters" is fifteen loose packs.
    if (inside.length > 0 && !rule.own.test(full)) return true;
    const [fewest, most] = rule.packs;
    const bare = /^\d{1,3}$/.test(t) ? [Number(t)] : inside;
    if (bare.some((n) => n >= fewest && n <= most)) return howMany(outside === t ? "" : outside, rule.count) > 1;
    if (bare.some((n) => n > 1)) return true;
  }
  if (howMany(outside, rule.count) > 1) return true;
  if (type === "pc-etb" && NAMES_ETB.test(t) && !POKEMON_CENTER.test(t) && options.some((o) => POKEMON_CENTER.test(o))) return true;
  return type !== "blister" && NAMES_PACK.test(t) && !rule.own.test(t);
}

// ── the answer ───────────────────────────────────────────────────────────────

/** What is wrong with each option as the product: sold new, sealed, in its language, one at a time and by post. null when nothing is. */
export function optionFaults(titles: (string | null | undefined)[], product: OptionProduct): (OptionFault | null)[] {
  const options = titles.map((t) => (t && t !== "Default Title" ? fold(t) : ""));
  if (options.every((t) => !t)) return titles.map(() => null);
  if (isCard(options, product.type)) return titles.map(() => "card");
  return options.map((t, i) => {
    if (!t) return null;
    if (wrongLanguage(t, !!product.jaSet)) return "language";
    if (DAMAGED.test(t.replace(NO_DAMAGE, " "))) return "damaged";
    if (UNSEALED.test(t) || (LOOSE.test(t) && !PACK_TYPES.has(product.type))) return "unsealed";
    if (DEPOSIT.test(t)) return "deposit";
    if (PICKUP.test(t)) return "pickup";
    if (EVENT.test(t)) return "event";
    return isOther(t, options, titles[i]!, product) ? "other" : null;
  });
}

// ── another product under the same title ─────────────────────────────────────
//
// The box, the pack and the case of six are often one listing with an option for each. The option its title does not name belongs on its
// own product's page (importer.ts rowsFromReads), but only an option that names that product and nothing else.

export interface OtherProduct {
  identity: SealedIdentity;
  /** Which of the listing's options it is. */
  options: number[];
}

// Titles beside which a bare "Box" or "Pack" is the set's booster box or pack. Beside a trainer box or a sleeved booster it is not.
const BOOSTER_TITLES = new Set<TypeKey>(["booster-box", "booster-box-case", "booster-pack", "jp-booster-box", "jp-booster-pack"]);
const CASE_OF: Partial<Record<TypeKey, TypeKey>> = { "booster-box": "booster-box-case", etb: "etb-case", "booster-bundle": "booster-bundle-case" };
const NAMES_BOX = NAMES(`${BOX}|${DISPLAY}`);
const NAMES_BOOSTER_BOX = NAMES(BOOSTER_BOX);
const NAMES_BOOSTER_PACK = NAMES("booster\\s*packs?");
const NAMES_BOOSTER_BUNDLE = NAMES("booster\\s*bundles?");
// Words that add nothing to a product's own name: "1x Factory Sealed Case", "Normal / Box", "Caisse de 6 boîtes".
const PLAIN_WORDS = /\b(?:x|ct|a|the|of|de|per|each|single|individual|loose|factory|sealed|unopened|scellee?|brand|new|normal|regular|standard|english|eng|en|pokemon|tcg|boosters?)\b/g;

/** The kind of product an option names beside a title of this type, or null: "Pack", "Booster / Box", "Elite Trainer Box", "Case". */
function kindNamed(t: string, title: TypeKey): TypeKey | null {
  const ofBoosters = BOOSTER_TITLES.has(title);
  let unit: TypeKey | null = null;
  if (NAMES_ETB.test(t)) unit = POKEMON_CENTER.test(t) ? "pc-etb" : "etb";
  else if (NAMES_BOOSTER_BUNDLE.test(t)) unit = "booster-bundle";
  else if (NAMES_SLEEVED.test(t)) unit = "sleeved-booster";
  else if ((ofBoosters ? NAMES_BOX : NAMES_BOOSTER_BOX).test(t)) unit = "booster-box";
  else if ((ofBoosters ? NAMES_PACK : NAMES_BOOSTER_PACK).test(t)) unit = "booster-pack";
  // A case that does not say of what is of the title's product. Of a loose pack there is none: boxes, or 144 sleeved packs.
  return NAMES_CASE.test(t) ? (CASE_OF[unit ?? title] ?? null) : unit;
}

/** Do the numbers an option states fit one of these: "Case (6 Boxes)", "Booster Box (36 Packs)", "1 Booster Pack", "Paquet de 10 cartes"? */
function countsFit(t: string, type: TypeKey): boolean {
  const [fewest, most] = type === "booster-box" ? [36, 36] : (SHAPES[type].packs ?? [1, 1]);
  const packs = CASE_PACKS[type] ?? [];
  const units = CASE_UNITS[type] ?? [];
  const inside = [...t.matchAll(PACKS_INSIDE)].map((m) => Number(m[1]));
  const others = [...t.replace(PACKS_INSIDE, " ").replace(CARDS_INSIDE, " ").matchAll(/\d+/g)].map((m) => Number(m[0]));
  const fits = (n: number, held: readonly number[]) => n === 1 || held.includes(n) || (n >= fewest && n <= most);
  return inside.every((n) => fits(n, packs)) && others.every((n) => fits(n, units));
}

/** The product of the title's set that an option names, when it names nothing else. */
function namedProduct(raw: string, product: OptionProduct): SealedIdentity | null {
  const { set, jaSet } = product;
  if ((!set && !jaSet) || TYPE_BY_KEY.get(product.type)?.kind !== "set") return null;
  const full = fold(raw);
  const t = withoutBrackets(full);
  // "Booster / Sealed Case (6 Boxes)": some shops say what the case holds only in the brackets.
  const kind = kindNamed(t, product.type) ?? kindNamed(full, product.type);
  const type = kind && jaSet ? JA_TYPE[kind] : kind;
  if (!type || type === product.type) return null;
  if (!countsFit(full, type)) return null;

  const names = set ? [set.name, set.series] : [jaSet!.name, jaSet!.era, "Japanese"];
  const own = Object.entries(CASE_OF).find(([, c]) => c === type)?.[0] as TypeKey | undefined;
  let rest = t.replace(CARDS_INSIDE, " ").replace(JAPANESE, jaSet ? " " : "$&");
  for (const n of names) rest = rest.replaceAll(normalizeTitle(n).toLowerCase(), " ");
  for (const k of own ? [type, own] : [type]) rest = rest.replace(new RegExp(RULES.get(k)!.own, "g"), " ");
  if (/[a-z+&]/.test(rest.replace(PLAIN_WORDS, " "))) return null;

  const key = `${jaSet ? jaSetCode(jaSet) : set!.code}|${type}`;
  const id = identifyAny(jaSet ? canonicalName(key)! : `${set!.name} ${TYPE_BY_KEY.get(type)!.label}`);
  return isIdentity(id) && id.groupKey === key ? id : null;
}

/** The other products a listing sells, by its options. Every one passes the rules above as the product it is. */
export function otherProducts(titles: (string | null | undefined)[], product: OptionProduct): OtherProduct[] {
  const faults = optionFaults(titles, product);
  const found = new Map<string, OtherProduct>();
  titles.forEach((raw, i) => {
    if (!raw || !faults[i] || faults[i] === "card") return;
    const identity = namedProduct(raw, product);
    if (!identity || optionFaults([raw], identity)[0]) return;
    const seen = found.get(identity.groupKey);
    if (seen) seen.options.push(i);
    else found.set(identity.groupKey, { identity, options: [i] });
  });
  return [...found.values()];
}
