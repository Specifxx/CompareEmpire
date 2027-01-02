import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { ChaseCards } from "@/components/ChaseCards";
import { MerchGrid } from "@/components/merch/MerchGrid";
import { Section } from "@/components/Section";
import { MERCH_CATEGORIES, MERCH_ITEMS } from "@/content/merch";
import { chaseFor, readChase } from "@/lib/chase-cards";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { faqJsonLd } from "@/lib/hub-summary";
import { merchByCat, merchIndexable, merchPath, orderMerch } from "@/lib/merch";
import { merchClicks } from "@/lib/merch-data";
import { regionOrNotFound, REGION_LIST } from "@/lib/regions";
import { itemListJsonLd, jsonLd, pageMeta, regionAlternates } from "@/lib/seo";
import { SETS } from "@/lib/sets";
import { MerchNotes } from "./merch-notes";
import { RegionLine } from "@/components/RegionLine";

// The Pokémon merch, games and LEGO hub (owner, 2026-12-17; lib/merch.ts, src/content/merch.ts): the hottest items, each category's
// top four, the newest set's chase cards, and the questions. Indexable only where the region has its own Amazon (MERCH_INDEX_REGIONS).
export const dynamic = "force-dynamic";

const INDEX_REGIONS = REGION_LIST.filter((r) => merchIndexable(r.region));
const FAQ = [
  { q: "Where do these prices come from?", a: "Amazon's price comes from Amazon's own product API and is shown with the time it was checked. eBay's is the cheapest new, Buy It Now listing from a seller in your country with postage stated, checked once a day. We never type a price in by hand." },
  { q: "Why is there no price on some items?", a: "When we cannot be sure a listing is the exact item (the right edition, size or set number), we show a search link instead of a price. A wrong price is worse than none." },
  { q: "Do you sell anything?", a: "No. DexCompare compares prices and links to the seller. Some links are paid (marked Ad): the seller may pay us a commission, at no cost to you." },
];

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const title = hubTitle(`Pokémon merch, games and LEGO prices in ${r.inName}`);
  return {
    ...pageMeta({
      title: titleText(title),
      description: `Compare prices on Pokémon video games, LEGO Pokémon sets, Squishmallows, Funko Pop, figures and card accessories in ${r.inName}: Amazon and eBay side by side.`,
      path: merchPath(r.region),
      alternates: regionAlternates(r.region, "/merch", INDEX_REGIONS),
      noindex: !merchIndexable(r.region),
    }),
    title,
  };
}

export default function MerchHub({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const hot = orderMerch(MERCH_ITEMS, merchClicks).slice(0, 12);
  const chase = readChase();
  const chaseSet = SETS.find((s) => chaseFor(s.slug, chase).length >= 3);
  const ld = itemListJsonLd({ name: `Pokémon merch, games and LEGO in ${r.inName}`, path: merchPath(r.region), items: hot.map((i) => ({ path: merchPath(r.region, i.cat, i.slug), name: i.name })) });
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Merch & games" }]} />
      <h1 className="ph-h1">Pokémon merch, games and LEGO in {r.inName}</h1>
      <p className="ph-lede">The Pokémon things people buy beyond the cards: Switch games, LEGO sets, plush, figures and card accessories, with Amazon and eBay side by side.</p>
      <RegionLine />
      <TitleAds />
      <nav aria-label="Merch categories" className="mt-5 flex flex-wrap gap-2">
        {MERCH_CATEGORIES.map((c) => (
          <Link key={c.slug} href={merchPath(r.region, c.slug)} prefetch={false} className="chip">
            {c.name}
          </Link>
        ))}
      </nav>
      <Section id="hot" title="Hot right now" kicker="Most wanted this season" className="mt-10 sm:mt-12">
        <MerchGrid items={hot} region={r.region} />
      </Section>
      {MERCH_CATEGORIES.map((c) => (
        <Section key={c.slug} id={c.slug} title={c.name} kicker={c.short} href={merchPath(r.region, c.slug)} linkLabel={`All ${c.name.toLowerCase()}`}>
          <MerchGrid items={orderMerch(merchByCat(c.slug), merchClicks).slice(0, 4)} region={r.region} />
        </Section>
      ))}
      {chaseSet && <ChaseCards setName={chaseSet.name} region={r.region} cards={chaseFor(chaseSet.slug, chase)} on="merch" setHref={`/${r.region}/sets/${chaseSet.slug}`} />}
      <Section id="faq" title="Questions">
        <dl className="space-y-4">
          {FAQ.map((f) => (
            <div key={f.q}>
              <dt className="font-semibold">{f.q}</dt>
              <dd className="mt-1 text-muted">{f.a}</dd>
            </div>
          ))}
        </dl>
      </Section>
      <MerchNotes region={r.region} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd(FAQ)) }} />
    </div>
  );
}
