import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cache } from "react";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { BoxWorth } from "@/components/box-worth/BoxWorth";
import { boxWorthAnswer } from "@/lib/answer-lines";
import { boxValuePage, RANK_FLOOR, type BoxValuePage } from "@/lib/box-ev/page-data";
import { KIND_LABEL } from "@/lib/box-ev/shared";
import { CARDS_HUB } from "@/lib/card-prices";
import { dayMonthYear } from "@/lib/format";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { regionOrNotFound } from "@/lib/regions";
import { jsonLd, pageMeta, withPokemon } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { RegionLine } from "@/components/RegionLine";

// Box worth, one set (DECISIONS.md 2026-12-27): is a box of this set worth opening? Counted pull rates (src/content/box-odds) against
// TCGplayer's US$ card prices (data/card-prices), worked out in lib/box-ev. Google sees the US page only: every sum is in US dollars, so
// the other regions' pages differ by one line. Rendered per request and kept by Vercel's CDN (next.config.js CDN_PAGES).
export const dynamic = "force-dynamic";

const load = cache((region: string, set: string) => boxValuePage(regionOrNotFound(region), set));

const usd = (c: number) => `$${Math.round(c / 100).toLocaleString("en-US")}`;
/** "a Pokémon Delta Reign box", "a Pokémon 151 bundle". */
const thing = (d: BoxValuePage) => `${withPokemon(d.set.name)} ${d.boxes[0].kind === "box" ? "Booster Box" : "Booster Bundle"}`;

function describe(d: BoxValuePage): string {
  const parts = d.boxes.map((b) => {
    const price = d.prices[b.kind]?.us?.cents;
    return `a ${KIND_LABEL[b.kind]} holds about ${usd(d.ev[b.kind] ?? 0)} of cards${price ? ` and costs ${usd(price)}` : ""}`;
  });
  return `On average ${parts.join("; ")}. ${d.set.name} pull rates per box, the best cards and their odds, and a check on your own price.`;
}

export async function generateMetadata({ params }: { params: { region: string; set: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const d = await load(params.region, params.set);
  if (!d) return {};
  const title = hubTitle(`Is a ${thing(d)} Worth Opening?`);
  return { ...pageMeta({ title: titleText(title), description: describe(d), path: `/${r.region}/box-value/${d.set.slug}`, noindex: r.region !== "us" || "google" }), title };
}

export default async function BoxValueSetPage({ params }: { params: { region: string; set: string } }) {
  const r = regionOrNotFound(params.region);
  const d = await load(params.region, params.set);
  if (!d) notFound();
  const { set, odds } = d;
  const main = d.boxes[0].kind;
  const ld = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: `Is a ${thing(d)} worth opening?`,
    description: describe(d),
    url: `${SITE_URL}/${r.region}/box-value/${set.slug}`,
    isBasedOn: odds.source,
    dateModified: d.pricesAt || undefined,
  };
  const src = "font-semibold text-brand underline underline-offset-2";
  const small = odds.small ? `Early numbers: only ${odds.packs} packs had been counted when we read them, so this can still move a lot.` : null;

  return (
    <div className="page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: `/${r.region}/box-value`, label: "Box worth" }, { label: set.name }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Box worth · {set.name}</div>
        <h1 className="mt-2 ph-h1">
          Is a {thing(d)} worth opening?
        </h1>
        <p className="ph-lede" data-answer="">
          <AnswerLead parts={boxWorthAnswer(`${set.name} ${KIND_LABEL[main]}`, d.ev[main] ?? 0, d.prices[main]?.us?.cents ?? null, d.pricesAt)} />
          From {odds.packs} counted packs, cards under {usd(RANK_FLOOR)} left out.
        </p>
        <RegionLine />
        <TitleAds />
      </header>

      <BoxWorth setSlug={set.slug} setHref={`/${r.region}/sets/${set.slug}`} setName={set.name} boxes={d.boxes} prices={d.prices} smallCount={small} />

      <section aria-labelledby="how" className="mt-12 max-w-3xl">
        <h2 id="how" className="text-2xl font-bold">
          How it&rsquo;s worked out
        </h2>
        <ul className="mt-4 grid gap-3 text-[15px] leading-6">
          <li>
            <strong>Pull rates:</strong> {odds.packs} opened packs, counted by {odds.by} and published by{" "}
            <a href={odds.source} rel="noopener" target="_blank" className={src}>
              {odds.sourceName}
            </a>{" "}
            (read {dayMonthYear(odds.read)}). The Pokémon Company prints no odds.
            {odds.also && (
              <>
                {" "}
                {odds.also.what}: {odds.also.packs} packs counted by {odds.also.by}, from{" "}
                <a href={odds.also.source} rel="noopener" target="_blank" className={src}>
                  {odds.also.sourceName}
                </a>
                .
              </>
            )}
          </li>
          <li>
            <strong>Card prices:</strong> TCGplayer&rsquo;s US$ market price of each card and finish{d.pricesAt ? `, read ${dayMonthYear(d.pricesAt)}` : ""}. Before selling fees.
          </li>
          {d.missing.length > 0 && (
            <li>
              <strong>Left out:</strong> {d.missing.join(" and ")}. Too few have been counted to give a rate, so they add nothing here and the real average is a little higher.
            </li>
          )}
        </ul>
        <details className="faq mt-4">
          <summary>The fine print</summary>
          <p>
            Within a rarity every card is counted as equally likely. The average adds up every slot of every pack; the 2,000 simulated ones are opened a card at a time with the
            same rates, which shows the spread an average hides. Your box can hold more or less than this.
          </p>
        </details>
      </section>

      <nav aria-label="Next" className="mt-10 flex flex-wrap gap-2">
        <Link href={`/${r.region}/sets/${set.slug}`} prefetch={false} className="chip py-2">
          Every {set.name} product in stock
        </Link>
        <Link href={`${CARDS_HUB}/${d.odds.group}`} prefetch={false} className="chip py-2">
          {set.name} card prices
        </Link>
        <Link href={`/${r.region}/box-value`} prefetch={false} className="chip py-2">
          Compare every box
        </Link>
      </nav>
    </div>
  );
}
