// WHICH CARD PAGES GOOGLE IS ASKED TO READ (owner, 2027-01-02: "expand dex compare ... and also get those positions indexed"; DECISIONS.md).
// A first batch of about 40 LISTS, each answering one search nobody's shop page answers ("umbreon card prices", "prismatic evolutions card
// prices"): the card hub, the Pokémon below and the sets below. Single cards stay out (lib/card-prices.ts CARD_PAGES_IN_GOOGLE): 28,800
// pages that differ by a name and a price are what took this site out of Google in December. One rule, read by the pages' robots tags and by
// /sitemap.xml, so they cannot disagree. By name and release date, never by stock or price, so a page does not flip in and out.
// Pure. To undo everything at once: CARD_LISTS_IN_GOOGLE = false.
import type { CardSet } from "./card-prices";
import { plainSetName } from "./set-cost";

export const CARD_LISTS_IN_GOOGLE = true;

/** The Pokémon collectors search for by name. Two dozen, picked by hand; add to it only after reading how these do. */
export const GOOGLE_POKEMON: readonly string[] = [
  "pikachu", "charizard", "mewtwo", "mew", "eevee", "umbreon", "espeon", "sylveon", "gengar", "rayquaza", "lugia", "gyarados",
  "blastoise", "venusaur", "bulbasaur", "charmander", "squirtle", "snorlax", "dragonite", "lucario", "greninja", "gardevoir", "giratina", "garchomp",
];
/** Older sets people still look up by name. */
const EVERGREEN_SETS: readonly string[] = ["base-set", "swsh07-evolving-skies", "sv-scarlet-violet-151", "hidden-fates"];
const SET_MONTHS = 24;
/** A main set, not a handful of promos. */
const SET_MIN_CARDS = 100;
const SIDE_LIST = /\b(?:promos?|energies|exclusives|battle academy|trick or trade|prize pack)\b/i;

export const pokemonInGoogle = (slug: string): boolean => CARD_LISTS_IN_GOOGLE && GOOGLE_POKEMON.includes(slug);

export function cardSetInGoogle(s: Pick<CardSet, "slug" | "name" | "released" | "cards">, today = new Date().toISOString().slice(0, 10)): boolean {
  if (!CARD_LISTS_IN_GOOGLE) return false;
  if (EVERGREEN_SETS.includes(s.slug)) return true;
  if (!s.released || s.cards < SET_MIN_CARDS || SIDE_LIST.test(plainSetName(s.name))) return false;
  const from = new Date(`${today}T00:00:00Z`);
  from.setUTCMonth(from.getUTCMonth() - SET_MONTHS);
  return s.released >= from.toISOString().slice(0, 10);
}
