// Server-side reads of the card price files (scripts/card-prices-import.ts → data/card-prices/). No network, no database.
import fs from "node:fs";
import path from "node:path";
import { findSets, fixQuery, nameWords, type SetHit } from "./card-find";
import { cardSetInGoogle, CARD_LISTS_IN_GOOGLE, pokemonInGoogle } from "./card-google";
import type { MoversFile, WeekFile } from "./card-movers";
import { cardsByPokemon, pokemonCardsPath, pokemonCounts, pokemonListOpen, POKEMON_CARDS, SPECIES_BY_SLUG, type PokemonCount } from "./card-pokemon";
import { CARDS_HUB, CARD_PING_MIN_CENTS, cardPath, cardValue, normalise, searchCards, type CardLite, type CardRow, type CardSet, type SearchHit, type SearchRow, type SetsFile } from "./card-prices";
import { byPrintedNumber, checkRow, plainSetName, setCost, type CheckRow, type SetCost } from "./set-cost";

const DIR = () => process.env.CARD_PRICES_DIR || path.join(process.cwd(), "data", "card-prices");
const memo = new Map<string, unknown>();
function read<T>(file: string, fallback: T): T {
  if (memo.has(file)) return memo.get(file) as T;
  let v = fallback;
  try {
    v = JSON.parse(fs.readFileSync(path.join(DIR(), file), "utf8")) as T;
  } catch {
    // No file: the page 404s or shows nothing, never an invented price.
  }
  memo.set(file, v);
  return v;
}

export const readSets = (): SetsFile => read<SetsFile>("sets.json", { generatedAt: "", cardmarketAt: "", sets: [], top: [] });
export const setBySlug = (slug: string): CardSet | undefined => readSets().sets.find((s) => s.slug === slug);
export const readSet = (slug: string): CardRow[] => (setBySlug(slug) ? read<CardRow[]>(`sets/${slug}.json`, []) : []);
/** The page with every card of one of our sealed sets, by its exact name; undefined when TCGplayer has no such set or more than one. */
export function cardListHref(name: string): string | undefined {
  const hits = readSets().sets.filter((s) => plainSetName(s.name).toLowerCase() === name.toLowerCase());
  return hits.length === 1 ? `${CARDS_HUB}/${hits[0].slug}` : undefined;
}
let byPokemon: Map<string, CardLite[]> | null = null;
/** Every Pokémon's cards, the dearest first. Worked out once per server (about 50 ms). */
export const readPokemonCards = (): Map<string, CardLite[]> => (byPokemon ??= cardsByPokemon(read<SearchRow[]>("search.json", [])));
let counts: PokemonCount[] | null = null;
export const readPokemonCounts = (): PokemonCount[] => (counts ??= pokemonCounts(readPokemonCards()));
/** Set names as a card list shows them. */
export const readSetNames = (): Map<string, string> => new Map(readSets().sets.map((s) => [s.slug, plainSetName(s.name)]));
/** Last week's price of each card that had one (the import's week.json); null until the import has written it. */
export const readWeek = (): WeekFile | null => read<WeekFile | null>("week.json", null);

/** The card lists Google is asked to read (lib/card-google.ts), for /sitemap.xml. */
export function googleCardPaths(today?: string): string[] {
  const { sets } = readSets();
  if (!sets.length || !CARD_LISTS_IN_GOOGLE) return [];
  const pokemon = [...readPokemonCards().keys()].filter(pokemonInGoogle).sort();
  return [CARDS_HUB, ...pokemon.map(pokemonCardsPath), ...sets.filter((s) => cardSetInGoogle(s, today)).map((s) => `${CARDS_HUB}/${s.slug}`)];
}
/** The card price pages for /all-pages.xml: the hub, every set, the Pokémon with a list worth reading, then the dearest cards. */
export function cardPricePaths(): string[] {
  const { sets } = readSets();
  if (!sets.length) return [];
  const cards = sets.flatMap((s) => readSet(s.slug).map((c) => ({ path: cardPath(s.slug, c.s), v: cardValue(c.p) ?? 0 }))).filter((c) => c.v >= CARD_PING_MIN_CENTS);
  const pokemon = [...readPokemonCards()].filter(([, c]) => pokemonListOpen(c)).map(([slug]) => pokemonCardsPath(slug));
  return [CARDS_HUB, POKEMON_CARDS, ...sets.map((s) => `${CARDS_HUB}/${s.slug}`), ...pokemon, ...cards.sort((a, b) => b.v - a.v || a.path.localeCompare(b.path)).map((c) => c.path)];
}
export const readMovers = (): MoversFile | null => read<MoversFile | null>("movers.json", null);
const plainSearch = (q: string, limit: number) => searchCards(read<SearchRow[]>("search.json", []), new Map(readSets().sets.map((s) => [s.slug, s])), q, limit);
let words: Map<string, number> | null = null;

export interface CardAnswer {
  hits: SearchHit[];
  total: number;
  /** The sets the query names, best first. */
  sets: SetHit[];
  /** What the query was read as, when nothing matched it as typed ("charzard" is "charizard"). */
  fixed: string | null;
}
/** "charizard", "mr mime cards": the list of that Pokémon's cards (/card-prices/pokemon/<name>), as a row beside the sets. None for a list too short to be worth a page. */
function pokemonNamed(q: string): SetHit[] {
  const slug = normalise(q).replace(/\b(?:pokemon|cards?|prices?|list)\b/g, " ").trim().replace(/ +/g, "-");
  const cards = SPECIES_BY_SLUG.has(slug) ? readPokemonCards().get(slug) : undefined;
  return cards && pokemonListOpen(cards) ? [{ slug: `pokemon/${slug}`, name: `${SPECIES_BY_SLUG.get(slug)!.name} cards`, cards: cards.length, released: null, exact: true }] : [];
}
/** Cards for a query, in this order: the number as printed ("199/165"), a set's whole name (its dearest cards), a name, set code or number, then the name a mistyped word meant. */
export function search(q: string, limit: number): CardAnswer {
  const rows = read<SearchRow[]>("search.json", []);
  const named = findSets(readSets().sets, q);
  const hit = (r: SearchRow): SearchHit => ({ set: r[0], s: r[1], n: r[2], no: r[3], v: r[4], id: r[5] });
  const exact = byPrintedNumber(rows, q);
  if (exact?.length) return { hits: exact.slice(0, limit).map(hit), total: exact.length, sets: named, fixed: null };
  const found = plainSearch(q, limit);
  // "pikachu" is the card, not a promo set with that word in its name.
  const called = found.hits.some((h) => normalise(h.n) === normalise(q));
  const sets = named.filter((s) => s.exact || !called);
  // A set's whole name: its dearest cards, not the few cards with that word in their name, unless one is called exactly that.
  if (sets[0]?.exact && !called) {
    const all = rows.filter((r) => r[0] === sets[0].slug).sort((a, b) => b[4] - a[4]);
    return { hits: all.slice(0, limit).map(hit), total: all.length, sets, fixed: null };
  }
  if (!found.total && !sets.length) {
    words ??= nameWords(rows.map((r) => r[2]));
    const fixed = fixQuery(words, q);
    const again = fixed ? search(fixed, limit) : null;
    if (again?.total) return { ...again, fixed };
  }
  return { ...found, sets: [...pokemonNamed(q), ...sets].slice(0, 2), fixed: null };
}

/** A card found by name or by the number printed on it, with every printing's price (/api/cards/find). */
export interface FoundCard {
  id: number;
  n: string;
  no: string;
  set: string;
  setName: string;
  s: string;
  p: CardRow["p"];
}
export function findCards(q: string, limit: number): { cards: FoundCard[]; total: number } {
  const names = new Map(readSets().sets.map((s) => [s.slug, s.name]));
  const found = search(q, limit);
  const cards = found.hits.flatMap((h): FoundCard[] => {
    const c = readSet(h.set).find((x) => x.id === h.id);
    return c ? [{ id: c.id, n: c.n, no: c.no, set: h.set, setName: plainSetName(names.get(h.set) ?? ""), s: c.s, p: c.p }] : [];
  });
  return { cards, total: found.total };
}

export const readChecklist = (slug: string): CheckRow[] => readSet(slug).map(checkRow);
let costs: SetCost[] | null = null;
/** What every numbered set costs to complete today, newest first. Kept for the life of the server: a release brings new prices. */
export const readSetCosts = (): SetCost[] => (costs ??= readSets().sets.flatMap((s) => setCost({ slug: s.slug, name: s.name, released: s.released }, readChecklist(s.slug)) ?? []));
