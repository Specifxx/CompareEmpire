import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { CardSearchForm, CardTiles, PokemonTiles } from "@/components/CardPriceParts";
import { Section } from "@/components/Section";
import { AnswerLead } from "@/components/AnswerLine";
import { chaseAnswer } from "@/lib/answer-lines";
import { CARDS_HUB, money } from "@/lib/card-prices";
import { CARD_LISTS_IN_GOOGLE, GOOGLE_POKEMON } from "@/lib/card-google";
import { POKEMON_CARDS } from "@/lib/card-pokemon";
import { readMovers, readPokemonCounts, readSetNames, readSets } from "@/lib/card-prices-data";
import { shortDate } from "@/lib/hub-copy";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// Pokémon card prices (DECISIONS.md 2026-12-25): search, the dearest cards, every set by year. Rendered per request and kept by Vercel's
// CDN for a day (next.config.js CDN_PAGES); reads only data/card-prices/, never a cookie, header or session.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMeta({
    title: "Pokémon Card Prices: Every Card, Set and Pokémon",
    description: "Pokémon card prices for every set: TCGplayer's market price in US dollars and Cardmarket's trend price in euros, updated daily.",
    path: CARDS_HUB,
    noindex: CARD_LISTS_IN_GOOGLE ? false : "google",
  });
}

export default function CardPricesHub() {
  const movers = readMovers();
  const { sets, top, generatedAt } = readSets();
  if (!sets.length) notFound();
  const byYear = new Map<string, typeof sets>();
  for (const s of sets) {
    const y = s.released?.slice(0, 4) ?? "Promos and other sets";
    (byYear.get(y) ?? byYear.set(y, []).get(y)!).push(s);
  }
  // The Pokémon collectors look up most (lib/card-google.ts), in that list's order.
  const counts = new Map(readPokemonCounts().map((p) => [p.slug, p]));
  const popular = GOOGLE_POKEMON.flatMap((s) => counts.get(s) ?? []).slice(0, 12);
  const total = sets.reduce((n, s) => n + s.cards, 0);
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { label: "Card prices" }]} />
      <h1 className="ph-h1">Pokémon card prices</h1>
      <p className="mt-3 max-w-3xl text-muted" data-answer="">
        <AnswerLead parts={chaseAnswer("Pokémon", top.map((c) => ({ name: [c.n, c.no].filter(Boolean).join(" "), price: money(c.v, "USD") })), generatedAt.slice(0, 10))} />
        {total.toLocaleString("en-US")} English cards in {sets.length} sets, at TCGplayer in US dollars and Cardmarket in euros. Updated {shortDate(generatedAt.slice(0, 10))}.
      </p>
      <TitleAds />
      <CardSearchForm className="mt-5 max-w-xl" />
      <div className="mt-4 flex flex-wrap gap-2">
        <Link href={POKEMON_CARDS} prefetch={false} className="chip min-h-11">
          Browse by Pokémon
        </Link>
        {movers && (
          <Link href={`${CARDS_HUB}/movers`} prefetch={false} className="chip min-h-11">
            Rising and falling this week
          </Link>
        )}
        <Link href="/us/tools/card-value" prefetch={false} className="chip min-h-11">
          Add up your cards
        </Link>
        <Link href="/us/tools/set-checklist" prefetch={false} className="chip min-h-11">
          Set checklists and costs
        </Link>
      </div>
      <Section id="top" title="The most valuable cards right now" className="mt-10">
        <CardTiles cards={top} setNames={readSetNames()} eager={5} />
      </Section>
      {popular.length > 0 && (
        <Section id="pokemon" title="Card prices by Pokémon" href={POKEMON_CARDS} linkLabel="Every Pokémon">
          <PokemonTiles list={popular} />
        </Section>
      )}
      <Section id="sets" title="Card prices by set">
        <div className="grid gap-8">
          {[...byYear].map(([year, list]) => (
            <div key={year}>
              <h3 className="mb-3 text-lg font-bold">{year}</h3>
              <ul className="grid grid-cols-[minmax(0,1fr)] gap-x-6 gap-y-1 sm:grid-cols-2 lg:grid-cols-3">
                {list.map((s) => (
                  <li key={s.slug}>
                    <Link href={`${CARDS_HUB}/${s.slug}`} prefetch={false} className="flex min-h-10 items-center justify-between gap-3 border-b border-line py-1.5 hover:text-brand">
                      <span className="min-w-0 truncate">{s.name}</span>
                      <span className="shrink-0 text-xs text-muted">{s.cards} {s.cards === 1 ? "card" : "cards"}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </Section>
    </div>
  );
}
