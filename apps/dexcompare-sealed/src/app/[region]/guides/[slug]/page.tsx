import { TitleAds } from "@/components/TitleAds";
import { PageFan } from "@/components/home/PageFan";
import { guidePhotoUrls } from "@/content/guides/photos";
import { descriptionIn } from "@/lib/regional-copy";
import { WeeklyDropsBox } from "@/components/WeeklyDropsBox";
import { weeklyBoxLive } from "@/lib/weekly-box";
import { ALERT_SITE_KEY } from "@/lib/alert-feed";
import { ShareButton } from "@/components/ShareButton";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Ago } from "@/components/Ago";
import { LaunchAlertRow } from "@/components/LaunchAlertRow";
import { guideLaunchSet } from "@/lib/launch";
import { AnswerLine } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NoPreFooter } from "@/components/Ebay";
import { Icon } from "@/components/Icon";
import { loadGuideData } from "@/content/guides/data";
import { GUIDE_BY_SLUG, guideAuthors, guideFor, guideHome, guideIndexed, guideMetaTitle, guidePageTitle, guideRegions } from "@/content/guides";
import { MoreGuides, Toc, TocDisclosure, typeHref } from "@/content/guides/kit";
import { GuideGallery } from "@/components/GuideGallery";
import { GUIDE_MODULES } from "@/content/guides/modules";
import { TOOL_BY_SLUG, toolHref } from "@/content/tools";
import { timeAgo } from "@/lib/format";
import { GuideSetBox } from "@/components/GuideSetBox";
import { lastCheckedAt, listedSlugs, tcgplayerTiles, type TcgplayerTile } from "@/lib/data";
import { orderSealed } from "@/lib/sealed-rank";
import { SETS } from "@/lib/sets";
import { regionOrNotFound } from "@/lib/regions";
import { formatRelease } from "@/lib/release";
import { TYPE_BY_KEY } from "@/lib/sealed-title";
import { photoOg } from "@/content/guides/photos";
import { articleJsonLd, itemListJsonLd, jsonLd, ogCardImage, pageMeta, regionAlternates } from "@/lib/seo";
import { SITE_URL } from "@/lib/site";
import { storesInMarket } from "@/lib/stores";

// A guide: evergreen prose from src/content/guides/<slug>.tsx and live blocks rendered from the region's prices at render time. Never
// at build: a build must not depend on the database.
// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR: an ISR write
// costs about twenty renders, and the data only changes with a release, which empties the CDN anyway.
export const dynamic = "force-dynamic";

const dayOf = (iso: string): string => iso.slice(0, 10);

export async function generateMetadata({ params }: { params: { region: string; slug: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const g = guideFor(params.slug, r.region);
  if (!g) return {};
  // The month in a ranked guide's title; a failed read leaves the month out.
  const checked = g.ranked ? ((await lastCheckedAt(r.market).catch(() => null))?.toISOString() ?? null) : null;
  const title = guidePageTitle(g, r, checked);
  // Another country's copy is the one search engines show (index.ts guideHome): this one points at it, and is never noindex as well.
  const home = guideHome(g);
  const meta = pageMeta({
    title,
    description: descriptionIn(g.description, r),
    path: `/${r.region}/guides/${g.slug}`,
    // hreflang lists only the regions the guide is offered in (the MSRP guide: the US alone).
    // Indexed in INDEXED_DETAIL_REGIONS only (2026-11-08): elsewhere noindex, its own canonical and no hreflang.
    // A guide's own indexRegions narrow that further (guideIndexed, 2026-12-04).
    alternates: home ? { canonical: `${SITE_URL}/${home}/guides/${g.slug}` } : guideIndexed(r.region, g) ? regionAlternates(r.region, `/guides/${g.slug}`, guideRegions(g).filter((x) => guideIndexed(x, g))) : undefined,
    // A ranked guide is each country's own list, so where it is held back for Google's sake the other engines may still have it
    // (lib/seo.ts pageMeta, 2026-12-22).
    noindex: !guideIndexed(r.region, g) && !home && (g.ranked ? "google" : true),
  });
  return {
    ...meta,
    title: guideMetaTitle(title),
    openGraph: { ...meta.openGraph, type: "article", publishedTime: g.published, modifiedTime: checked ? dayOf(checked) : g.updated, images: [photoOg(g.slug, g.title) ?? ogCardImage(g.thumb?.src ?? `/og/guides/${g.slug}`, g.thumb?.alt ?? g.title)] },
  };
}

export default async function GuidePage({ params }: { params: { region: string; slug: string } }) {
  const r = regionOrNotFound(params.region);
  const g = guideFor(params.slug, r.region);
  // A guide written for other regions only (an Australian store guide under /uk): this region's guides (2026-12-22, was a 404).
  if (!g && GUIDE_BY_SLUG.has(params.slug)) redirect(`/${r.region}/guides`);
  if (!g) notFound();
  const mod = GUIDE_MODULES[g.slug];
  // Boxes and cases W6: the guide's first set, its case then box on TCGplayer (lib/sealed-rank.ts); a failed read draws no box.
  const boxSet = g.topic.sets?.[0] ? SETS.find((s) => s.slug === g.topic.sets![0]) ?? null : null;
  const [data, setTiles] = await Promise.all([
    loadGuideData(g.slug, r),
    boxSet ? tcgplayerTiles({ setCode: boxSet.code, take: 40 }).catch((): TcgplayerTile[] => []) : Promise.resolve([] as TcgplayerTile[]),
  ]);
  const boxTiles = orderSealed(setTiles, (t) => ({ set: boxSet?.code ?? null, type: `${t.type ?? ""} ${t.name}`, pop: 0, live: true }), {
    limit: 2,
    tiers: [0, 1],
    boxAlso: ["elite trainer box", "etb"],
  });
  const boxLinkable = boxTiles.length ? await listedSlugs(r.market, boxTiles.map((t) => t.slug)).catch(() => new Set<string>()) : new Set<string>();
  const outline = mod.outline(r, data);
  const gallery = outline.gallery;
  const toc = outline.sections.map(({ id, title }) => ({ id, title }));
  const path = `/${r.region}/guides/${g.slug}`;
  // A ranked guide is redone at every read of the prices: its heading says the month of the last one and "Updated" its day, and its
  // first line is the answer, which already says when we checked (index.ts guidePageTitle, ranked.ts).
  const heading = g.ranked ? guidePageTitle(g, r, data.checked) : g.title;
  const updated = g.ranked && data.checked ? dayOf(data.checked) : g.updated;
  const answer = outline.answer ?? [];
  const related = [
    { href: `/${r.region}/deals`, label: "Today’s deals", sub: `Prices in ${r.inName} today`, icon: "tag" as const },
    { href: `/${r.region}/cheapest-packs`, label: "Cheapest per pack", sub: "Every set, by price per pack", icon: "check" as const },
    { href: `/${r.region}/releases`, label: "Release calendar", sub: "New and upcoming sets", icon: "calendar" as const },
    { href: `/${r.region}/stores`, label: "Where to buy", sub: `The stores we compare in ${r.inName}`, icon: "store" as const },
  ];

  return (
    <div className="page py-8">
      {/* The guide's own strip (after its first live block) is its one eBay unit: the layout's pre-footer strip stands down. */}
      <NoPreFooter />
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: `/${r.region}/guides`, label: "Guides" }, { label: g.title }]} />
      {/* The heading runs the width of the page, the guide's own products beside it (2026-12-25). */}
      <header className="page-fan-host guide-head">
        <PageFan srcs={guidePhotoUrls(g.slug)} />
        <div className="eyebrow">{g.kicker}</div>
        <ShareButton title={g.title} path={`/${r.region}/guides/${g.slug}`} kind="guide" deal={`/${r.region}/deals`} className="float-right ml-2" />
        <h1 className="mt-2 ph-h1">{heading}</h1>
        <TitleAds />
        {/* The answer comes before the byline and the contents: they were all an assistant's index kept of a guide (2026-12-26). */}
        {answer.length ? (
          <AnswerLine parts={answer} stores={storesInMarket(r.market).length} adjective={r.adjective} checked={data.checked ? new Date(data.checked) : null} />
        ) : (
          <div className="mt-4 sm:mt-5" data-answer="">
            {outline.intro}
          </div>
        )}
        <p className="ph-meta sm:mt-4">
          <span className="font-medium text-ink">
            By{" "}
            <Link href="/about" prefetch={false} className="hover:text-brand hover:underline">
              {guideAuthors(g).join(" and ")}
            </Link>
          </span>
          <span aria-hidden="true">·</span>
          <span>
            Updated <time dateTime={updated}>{formatRelease(updated)}</time>
          </span>
          {data.checked && !answer.length && (
            <>
              <span aria-hidden="true">·</span>
              <span>
                prices checked <Ago iso={data.checked} initial={timeAgo(data.checked)} />
              </span>
            </>
          )}
        </p>
      </header>
      {/* A guide about a coming set: one email when it is in stock (components/LaunchAlertRow.tsx, 2027-01-01). */}
      <LaunchAlertRow setCode={guideLaunchSet(g.slug)} r={r} place="guide" className="mb-8 mt-6 max-w-4xl" />
      {gallery && (
        <section id="gallery" aria-label={gallery.label} className="mb-12 mt-8">
          <GuideGallery cards={gallery.cards} colourLabel={gallery.colourLabel} swatches={gallery.swatches} altSuffix={gallery.altSuffix} givenLabel={gallery.givenLabel} kindLabel={gallery.kindLabel} />
          <p className="mt-4 text-sm text-muted">{gallery.note}</p>
        </section>
      )}
      <div className="lg:grid lg:grid-cols-[minmax(0,68ch)_14rem] lg:gap-x-12 xl:gap-x-20">
        <article className="min-w-0 max-w-[68ch]">
          <TocDisclosure sections={toc} />
          {boxSet ? <GuideSetBox region={r.region} setName={boxSet.name} tiles={boxTiles} linkable={boxLinkable} /> : null}
          <mod.Body r={r} data={data} />
        </article>
        <aside className="hidden lg:block">
          <div className="sticky top-[calc(var(--hdr)+2rem)] max-h-[calc(100vh-var(--hdr)-4rem)] overflow-y-auto pb-6 pt-1">
            <Toc sections={toc} />
          </div>
        </aside>
      </div>

      <section aria-labelledby="related" className="mt-16 border-t border-line pt-10 sm:mt-24 sm:pt-14">
        <h2 id="related" className="sec-h2">
          Related
        </h2>
        <ul role="list" className="mt-5 grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {related.map((l) => (
            <li key={l.href}>
              <Link href={l.href} prefetch={false} className="tile group flex h-full flex-col items-start gap-2 p-3.5 sm:flex-row sm:gap-3 sm:p-4">
                <span className="tile-icon">
                  <Icon name={l.icon} size={18} />
                </span>
                <span className="min-w-0">
                  <span className="block font-semibold group-hover:text-brand">{l.label}</span>
                  <span className="block text-sm text-muted">{l.sub}</span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
        {g.topic.types && g.topic.types.length > 0 && (
          <ul role="list" className="mt-4 flex flex-wrap gap-2">
            {g.topic.types.map((t) => (
              <li key={t}>
                <Link href={typeHref(r, t)} prefetch={false} className="chip min-h-10">
                  {TYPE_BY_KEY.get(t)!.plural} in {r.inName}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {(g.tools ?? []).length > 0 && (
          <ul role="list" aria-label="Tools" className="mt-4 flex flex-wrap gap-2">
            {(g.tools ?? [])
              .map((slug) => TOOL_BY_SLUG.get(slug))
              .filter((t): t is NonNullable<typeof t> => !!t)
              .map((t) => (
                <li key={t.slug}>
                  <Link href={toolHref(r.region, t.slug)} prefetch={false} className="chip min-h-10">
                    <Icon name="check" size={14} className="text-muted" /> {t.title}
                  </Link>
                </li>
              ))}
          </ul>
        )}
        {/* The weekly price-drops email on a page that brings in new visitors (retention, 2026-11-18; components/WeeklyDropsBox.tsx). */}
        {weeklyBoxLive() && <WeeklyDropsBox site={ALERT_SITE_KEY} region={r.market} siteName="DexCompare" placement="guide" className="mt-10 max-w-2xl" buttonClassName="btn-primary" />}
        <MoreGuides r={r} guide={g} />
      </section>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLd(articleJsonLd({ title: heading, description: g.description, path: `/${guideHome(g) ?? r.region}/guides/${g.slug}`, published: g.published, updated, image: photoOg(g.slug, g.title)?.url, authors: guideAuthors(g) })) }}
      />
      {outline.ranking && outline.ranking.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: jsonLd(itemListJsonLd({ name: heading, path, items: outline.ranking.map((p) => ({ path: `/${r.region}/p/${p.slug}`, name: p.name, image: p.imageUrl })) })) }}
        />
      )}
    </div>
  );
}
