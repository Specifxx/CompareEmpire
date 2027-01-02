import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import type { Metadata } from "next";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { HubFaqSection } from "@/components/HubSummary";
import { ProductGrid } from "@/components/ProductGrid";
import { Section } from "@/components/Section";
import { Ago } from "@/components/Ago";
import { comparePageDescription, comparePageTitle, loadComparePage } from "@/lib/compare-prices-page";
import { money, plural, timeAgo } from "@/lib/format";
import { homeLine } from "@/lib/home-line";
import { faqJsonLd, type HubFaq } from "@/lib/hub-summary";
import { regionOrNotFound } from "@/lib/regions";
import { breadcrumbJsonLd, itemListJsonLd, jsonLd, pageMeta, regionAlternates } from "@/lib/seo";
import { RegionLine } from "@/components/RegionLine";

// The "Compare Pokémon Card Prices" landing page: the search intent the home
// page's H1 already names, as its own page. One route per region, the US copy
// canonical / x-default (seo.ts regionAlternates), following the region-page
// pattern: the homepage is the region page, there is no root page to hang a
// single URL on. Every number is today's, from the site's own data
// (lib/compare-prices-page.ts); nothing is invented, and no section lists a
// product with no price.
export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const data = await loadComparePage(r.market);
  const title = comparePageTitle(r);
  return {
    ...pageMeta({
      title,
      description: comparePageDescription(r, data.storeCount, data.overview.inStock, r.market),
      path: `/${r.region}/compare-pokemon-card-prices`,
      alternates: regionAlternates(r.region, "/compare-pokemon-card-prices"),
    }),
    title: { absolute: `${title} | DexCompare` },
  };
}

export default async function ComparePokemonCardPricesPage({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const data = await loadComparePage(r.market);
  // Today's answer first: the box most shoppers here want, at the cheapest store that has it (lib/home-line.ts).
  const line = await homeLine(r).catch(() => []);
  const { overview } = data;
  const topPopular = data.popular[0] ?? null;
  const faq: HubFaq[] = [
    {
      q: `Which Pokémon sealed products are most popular in ${r.inName} today?`,
      a: topPopular
        ? `${topPopular.name} is the most opened and bought here right now, from ${money(topPopular.lowestPriceCents, r.market)}. The list above is ranked by what shoppers here viewed and clicked in the last 28 days, not by price.`
        : `No sealed product has enough views or clicks to rank in ${r.inName} yet. The browse page lists everything in stock instead.`,
    },
    {
      q: "Do prices include shipping?",
      a: `No. Prices are each store's listed price in ${r.currency}, and shipping is shown beside a price where the store's own checkout has been measured. ${r.taxNote}`,
    },
    {
      q: "How many stores does DexCompare check?",
      a: `${plural(data.storeCount, `${r.adjective} store`)} list Pokémon sealed products here${r.market === "US" ? ", plus TCGplayer's marketplace" : ""}. No store pays to be listed or to rank higher.`,
    },
    {
      q: "How often are prices checked?",
      a: overview.lastChecked
        ? `About twice a day; the last check was ${timeAgo(overview.lastChecked)}. A price is only as fresh as its store's last read, and each row says when that was.`
        : "About twice a day. A price is only as fresh as its store's last read, and each row says when that was.",
    },
  ];
  return (
    <div className="page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(breadcrumbJsonLd([{ href: `/${r.region}`, label: r.name }, { label: "Compare Pokémon card prices" }])) }} />
      {data.popular.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: jsonLd(
              itemListJsonLd({
                name: `Compare Pokémon card prices in ${r.inName}`,
                path: `/${r.region}/compare-pokemon-card-prices`,
                items: data.popular.slice(0, 12).map((p) => ({ path: `/${r.region}/p/${p.slug}`, name: p.name, image: p.imageUrl })),
              }),
            ),
          }}
        />
      )}
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(faqJsonLd(faq)) }} />
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Compare Pokémon card prices" }]} />
      <h1 className="ph-h1">Compare Pokémon card prices in {r.inName}</h1>
      <p className="ph-lede" data-answer="">
        <AnswerLead parts={line} />
        Today&rsquo;s sealed prices from {plural(data.storeCount, `${r.adjective} store`)}
        {r.market === "US" && " and TCGplayer"}: {overview.inStock.toLocaleString("en")} in stock, cheapest first, in {r.currency}.{" "}
        {overview.lastChecked && (
          <>
            Checked <Ago iso={overview.lastChecked.toISOString()} initial={timeAgo(overview.lastChecked)} />.
          </>
        )}
      </p>
      <RegionLine />
      <TitleAds />

      {data.popular.length > 0 && (
        <Section title="Most popular right now" href={`/${r.region}/sealed`} linkLabel="All sealed products" className="mt-10">
          <p className="-mt-1 mb-5 text-sm text-muted">What shoppers here open and buy most, each at its lowest in-stock price.</p>
          <ProductGrid products={data.popular.slice(0, 8)} region={r.region} />
        </Section>
      )}

      {data.deals.length > 0 && (
        <Section title="Cheaper than most stores today" href={`/${r.region}/deals`} linkLabel="All deals" className="mt-16 sm:mt-20">
          <p className="-mt-1 mb-5 text-sm text-muted">At least 10% under the median of 3 or more stores that have it in stock.</p>
          <ProductGrid products={data.deals.slice(0, 8)} region={r.region} />
        </Section>
      )}

      {data.mostValuable.length > 0 && (
        <Section title="Highest-priced in stock" className="mt-16 sm:mt-20">
          <p className="-mt-1 mb-5 text-sm text-muted">The dearest sealed products open in {r.inName} today, cheapest first within each.</p>
          <ProductGrid products={data.mostValuable} region={r.region} />
        </Section>
      )}

      {data.sets.length > 0 && (
        <section aria-labelledby="by-set-h" className="mt-16 sm:mt-20">
          <h2 id="by-set-h" className="sec-h2">
            Compare by set
          </h2>
          <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
            {data.sets.map(({ set, products, inStock }) => (
              <li key={set.code}>
                <Link href={`/${r.region}/sets/${set.slug}`} prefetch={false} className="chip min-h-11 w-full justify-between">
                  <span className="min-w-0 truncate">{set.name}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {inStock.toLocaleString("en")} in stock · {plural(products, "product")}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted">
            <Link href={`/${r.region}/sets`} prefetch={false} className="font-semibold text-brand hover:underline">
              All sets →
            </Link>
          </p>
        </section>
      )}

      <section aria-labelledby="by-market-h" className="mt-16 sm:mt-20">
        <h2 id="by-market-h" className="sec-h2">
          Compare by market
        </h2>
        <p className="mt-2 max-w-3xl text-sm text-muted">The same comparison in the other six markets, each in its own currency.</p>
        <ul className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {data.markets
            .filter((m) => m.region.region !== r.region)
            .map((m) => (
              <li key={m.region.region}>
                <Link href={`/${m.region.region}/compare-pokemon-card-prices`} prefetch={false} className="chip min-h-11 w-full justify-between">
                  <span className="min-w-0 truncate">Pokémon card prices in {m.region.inName}</span>
                  <span className="shrink-0 text-xs text-muted">
                    {m.inStock.toLocaleString("en")} in stock · {plural(m.stores, "store")}
                  </span>
                </Link>
              </li>
            ))}
        </ul>
      </section>

      <HubFaqSection faq={faq} id="compare-faq" title={`Questions about comparing Pokémon card prices in ${r.inName}`} />
    </div>
  );
}
