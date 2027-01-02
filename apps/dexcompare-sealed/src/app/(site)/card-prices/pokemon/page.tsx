import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { PokemonTiles } from "@/components/CardPriceParts";
import { Section } from "@/components/Section";
import { AnswerLead } from "@/components/AnswerLine";
import { chaseAnswer } from "@/lib/answer-lines";
import { pokemonCardsPath, pokemonListOpen, POKEMON_CARDS } from "@/lib/card-pokemon";
import { CARDS_HUB, money } from "@/lib/card-prices";
import { readPokemonCards, readPokemonCounts, readSets } from "@/lib/card-prices-data";
import { pageMeta } from "@/lib/seo";
import { SITE_NAME } from "@/lib/site";

// Every Pokémon with a priced card (DECISIONS.md 2027-01-02): the dearest as tiles, then all of them A to Z. CDN-cached a day.
export const dynamic = "force-dynamic";

export function generateMetadata(): Metadata {
  return pageMeta({
    title: "Card Prices by Pokémon: Every Pokémon A to Z",
    description: "Pick a Pokémon and see every one of its cards with today's TCGplayer market price, the most valuable first. Updated daily.",
    path: POKEMON_CARDS,
    noindex: "google",
  });
}

export default function PokemonCardIndex() {
  const all = readPokemonCounts();
  if (!all.length) notFound();
  const lists = readPokemonCards();
  const byLetter = new Map<string, typeof all>();
  for (const p of [...all].sort((a, b) => a.name.localeCompare(b.name, "en"))) (byLetter.get(p.name[0]) ?? byLetter.set(p.name[0], []).get(p.name[0])!).push(p);
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/", label: SITE_NAME }, { href: CARDS_HUB, label: "Card prices" }, { label: "By Pokémon" }]} />
      <h1 className="ph-h1">Card prices by Pokémon</h1>
      <p className="mt-3 max-w-3xl text-muted" data-answer="">
        <AnswerLead parts={chaseAnswer("Pokémon", all.map((p) => ({ name: [p.top.n, p.top.no].filter(Boolean).join(" "), price: money(p.top.v, "USD") })), readSets().generatedAt.slice(0, 10))} />
        Pick one of {all.length.toLocaleString("en-US")} Pokémon to see all its cards.
      </p>
      <TitleAds />
      <nav aria-label="Jump to a letter" className="mt-5 flex flex-wrap gap-1.5">
        {[...byLetter.keys()].map((l) => (
          <a key={l} href={`#${l.toLowerCase()}`} className="chip min-h-10 min-w-10 justify-center">
            {l}
          </a>
        ))}
      </nav>
      <Section id="top" title="The dearest card of each" className="mt-10">
        <PokemonTiles list={all.slice(0, 12)} eager={4} />
      </Section>
      <Section id="all" title="Every Pokémon, A to Z">
        <div className="grid gap-8">
          {[...byLetter].map(([letter, list]) => (
            <div key={letter} id={letter.toLowerCase()} className="scroll-mt-24">
              <h3 className="mb-2 text-lg font-bold">{letter}</h3>
              <ul className="grid grid-cols-2 gap-x-6 sm:grid-cols-3 lg:grid-cols-5">
                {list.map((p) => (
                  <li key={p.slug}>
                    <Link href={pokemonCardsPath(p.slug)} prefetch={false} rel={pokemonListOpen(lists.get(p.slug) ?? []) ? undefined : "nofollow"} className="flex min-h-10 items-center justify-between gap-2 border-b border-line py-1.5 text-sm hover:text-brand">
                      <span className="min-w-0 truncate">{p.name}</span>
                      <span className="tabular shrink-0 text-xs text-muted">{p.cards}</span>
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
