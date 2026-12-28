// What people type for a sealed product in words its page does not say: the game's own dictionary for the search. The rules are in
// lib/search-index.ts; this file holds only words. Most come from the searches that found nothing (the `search_zero` events, 23
// November to 22 December 2026): the series typed before the set ("sword shield vivid voltage booster box"), another name for the
// same product ("single pack blister", "30th anniversary", "advent calendar") and words that name no product ("factory sealed").
import { SETS } from "./sets";

/** What a card says about itself. */
export interface Named {
  name: string;
  productType: string;
  setCode: string | null;
}

/** Short forms of a product type, beyond the words of its label and as good as them. */
export const TYPE_ALIASES: Record<string, string[]> = {
  "Booster Box": ["bb", "display"],
  "Booster Box Case": ["bb"],
  "Elite Trainer Box": ["etb"],
  "Elite Trainer Box Case": ["etb"],
  "Pokémon Center Elite Trainer Box": ["etb", "pc", "pcetb"],
  "Ultra-Premium Collection": ["upc"],
  "Build & Battle Box": ["bnb"],
  "Build & Battle Stadium": ["bnb"],
  "Booster Pack": ["packs", "pack"],
  "Booster Bundle": ["bundle", "bundles"],
};

/** Abbreviations folded to one word before a query is split ("b&b" → bnb, "s&v" → sv), and one set several people call by another name. */
export const QUERY_PHRASES: [RegExp, string][] = [
  [/\bb\s*(?:&|and|n)\s*b\b/g, " bnb "],
  [/\bs\s*(?:&|and)\s*v\b/g, " sv "],
  [/\bpc\s*-?\s*etb/g, " pc etb "],
  [/\bpre\s*-?\s*orders?\b/g, " preorder "],
  [/\b36\s*-?\s*(?:packs?|boosters?)\b/g, " 36 "], // a booster box's packs (TYPE_WORDS)
  [/\bsv\s*-?\s*151\b/g, " 151 "],
  [/\bdelta region\b/g, " delta reign "],
  // The first set of a series has the series' own name: "scarlet and violet base set" is SV1.
  [/\b(?:scarlet\s*(?:&|and)?\s*violet|sv)\s+base(?:\s+set)?\b/g, " sv1 "],
  [/\b(?:sword\s*(?:&|and)?\s*shield|swsh)\s+base(?:\s+set)?\b/g, " swsh1 "],
  [/\b(?:sun\s*(?:&|and)?\s*moon|sm)\s+base(?:\s+set)?\b/g, " sm1 "],
  [/\bxy\s+base(?:\s+set)?\b/g, " xy1 "],
  [/\bmega evolutions?\s+base(?:\s+set)?\b/g, " me1 "],
];

/** Set codes written another way ("SV08", "ME06", "SV8.5"), in names and queries alike. */
export const SPELLINGS: [RegExp, string][] = [
  [/\b(sv|swsh|sm|xy|me)0+(?=\d|\b)/g, "$1"], // "me0" on the way to "me02" too
  [/\b(sv|swsh|sm|xy|me)(\d{1,2})\.5\b/g, "$1$2pt5"],
];

// Words that say nothing about which product: every product here is Pokémon, sealed, TCG, and "&" is not a word of any name.
// Dropped from a query as whole words only ("po" still finds "Pokémon Center"); a query of nothing else ("pokemon cards") is every
// product.
export const STOP = new Set(["pokemon", "tcg", "sealed", "english", "and", "the", "trading", "card", "cards", "game"]);

/** Words that name no product, left out only when nothing has them with the rest: "order" is a word of Perfect Order. */
export const FILLER = new Set(
  (
    "a an at by for from in is it my of on or to with near online shop store stores available stock " +
    "authentic brand exclusive factory genuine new official original real unopened " +
    "best buy cheap cheapest cost deal deals discount low lowest msrp order orders preorder price prices rrp sale sales value " +
    "both pair count ct date edition gift gifts release series set " +
    "australia canada europe uk usa"
  ).split(" "),
);

/** The three-letter words one wrong letter may hide ("booster bix", "erb"): any other three letters mean what they say. */
export const SHORT = new Set(["box", "etb", "tin", "upc"]);

/** Another name for a whole kind of product. */
const TYPE_WORDS: Record<string, string[]> = {
  "Booster Box": ["36"],
  "Booster Bundle": ["6", "six", "pack"],
  "Sleeved Booster": ["pack"],
  "Pokémon Center Elite Trainer Box": ["exclusive"],
  "Ultra-Premium Collection": ["box"],
  "Build & Battle Box": ["prerelease", "kit"],
  "Japanese Booster Box": ["jp", "jpn"],
  "Japanese Booster Pack": ["jp", "jpn"],
  Blister: ["booster", "pack"],
  Collection: ["box"],
  Deck: ["starter"],
};

/** Another name for a product, by its own (as plain words, lib/search-index.ts `words`). */
const NAME_WORDS: [RegExp, string[]][] = [
  // One pack and a promo card: stores call the same thing a checklane, a single pack and a 1-pack blister.
  [/\b(?:checklane|single pack|1 pack)\b/, ["checklane", "single", "1", "pack"]],
  [/\bsuper premium collection\b/, ["spc", "upc", "ultra"]],
  [/\bholiday calendar\b/, ["advent"]],
  [/\btrainers toolkit\b/, ["toolbox"]],
];

/** Another name for a set. */
const SET_WORDS: Record<string, string[]> = {
  cel30: ["anniversary"],
  "ja-m6a": ["anniversary"],
  cel25: ["25th", "anniversary"],
  sv10: ["team", "rocket"], // Destined Rivals is the Team Rocket set
  // The half-number sets whose code has no "pt5" ("SWSH4.5", lib/sets.ts).
  swsh45: ["swsh4pt5"],
  swsh35: ["swsh3pt5"],
  sm115: ["sm11pt5"],
  sm75: ["sm7pt5"],
  sm35: ["sm3pt5"],
};

/** The words a product answers to though its page does not say them. `line` is its name as plain words. */
export function otherWords(p: Named, line: string): string[] {
  return [...(TYPE_WORDS[p.productType] ?? []), ...NAME_WORDS.flatMap(([re, ws]) => (re.test(line) ? ws : [])), ...((p.setCode && SET_WORDS[p.setCode]) || [])];
}

const SERIES = new Map(SETS.map((s) => [s.code, s.series]));
/** The Japanese sets are not in SETS (lib/sets-ja.ts): their series is in the code. */
const JA_SERIES: [RegExp, string][] = [
  [/^ja-sv/, "Scarlet & Violet"],
  [/^ja-s\d/, "Sword & Shield"],
  [/^ja-m\d/, "Mega Evolution"],
];

/** The series a product's set belongs to: people type "sword shield" before the set, and no page says it. */
export function seriesName(p: Named): string {
  if (!p.setCode) return "";
  return SERIES.get(p.setCode) ?? JA_SERIES.find(([re]) => re.test(p.setCode!))?.[1] ?? "";
}
