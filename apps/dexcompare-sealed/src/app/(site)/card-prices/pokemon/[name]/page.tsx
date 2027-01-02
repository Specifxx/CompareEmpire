import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CardTiles } from "@/components/CardPriceParts";
import { HubFaqSection } from "@/components/HubSummary";
import { Section } from "@/components/Section";
import { chaseAnswer } from "@/lib/answer-lines";
import { pokemonInGoogle } from "@/lib/card-google";
import { pokemonCardsPath, pokemonListOpen, POKEMON_CARDS, SPECIES_BY_SLUG } from "@/lib/card-pokemon";
import { CARDS_HUB, cardImage, cardLinkRel, cardPath, money, type CardLite } from "@/lib/card-prices";
import { readPokemonCards, readSetNames, readSets } from "@/lib/card-prices-data";
import { shortDate } from "@/lib/hub-copy";
import { POKEMON_BY_SLUG } from "@/lib/pokemon-hubs";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// One Pokémon's cards (owner, 2027-01-02: "You can search a card, set, or number"; lib/card-pokemon.ts, DECISIONS.md): the dearest as
// tiles, then every card by price, each from the day's TCGplayer read. No shop price and no eBay figure. CDN-cached a day.
export const dynamic = "force-dynamic";
type Props = { params: { name: string } };

const usd = (c: number) => money(c, "USD");
const about = (c: number) => (c >= 10000 ? `US$${Math.round(c / 100).toLocaleString("en-US")}` : usd(c));
const cardsOf = (slug: string): { name: string; cards: CardLite[] } | null => {
  const p = SPECIES_BY_SLUG.get(slug);
  const cards = (p && readPokemonCards().get(slug)) || [];
  return p && cards.length ? { name: p.name, cards } : null;
};

export function generateMetadata({ params }: Props): Metadata {
  const p = cardsOf(params.name);
  if (!p) return {};
  const [top] = p.cards;
  const n = `${p.cards.length} ${p.cards.length === 1 ? "card" : "cards"}`;
  return pageMeta({
    title: `${p.name} Card Prices: ${n}${top.v ? `, up to ${about(top.v)}` : ""}`,
    description: `Every ${p.name} Pokémon card with today's TCGplayer market price, the most valuable first: ${n} from every English set. Updated daily.`,
    path: pokemonCardsPath(params.name),
    image: cardImage(top.id, 400),
    noindex: pokemonInGoogle(params.name) ? false : pokemonListOpen(p.cards) ? "google" : true,
  });
}

export default function PokemonCards({ params }: Props) {
  const p = cardsOf(params.name);
  if (!p) notFound();
  const { name, cards } = p;
  const sets = readSetNames();
  const day = readSets().generatedAt.slice(0, 10);
  const priced = cards.filter((c) => c.v > 0);
  const [top, low] = [priced[0], priced[priced.length - 1]];
  const where = (c: CardLite) => [sets.get(c.set), c.no].filter(Boolean).join(", ");
  const family = SPECIES_BY_SLUG.get(params.name)!.family.flatMap((s) => (readPokemonCards().has(s) ? [SPECIES_BY_SLUG.get(s)!] : []));
  const sealed = POKEMON_BY_SLUG.get(params.name);
  const setCount = new Set(cards.map((c) => c.set)).size;
  const over = priced.filter((c) => c.v >= 10000).length;
  const faq = top
    ? [
        { q: `What is the most valuable ${name} card?`, a: `${top.n} (${where(top)}), at ${usd(top.v)} on TCGplayer's market price on ${shortDate(day)}.${priced[1] ? ` Next is ${priced[1].n} (${where(priced[1])}) at ${usd(priced[1].v)}.` : ""}` },
        { q: `How many ${name} cards are there?`, a: `We list ${cards.length} ${name} cards from ${setCount} English sets and promo lists, counting each artwork and special print TCGplayer lists on its own.${over ? ` ${over} of them ${over === 1 ? "is" : "are"} worth US$100 or more.` : ""}` },
        { q: `What is the cheapest ${name} card?`, a: `${low.n} (${where(low)}), at ${usd(low.v)} before shipping.` },
      ]
    : [];
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { href: POKEMON_CARDS, label: "By Pokémon" }, { label: name }]} />
      <h1 className="ph-h1">{name} card prices</h1>
      <p className="mt-3 max-w-3xl text-muted" data-answer="">
        <AnswerLead parts={chaseAnswer(name, priced.map((c) => ({ name: `${c.n} (${where(c)})`, price: usd(c.v) })), day)} />
        {cards.length} {cards.length === 1 ? "card" : "cards"} from {setCount} {setCount === 1 ? "set" : "sets"}.
      </p>
      <TitleAds />
      {(family.length > 0 || sealed) && (
        <nav aria-label={`More like ${name}`} className="mt-5 flex flex-wrap gap-2">
          {family.map((f) => (
            <Link key={f.slug} href={pokemonCardsPath(f.slug)} prefetch={false} className="chip min-h-10">
              {f.name} cards
            </Link>
          ))}
          {sealed && (
            <Link href={`/us/pokemon/${sealed.slug}`} prefetch={false} className="chip min-h-10">
              {name} boxes and tins
            </Link>
          )}
        </nav>
      )}
      <Section id="top" title={`Most valuable ${name} cards`} className="mt-8">
        <CardTiles cards={cards.slice(0, 10)} setNames={sets} eager={5} />
      </Section>
      {cards.length > 10 && (
        <Section id="all" title={`Every ${name} card`} kicker="By price">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line text-left text-xs text-muted">
                <th scope="col" className="py-2 pr-3 font-semibold">Card</th>
                <th scope="col" className="hidden py-2 pr-3 font-semibold sm:table-cell">Set</th>
                <th scope="col" className="hidden py-2 pr-3 font-semibold sm:table-cell">Number</th>
                <th scope="col" className="py-2 text-right font-semibold">TCGplayer</th>
              </tr>
            </thead>
            <tbody>
              {cards.map((c) => (
                <tr key={c.id} className="border-b border-line">
                  <td className="py-1.5 pr-3">
                    <Link href={cardPath(c.set, c.s)} prefetch={false} rel={cardLinkRel(c.v)} className="inline-flex min-h-8 flex-col justify-center font-medium hover:text-brand hover:underline">
                      {c.n}
                      <span className="text-xs font-normal text-muted sm:hidden">{where(c)}</span>
                    </Link>
                  </td>
                  <td className="hidden py-1.5 pr-3 sm:table-cell">
                    <Link href={`${CARDS_HUB}/${c.set}`} prefetch={false} className="text-muted hover:text-brand hover:underline">
                      {sets.get(c.set)}
                    </Link>
                  </td>
                  <td className="tabular hidden py-1.5 pr-3 text-muted sm:table-cell">{c.no}</td>
                  <td className="tabular whitespace-nowrap py-1.5 text-right">{c.v ? usd(c.v) : "–"}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-xs text-muted">Each card&rsquo;s dearest printing at TCGplayer&rsquo;s market price, in US dollars, before shipping. Updated {shortDate(day)}.</p>
        </Section>
      )}
      <HubFaqSection faq={faq} title={`Questions about ${name} cards`} />
    </div>
  );
}
