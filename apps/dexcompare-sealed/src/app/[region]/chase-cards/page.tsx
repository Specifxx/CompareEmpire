import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import type { Metadata } from "next";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ChaseCards } from "@/components/ChaseCards";
import { cardListHref } from "@/lib/card-prices-data";
import { chaseAnswer } from "@/lib/answer-lines";
import { chaseUsd, hotCardSets } from "@/lib/chase-cards";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { regionOrNotFound } from "@/lib/regions";
import { pageMeta, regionAlternates } from "@/lib/seo";
import { RegionLine } from "@/components/RegionLine";

// The hottest Pokémon single cards (owner, 2026-12-19: "bring back some of the singles features"; DECISIONS.md): the chase cards of
// the newest released sets, newest set first, each with TCGplayer's market price (US$, recent sales), a TCGplayer link, an eBay
// search and PSA 10 copies on eBay. No card page of our own (DECISIONS.md 2026-12-07): every row leaves on a paid link. One page per
// region, noindex,follow for Google until the December 2026 core update settles (the owner decides when it goes to Google); linked from the menu
// and from the set pages' chase tables.
export const dynamic = "force-dynamic";
const HOT_CARD_SETS = 6;

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const title = hubTitle("The Pokémon cards worth pulling right now");
  return {
    ...pageMeta({
      title: titleText(title),
      description: "The most valuable cards of the newest Pokémon TCG sets, with TCGplayer's market price and links to TCGplayer, eBay and PSA 10 copies.",
      path: `/${r.region}/chase-cards`,
      alternates: regionAlternates(r.region, "/chase-cards", []),
      // Held back for Google's sake, so only Googlebot is told (lib/seo.ts pageMeta). The same US-dollar cards in every region: one page of them.
      noindex: r.region === "us" ? "google" : true,
    }),
    title,
  };
}

export default function HotCards({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const sets = hotCardSets(HOT_CARD_SETS);
  const newest = sets[0];
  const line = newest ? chaseAnswer(newest.set.name, newest.cards.map((c) => ({ name: c.n, price: chaseUsd(c.v) })), newest.read) : [];
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Chase cards" }]} />
      <h1 className="ph-h1">The Pokémon cards worth pulling right now</h1>
      <p className="ph-lede" data-answer="">
        <AnswerLead parts={line} />
        The dearest cards of the newest sets, newest set first. Market price: what each card has recently sold for, in US dollars.
      </p>
      <RegionLine />
      <TitleAds />
      {sets.length > 0 && (
        <nav aria-label="Sets on this page" className="mt-5 flex flex-wrap gap-2">
          {sets.map(({ set }) => (
            <a key={set.slug} href={`#chase-${set.slug}`} className="chip">
              {set.name}
            </a>
          ))}
        </nav>
      )}
      {sets.map(({ set, cards }) => (
        <ChaseCards
          key={set.slug}
          id={`chase-${set.slug}`}
          title={`${set.name}: the cards worth pulling`}
          setName={set.name}
          region={r.region}
          cards={cards}
          on="hot"
          setHref={cardListHref(set.name)}
        />
      ))}
      {sets.length === 0 && <p className="mt-8 text-muted">Card prices are being refreshed. Check back in a few hours.</p>}
      <p className="mt-10 text-sm text-muted">
        Looking for sealed product instead? <Link href={`/${r.region}/sets`} prefetch={false} className="font-semibold text-ink underline decoration-line underline-offset-2">Every set&rsquo;s booster boxes, ETBs and bundles</Link>.
      </p>
    </div>
  );
}
