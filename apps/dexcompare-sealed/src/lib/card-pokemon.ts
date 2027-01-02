// WHICH POKÉMON A CARD IS (owner, 2027-01-02: "You can search a card, set, or number ... dex compares shouldn't just be like a sealed
// product website"; DECISIONS.md). /card-prices/pokemon/<name> lists every card of one Pokémon, read from the card's own name: whole
// words only (Mew is not Mewtwo), a tag team counts for each Pokémon it names, and an item that only mentions one (a Spirit Link, a Poké
// Doll, the deck stamp "Great Ball - Pikachu 49") is not its card. Rules may only refuse. Pure: no fs, no network.
import { SPECIES_FAMILIES } from "../content/pokemon-species";
import { CARDS_HUB, CARD_OPEN_MIN_CENTS, normalise, type CardLite, type SearchRow } from "./card-prices";

export interface Species {
  slug: string;
  name: string;
  /** Its evolution family, itself left out. */
  family: readonly string[];
}
const slugOf = (name: string) => normalise(name).replace(/ /g, "-");
export const SPECIES: readonly Species[] = SPECIES_FAMILIES.flatMap((f) => f.map((name) => ({ slug: slugOf(name), name, family: f.filter((x) => x !== name).map(slugOf) })));
export const SPECIES_BY_SLUG: ReadonlyMap<string, Species> = new Map(SPECIES.map((s) => [s.slug, s]));

export const POKEMON_CARDS = `${CARDS_HUB}/pokemon`;
export const pokemonCardsPath = (slug: string) => `${POKEMON_CARDS}/${slug}`;

/** Gold-bordered copies from the World Championship decks: not the cards people mean, and nearly all worth cents. */
const REPLICA_SETS: readonly string[] = ["world-championship-decks"];
/** Things named after a Pokémon that are not a card of it. */
const NOT_ITS_CARD = /\b(?:spirit link|dolls?|rotom (?:dex|bike|phone)|poke dex|code card)\b/;
/** "Mareep - Pikachu 2", "Energy Switch - Darkrai Deck": which trainer kit or deck the copy came in, stamped after the name. */
const DECK_STAMP = / - [^-]+ (?:\d+|deck)$/i;
const LONGEST = Math.max(...SPECIES.map((s) => s.slug.split("-").length));

/** The slugs of the Pokémon a card's name names, in the order it names them. */
export function pokemonOfCard(name: string): string[] {
  const words = normalise(name.replace(/\s*[([].*$/, "").replace(DECK_STAMP, "")).split(" ");
  if (NOT_ITS_CARD.test(words.join(" "))) return [];
  const out: string[] = [];
  for (let i = 0; i < words.length; ) {
    let n = Math.min(LONGEST, words.length - i);
    while (n > 0 && !SPECIES_BY_SLUG.has(words.slice(i, i + n).join("-"))) n--;
    if (n > 0) out.push(words.slice(i, i + n).join("-"));
    i += n || 1;
  }
  return [...new Set(out)];
}

const byValue = (a: CardLite, b: CardLite) => b.v - a.v || a.id - b.id;

/** Every Pokémon's cards, the dearest first, from search.json's rows. */
export function cardsByPokemon(rows: readonly SearchRow[]): Map<string, CardLite[]> {
  const out = new Map<string, CardLite[]>();
  for (const [set, s, n, no, v, id] of rows) {
    if (REPLICA_SETS.includes(set)) continue;
    for (const slug of pokemonOfCard(n)) (out.get(slug) ?? out.set(slug, []).get(slug)!).push({ set, s, n, no, id, v });
  }
  for (const list of out.values()) list.sort(byValue);
  return out;
}

/** A list worth a search engine's time: five cards or more, and one of them worth what an open card page is. */
export const pokemonListOpen = (cards: readonly CardLite[]): boolean => cards.length >= 5 && (cards[0]?.v ?? 0) >= CARD_OPEN_MIN_CENTS;

/** "Charizard ex" of "Charizard ex (Full Art)": what two printings of one card share. */
const plain = (n: string) => normalise(n.replace(/\s*[([].*$/, "").replace(/ - .*$/, ""));
/** Other cards of the same Pokémon for a card's own page: those with the same name first, then the dearest. */
export function otherCards(card: { id: number; n: string }, cards: readonly CardLite[], take: number): CardLite[] {
  const name = plain(card.n);
  const same = (c: CardLite) => (plain(c.n) === name ? 0 : 1);
  return cards.filter((c) => c.id !== card.id && c.v > 0).sort((a, b) => same(a) - same(b) || byValue(a, b)).slice(0, take);
}

export interface PokemonCount {
  slug: string;
  name: string;
  cards: number;
  top: CardLite;
}
/** Every Pokémon with a priced card, its dearest card first in the order. */
export const pokemonCounts = (by: ReadonlyMap<string, CardLite[]>): PokemonCount[] =>
  [...by].filter(([, c]) => c[0]?.v > 0).map(([slug, c]) => ({ slug, name: SPECIES_BY_SLUG.get(slug)!.name, cards: c.length, top: c[0] })).sort((a, b) => b.top.v - a.top.v || a.name.localeCompare(b.name));
