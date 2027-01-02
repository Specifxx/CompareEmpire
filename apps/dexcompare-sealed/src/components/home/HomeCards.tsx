import { PokemonTiles } from "@/components/CardPriceParts";
import { Section } from "@/components/Section";
import { GOOGLE_POKEMON } from "@/lib/card-google";
import { CARDS_HUB } from "@/lib/card-prices";
import { readPokemonCounts, readSets } from "@/lib/card-prices-data";

/**
 * Single cards on the home pages (owner, 2027-01-02: "dex compares shouldn't just be like a sealed product website"): six Pokémon, each
 * opening every card it has with its price. The week's rising cards are a board of "See what's moving" (HomeMoving), not a second section.
 * Nothing without the card files.
 */
export function HomeCards({ className }: { className?: string }) {
  const counts = new Map(readPokemonCounts().map((p) => [p.slug, p]));
  const list = GOOGLE_POKEMON.flatMap((s) => counts.get(s) ?? []).slice(0, 6);
  if (list.length < 6) return null;
  const cards = readSets().sets.reduce((n, s) => n + s.cards, 0);
  return (
    <Section id="cards" title="Single card prices" kicker={`${cards.toLocaleString("en-US")} cards`} href={CARDS_HUB} linkLabel="Every card and set" className={className}>
      <PokemonTiles list={list} />
    </Section>
  );
}
