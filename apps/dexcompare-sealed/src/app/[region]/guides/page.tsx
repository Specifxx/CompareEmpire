import { TitleAds } from "@/components/TitleAds";
import Link from "next/link";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { latestGuides } from "@/content/guides";
import { COUNTRY_GUIDE } from "@/content/guides/country-prices";
import { andList, fixedPacks, newestReleased, packsBySeries, upcomingSets } from "@/content/guides/facts";
import { GuideCard, GuideThumb, guideHref, setHref, typeHref } from "@/content/guides/kit";
import { guidePhotoUrls } from "@/content/guides/photos";
import { guideThumbs } from "@/content/guides/thumbs";
import { thumb } from "@/lib/images";
import { regionOrNotFound } from "@/lib/regions";
import { PRODUCT_TYPES } from "@/lib/sealed-title";
import { guidesIndexTitle, titleText } from "@/lib/hub-copy";
import { jsonLd, pageMeta, regionAlternates } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";

// The guides index: the region's guides as cards, each with a thumbnail: a photo of the product it is about and its price today
// (content/guides/thumbs.ts: one scoped read), or the guide's static share image.
// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR: an ISR write
// costs about twenty renders, and the data only changes with a release, which empties the CDN anyway.
export const dynamic = "force-dynamic";

export function generateMetadata({ params }: { params: { region: string } }): Metadata {
  const r = regionOrNotFound(params.region);
  const title = guidesIndexTitle(r);
  return {
    ...pageMeta({
      title: titleText(title),
      description: `Plain-English guides to buying Pokémon TCG sealed product in ${r.inName}: pack counts, booster box vs ETB vs bundle, pre-orders and more, with today’s prices.`,
      path: `/${r.region}/guides`,
      alternates: regionAlternates(r.region, "/guides"),
    }),
    title,
  };
}

export default async function GuidesIndex({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const list = latestGuides(r.region);
  // How each big chain sells (retailers.ts; owner, 2027-01-02) stands first, in a group of its own; the rest follow.
  const retailers = list.filter((g) => g.retailer);
  const others = list.filter((g) => !g.retailer);
  const [etbNow, etbBefore] = packsBySeries("etb");
  const today = new Date().toISOString().slice(0, 10);
  const thumbs = await guideThumbs(r, list, today);
  // Where the guides lead: the product types and the newest sets (sets.ts), as plain internal links.
  const sets = [...upcomingSets(today).slice(0, 2), ...newestReleased(today, 6)];
  // The answer most people come for, before they pick a guide: pack counts from packs.ts.
  const quick = [
    { k: "Booster box", v: fixedPacks("booster-box"), href: typeHref(r, "booster-box") },
    { k: "Elite Trainer Box", v: etbNow.packs, href: typeHref(r, "etb") },
    { k: "Booster bundle", v: fixedPacks("booster-bundle"), href: typeHref(r, "booster-bundle") },
    { k: "Build & Battle Box", v: fixedPacks("build-battle"), href: typeHref(r, "build-battle") },
  ];
  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Pokémon sealed buying guides (${r.name})`,
    itemListElement: list.map((g, i) => ({ "@type": "ListItem", position: i + 1, name: g.title, url: `${SITE_URL}${guideHref(r, g.slug)}` })),
  };
  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Guides" }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Guides</div>
        <h1 className="mt-2 ph-h1">Pokémon sealed buying guides</h1>
        <p className="ph-lede">
          Plain-English answers to what people ask before they buy Pokémon TCG sealed product in {r.inName}. Pack counts come from the publisher’s product listings, as
          recorded in our data, and prices from today’s listings at the stores we compare.
        </p>
        <TitleAds />
      </header>

      <section aria-labelledby="quick" className="note mt-8 p-4 sm:mt-10 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          <h2 id="quick" className="font-display text-lg font-bold">
            Packs at a glance
          </h2>
          <Link href={guideHref(r, "how-many-packs-in-pokemon-products")} prefetch={false} className="text-sm font-semibold text-brand hover:underline">
            Every product’s pack count →
          </Link>
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {quick.map((q) => (
            <div key={q.k} className="rounded-xl bg-raised px-4 py-3 ring-1 ring-inset ring-line">
              <dt className="text-xs font-medium text-muted">
                <Link href={q.href} prefetch={false} className="hover:text-brand hover:underline">
                  {q.k}
                </Link>
              </dt>
              <dd className="tabular mt-1 font-display text-2xl font-bold">
                {q.v} <span className="text-sm font-semibold text-muted">packs</span>
              </dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 text-xs leading-5 text-muted">
          Elite Trainer Boxes: {etbNow.packs} in {andList([...etbNow.series].reverse())} sets, {etbBefore.packs} in older ones.
        </p>
      </section>

      {retailers.length > 0 && (
        <section aria-labelledby="retailers" className="mt-10 sm:mt-12">
          <h2 id="retailers" className="sec-h2">
            Retailer guides
          </h2>
          <p className="mt-1 text-sm text-muted">How each big chain sells Pokémon cards: drawings, queues, invitations and limits, step by step.</p>
          <ul role="list" className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {retailers.map((g) => (
              <li key={g.slug}>
                <Link href={guideHref(r, g.slug)} prefetch={false} className="group flex h-full items-center gap-4 tile p-3">
                  <span className="plate flex h-20 w-20 shrink-0 items-center justify-center">
                    <img src={thumb(thumbs.get(g.slug)?.imageUrl, 200) ?? guidePhotoUrls(g.slug)[0]} alt={`Pokémon TCG box for the guide to buying at ${g.retailer}`} width={80} height={80} loading="lazy" decoding="async" className="h-full w-full object-contain p-1.5 mix-blend-multiply" />
                  </span>
                  <span className="min-w-0">
                    <h3 className="font-display text-base font-bold leading-snug group-hover:text-brand">How to buy at {g.retailer}</h3>
                    <span className="mt-1 line-clamp-2 text-sm leading-5 text-muted">{g.description}</span>
                    <span className="mt-1.5 block text-sm font-semibold text-brand">View guide →</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <ul role="list" className="gc-list mt-10 grid gap-x-5 gap-y-5 sm:mt-12 sm:grid-cols-2 sm:gap-x-6 sm:gap-y-12 lg:grid-cols-3">
        {others.map((g) => (
          <li key={g.slug}>
            <GuideCard r={r} guide={g} product={thumbs.get(g.slug)} />
          </li>
        ))}
        {/* The one guide that compares every market: the same page from every region's index. */}
        <li>
          <Link href={COUNTRY_GUIDE.path} prefetch={false} className="gc group">
            <div className="gc-thumb">
              <GuideThumb r={r} guide={COUNTRY_GUIDE} />
            </div>
            <div className="gc-body">
              <span className="eyebrow">{COUNTRY_GUIDE.kicker}</span>
              <h2 className="gc-title">{COUNTRY_GUIDE.h1}</h2>
              <p className="gc-desc">{COUNTRY_GUIDE.description}</p>
              <span className="gc-foot justify-end gc-read">Compare all seven markets →</span>
            </div>
          </Link>
        </li>
      </ul>

      <div className="mt-16 grid gap-10 border-t border-line pt-10 sm:mt-20 lg:grid-cols-2">
        <section aria-labelledby="by-product">
          <h2 id="by-product" className="sub-h2">
            Compare by product
          </h2>
          <ul role="list" className="mt-4 flex flex-wrap gap-2">
            {PRODUCT_TYPES.slice(0, 10).map((t) => (
              <li key={t.slug}>
                <Link href={typeHref(r, t.key)} prefetch={false} className="chip min-h-10">
                  {t.plural}
                </Link>
              </li>
            ))}
          </ul>
        </section>
        <section aria-labelledby="by-set">
          <h2 id="by-set" className="sub-h2">
            Newest sets
          </h2>
          <ul role="list" className="mt-4 flex flex-wrap gap-2">
            {sets.map((s) => (
              <li key={s.code}>
                <Link href={setHref(r, s)} prefetch={false} className="chip min-h-10">
                  {s.name}
                  {s.releaseDate > today && <span className="tag">Coming soon</span>}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      </div>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
    </div>
  );
}
