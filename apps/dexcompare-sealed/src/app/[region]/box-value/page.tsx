import { TitleAds } from "@/components/TitleAds";
import type { Metadata } from "next";
import Link from "next/link";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { boxValueAnswer } from "@/lib/answer-lines";
import { boxValueHref } from "@/lib/box-ev/links";
import { boxValueRanking, RANK_FLOOR } from "@/lib/box-ev/page-data";
import { KIND_LABEL } from "@/lib/box-ev/shared";
import { lastCheckedAt } from "@/lib/data";
import { hubTitle, titleText } from "@/lib/hub-copy";
import { thumb } from "@/lib/images";
import { regionOrNotFound } from "@/lib/regions";
import { itemListJsonLd, jsonLd, pageMeta } from "@/lib/seo";
import { RegionLine } from "@/components/RegionLine";

// Which Pokémon box is worth opening (DECISIONS.md 2026-12-27): every box and bundle we have counted pull rates for
// (src/content/box-odds), its average opened value at the default floor against the cheapest US price. Every number is US dollars
// (TCGplayer's market prices), so the page is the same list in every region: Google sees the US one only. Rendered per request and kept
// by Vercel's CDN (next.config.js CDN_PAGES).
export const dynamic = "force-dynamic";

const TITLE = "Which Pokémon Box Is Worth Opening? Value vs Price by Set";
const usd = (c: number) => `$${Math.round(c / 100).toLocaleString("en-US")}`;

export function generateMetadata({ params }: { params: { region: string } }): Metadata {
  const r = regionOrNotFound(params.region);
  const title = hubTitle(TITLE);
  return {
    ...pageMeta({
      title: titleText(title),
      description: "Pokémon booster boxes and bundles ranked by what the cards inside are worth against what the box costs today, from counted pull rates and TCGplayer prices.",
      path: `/${r.region}/box-value`,
      noindex: r.region !== "us",
    }),
    title,
  };
}

export default async function BoxValueIndex({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const [rows, checked] = await Promise.all([boxValueRanking(), lastCheckedAt("US")]);
  // A small count can sit in the list, marked; it never carries the page's one-line answer while a bigger one is there to do it.
  const best = rows.find((x) => x.ratio != null && !x.small) ?? rows.find((x) => x.ratio != null) ?? null;
  const first = rows[0]?.ratio != null && rows[0] !== best ? rows[0] : null;
  const name = (x: (typeof rows)[number]) => `${x.set.name} ${KIND_LABEL[x.kind]}`;
  const line = boxValueAnswer(best && { name: name(best), ev: best.ev, price: best.price! }, checked);
  const ld = itemListJsonLd({ name: "Pokémon boxes and bundles by opened value against price", path: `/${r.region}/box-value`, items: rows.map((x) => ({ path: boxValueHref(r.region, x.set.slug, x.kind), name: name(x), image: x.image ?? undefined })) });

  return (
    <div className="page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Box worth" }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Box worth</div>
        <h1 className="mt-2 ph-h1">Which Pokémon box is worth opening?</h1>
        <p className="ph-lede" data-answer="">
          <AnswerLead parts={line} />
          {first && (
            <>
              {name(first)} shows {Math.round(first.ratio! * 100)}%, from an early count of a few hundred packs.{" "}
            </>
          )}
        </p>
        <RegionLine />
        <TitleAds />
      </header>

      <ol className="mt-8 grid gap-3 lg:grid-cols-2">
        {rows.map((x, i) => (
          <li key={`${x.set.code}-${x.kind}`}>
            <Link href={boxValueHref(r.region, x.set.slug, x.kind)} prefetch={false} className="card group grid h-full grid-cols-[4rem_minmax(0,1fr)_auto] items-center gap-x-4 p-3 hover:border-brand sm:p-4">
              <span className="flex h-16 w-16 items-center justify-center rounded-lg bg-surface">
                {x.image && <img src={thumb(x.image, 160) ?? x.image} alt={name(x)} width={64} height={64} loading={i < 6 ? "eager" : "lazy"} decoding="async" className="h-16 w-16 object-contain" />}
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold text-ink group-hover:text-brand sm:text-base">
                  <span className="tabular text-muted">{i + 1}.</span> {x.set.name}
                </span>
                <span className="block text-sm text-muted">
                  {KIND_LABEL[x.kind]}
                  {x.small ? " · small count" : ""}
                </span>
                {x.ratio != null && (
                  <span aria-hidden="true" className="mt-2 block h-1.5 overflow-hidden rounded-full bg-raised">
                    <span className="block h-full rounded-full bg-open" style={{ width: `${Math.min(100, x.ratio * 100)}%` }} />
                  </span>
                )}
              </span>
              <span className="text-right">
                <span className="tabular block text-lg font-bold text-ink">{x.ratio != null ? `${Math.round(x.ratio * 100)}% back` : usd(x.ev)}</span>
                <span className="tabular block text-xs text-muted">{x.price ? `${usd(x.ev)} of cards` : "no US price today"}</span>
                {x.price != null && <span className="tabular block text-xs text-muted">costs {usd(x.price)}</span>}
              </span>
            </Link>
          </li>
        ))}
      </ol>
      <p className="mt-6 max-w-3xl text-sm text-muted">
        &ldquo;% back&rdquo; is an average one&rsquo;s cards at TCGplayer&rsquo;s market price, divided by the cheapest US price in stock, before selling fees. Cards under{" "}
        {usd(RANK_FLOOR)} count as nothing. Pull rates are published counts of opened packs: The Pokémon Company prints no odds. Open a set to see its source, check your own
        price and change which cards count. Sets with no published count we can stand behind aren&rsquo;t listed.
      </p>
    </div>
  );
}
