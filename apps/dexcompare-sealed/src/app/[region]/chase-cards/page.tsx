import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ChaseCards } from "@/components/ChaseCards";
import { hotCardSets } from "@/lib/chase-cards";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { regionOrNotFound } from "@/lib/regions";
import { pageMeta, regionAlternates } from "@/lib/seo";

// The hottest Pokémon single cards (owner, 2026-12-19: "bring back some of the singles features"; DECISIONS.md): the chase cards of
// the newest released sets, newest set first, each with TCGplayer's market price (US$, recent sales), a TCGplayer link, an eBay
// search and PSA 10 copies on eBay. No card page of our own (DECISIONS.md 2026-12-07): every row leaves on a paid link. One page per
// region, noindex,follow until the December 2026 core update settles (the owner decides when it goes to Google); linked from the menu
// and from the set pages' chase tables.
export const dynamic = "force-dynamic";
export const HOT_CARD_SETS = 6;

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const title = hubTitle("The Pokémon cards worth pulling right now");
  return {
    ...pageMeta({
      title: titleText(title),
      description: "The most valuable cards of the newest Pokémon TCG sets, with TCGplayer's market price and links to TCGplayer, eBay and PSA 10 copies.",
      path: `/${r.region}/chase-cards`,
      alternates: regionAlternates(r.region, "/chase-cards", []),
      noindex: true,
    }),
    title,
  };
}

export default function HotCards({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const sets = hotCardSets(HOT_CARD_SETS);
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Chase cards" }]} />
      <h1 className="ph-h1">The Pokémon cards worth pulling right now</h1>
      <p className="ph-lede">
        The most valuable cards of the newest sets, newest set first. The price is TCGplayer&rsquo;s market price: what each card has recently sold for, in US
        dollars.
      </p>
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
        />
      ))}
      {sets.length === 0 && <p className="mt-8 text-muted">Card prices are being refreshed. Check back in a few hours.</p>}
      <p className="mt-10 text-sm text-muted">
        Looking for sealed product instead? <Link href={`/${r.region}/sets`} prefetch={false} className="font-semibold text-ink underline decoration-line underline-offset-2">Every set&rsquo;s booster boxes, ETBs and bundles</Link>.
      </p>
    </div>
  );
}
