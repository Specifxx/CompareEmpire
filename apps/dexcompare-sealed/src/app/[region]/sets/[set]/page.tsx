import { CaseShelf } from "@/components/CaseBuy";
import { caseBuysOf } from "@/lib/case-buy";
import { TitleAds } from "@/components/TitleAds";
import { PageFan } from "@/components/home/PageFan";
import { ReleaseWatch } from "@/components/premium/ReleaseWatch";
import { WeeklyDropsBox } from "@/components/WeeklyDropsBox";
import { weeklyBoxLive } from "@/lib/weekly-box";
import { ALERT_SITE_KEY } from "@/lib/alert-feed";
import { PriceAlertForm } from "@/components/PriceAlertForm";
import { setAlertLabel, setAlertPick } from "@/lib/set-alert";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { cache } from "react";
import type { Metadata } from "next";
import { AddToCalendar } from "@/components/AddToCalendar";
import { AnswerLine } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NoPreFooter, setSealedHighlight } from "@/components/Ebay";
import { EbayStrip } from "@/components/EbayStrip";
import { ChaseCards } from "@/components/ChaseCards";
import { BoxValueLink } from "@/components/box-worth/BoxValueLink";
import { boxValueHref, boxValueKinds } from "@/lib/box-ev/links";
import { cardListHref } from "@/lib/card-prices-data";
import { chaseFor } from "@/lib/chase-cards";
import { Icon } from "@/components/Icon";
import { OutboundLink } from "@/components/OutboundLink";
import { StockFilter } from "@/components/StockFilter";
import { ProductGrid } from "@/components/ProductGrid";
import { Empty, Section } from "@/components/Section";
import { AFFILIATE_NOTE_SHORT, REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerSearchUrl } from "@/lib/affiliate";
import { setAnswer } from "@/lib/answer-lines";
import { lastCheckedAt, productIdBySlug, productsBySet, setTcgplayerTiles, type ProductCardData } from "@/lib/data";
import { cardOpen } from "@/lib/compact";
import { gridPageHasRoomForFooter } from "@/lib/ebay-ads";
import { money } from "@/lib/format";
import { HubFaqSection, HubSummaryText } from "@/components/HubSummary";
import { Fold, Folds } from "@/components/Fold";
import { hubSummary } from "@/lib/hub-summary";
import { storesInMarket } from "@/lib/stores";
import { cheapestWayIn, prevNextSet, releaseChip, setDescription, setFacts, setH1, setIntro, pricedSetTitle, headlineProduct, shortDate, titleText } from "@/lib/hub-copy";
import { SetPremiumTip } from "@/components/premium/SetPremiumTip";
import { relatedSets, seriesHref, setFaq, setGuide } from "@/lib/set-guide";
import { thumb } from "@/lib/images";
import { setSpreadRows } from "@/lib/set-spread";
import { cheapestPerPackByType, type PerPackPick } from "@/lib/per-pack";
import { isPreorderSet } from "@/lib/release";
import { preorderPath } from "@/lib/preorder-guides";
import { regionOfMarket, regionOrNotFound, type Market, type RegionInfo } from "@/lib/regions";
import { RRP_NOTE } from "@/lib/rrp";
import { itemListJsonLd, jsonLd, pageMeta, regionAlternates, withPokemon } from "@/lib/seo";
import { ShareButton } from "@/components/ShareButton";
import { PRODUCT_TYPES } from "@/lib/sealed-title";
import { SET_BY_SLUG, type PokemonSet } from "@/lib/sets";
import { setCountsGrouped, setIndexedMarkets } from "@/lib/hub-data";
import { SITE_URL } from "@/lib/site";
import { guidesFor } from "@/content/guides";
import { toolHref } from "@/content/tools";
import { LaunchAlertRow } from "@/components/LaunchAlertRow";
import { RegionLine } from "@/components/RegionLine";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR: an ISR write
// costs about twenty renders, and the data only changes with a release, which empties the CDN anyway.
export const dynamic = "force-dynamic";

const getProducts = cache((market: Market, setCode: string) => productsBySet(market, setCode));

// The strip above the footer only where the page is long enough for its two strips to stay under a quarter of it on a desktop
// (the §C4 density ceiling): from three rows of products, with the hero, the per-pack row and the about block around them.
const FOOTER_STRIP_MIN = 12;

export async function generateMetadata({ params }: { params: { region: string; set: string } }): Promise<Metadata> {
  const r = regionOrNotFound(params.region);
  const s = SET_BY_SLUG.get(params.set);
  if (!s) return {};
  const products = await getProducts(r.market, s.code);
  // Nothing priced here: this region's list of sets (a 307, because a store may list the set again; it was a 404 until 2026-12-22, and
  // an empty 200 before that). Otherwise advertise only the regions that list the set (their copies are the indexable ones).
  if (!products.some((p) => p.lowestPriceCents != null)) redirect(`/${r.region}/sets`);
  // Indexed only where the set has MIN_HUB_PRODUCTS comparable products (index-tiers.ts setHubIndexed, 2026-12-03): a thinner copy is
  // noindex, its own canonical and no hreflang, and the indexed copies advertise only each other.
  const indexedMarkets = await setIndexedMarkets(s.code);
  const indexed = indexedMarkets.includes(r.market);
  const regions = indexed ? indexedMarkets.map(regionOfMarket).filter((x): x is RegionInfo => !!x) : [];
  // The title follows the release state (pre-order wording and the date until the set is out; never "booster box" for a set sold
  // without one), and the description is built from the products loaded above. No image: the site's share card (pageMeta's default).
  const title = pricedSetTitle(s, r, products);
  return {
    ...pageMeta({
      title: titleText(title),
      description: setDescription(s, r, products),
      path: `/${r.region}/sets/${s.slug}`,
      alternates: indexed ? regionAlternates(r.region, `/sets/${s.slug}`, regions) : undefined,
      noindex: !indexed,
    }),
    title,
  };
}

export default async function SetPage({ params }: { params: { region: string; set: string } }) {
  const r = regionOrNotFound(params.region);
  const s = SET_BY_SLUG.get(params.set);
  if (!s) notFound();
  const [products, checked, listedSets, tcgTiles] = await Promise.all([getProducts(r.market, s.code), lastCheckedAt(r.market), setCountsGrouped(r.market), setTcgplayerTiles(s.code).catch(() => [])]);
  // A set with nothing priced is not a page (Bill, 2026-11-30: no set page without prices).
  if (!products.some((p) => p.lowestPriceCents != null)) redirect(`/${r.region}/sets`);
  const pre = isPreorderSet(s.code);
  const launch = pre || Date.now() < Date.parse(s.releaseDate) + 7 * 86400000;
  const open = products.filter(cardOpen);
  // The set's own sealed cases first, with their buy buttons (owner, 2026-12-31; lib/case-link.ts pickCases).
  const caseShelf = await caseBuysOf(products, r.region, "set", 2);
  const perPack = cheapestPerPackByType(products);
  const spread = setSpreadRows(products);
  const way = cheapestWayIn(products);
  const headline = headlineProduct(products);
  // The set's price alert (lib/set-alert.ts): its booster box, else ETB, else bundle, by id for RiftCompare's alert service.
  const watch = setAlertPick(products);
  const watchId = watch ? await productIdBySlug(watch.slug).catch(() => null) : null;
  const name = withPokemon(s.name);
  const path = `/${r.region}/sets/${s.slug}`;
  const us = r.market === "US";
  const listedTypes = new Set(products.map((p) => p.productType));
  const facts = setFacts(s, listedTypes, r.market);
  const { prev, next } = prevNextSet(s.code, (c) => (listedSets.get(c)?.products ?? 0) > 0);
  // Where a reader goes next from a set: the other sets, the calendar, and the product types this set is listed in here.
  const explore = [
    { href: seriesHref(r.region, s.series), label: `All ${s.series} sets` },
    { href: `/${r.region}/sets`, label: "Every set in order" },
    { href: `/${r.region}/out-of-print`, label: "Older sets still in stock" },
    { href: `/${r.region}/releases`, label: `Release dates ${new Date().getUTCFullYear()}` },
    ...PRODUCT_TYPES.filter((t) => listedTypes.has(t.label))
      .slice(0, 4)
      .map((t) => ({ href: `/${r.region}/type/${t.slug}`, label: `${t.plural} in ${r.inName}` })),
    { href: `/${r.region}/stores`, label: `Stores in ${r.inName}` },
    // The guides about this set or its series (SEO release, 2026-10-21), then the tools that read a price or a trade.
    ...guidesFor(r.region)
      .filter((g) => g.topic.sets?.includes(s.slug))
      .map((g) => ({ href: `/${r.region}/guides/${g.slug}`, label: g.title })),
    { href: `/${r.region}/guides/booster-box-vs-etb-vs-booster-bundle`, label: "Booster box vs ETB vs bundle" },
    { href: toolHref(r.region, "value-checker"), label: "Value checker" },
    { href: toolHref(r.region, "trade-calculator"), label: "Trade calculator" },
  ];
  // This set's chase cards as an image strip of real listings (cascade: generic chase cards for a set with no feed of its own); with none
  // to list, the compact CTA row. It sits on a row of its own after the first products (ProductGrid `strip`), so the products come first.
  // Once a set is out, its strip's top line carries a highlighted eBay button (and it is the CTA's button): a search for the set's SEALED
  // product, what this page compares, beside its chase-card tiles. One of the owner's hot sets (lib/popular.ts) keeps its own "Shop <set>
  // on eBay" (hot-set); any other released set gets "Shop <set> sealed on eBay" (set-sealed); a pre-order set none (Ebay.tsx setSealedHighlight).
  const strip = (
    <EbayStrip
      region={r.region}
      context={`set:${s.slug}`}
      placement="listings-set"
      headings={{ set: `${s.name} chase cards on eBay`, chase: "Chase cards on eBay" }}
      search={{ kind: "card", query: `${s.name} special illustration rare`, label: `Search ${s.name} on eBay` }}
      highlight={setSealedHighlight(s)}
    />
  );
  // The server-rendered summary and FAQ (SEO-1, 2026-11-10): only today's numbers from the products this page loaded.
  const guide = setGuide(s, r, products);
  const faq = setFaq(s, r, products);
  // Three more sets of the same series the region lists, beside the previous and next set (internal linking, 2026-11-30).
  const related = relatedSets(s, (c) => (listedSets.get(c)?.products ?? 0) > 0, 3, [prev?.code ?? "", next?.code ?? ""]);
  const summary = hubSummary({ r, subject: `${name} sealed products`, products, complete: true, storeCount: storesInMarket(r.market).length, tcgplayer: us });
  const ld = itemListJsonLd({
    name: `${name} sealed products in ${r.inName}`,
    path,
    items: products.map((p) => ({ path: `/${r.region}/p/${p.slug}`, name: p.name })),
  });
  return (
    <div className="page py-8">
      {!(gridPageHasRoomForFooter(products.length) && products.length >= FOOTER_STRIP_MIN) && <NoPreFooter />}
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { href: `/${r.region}/sets`, label: "Sets" }, { label: s.name }]} />

      {/* The set's header, on the page's own ground (no box around it since 2026-11-13), then the products: the title, today's answer
          in one line (2026-12-22, lib/answer-lines.ts), the chips. The longer summary is a fold at the end of the page. */}
      <section aria-labelledby="set-title">
        <div className="page-fan-host">
          <PageFan srcs={products.filter((p) => p.lowestPriceCents != null).map((p) => p.imageUrl)} />
        {/* Phone: the picture beside the title, the chips under both. From sm: the picture spans the title and the chips. */}
        <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-4 gap-y-4 sm:gap-x-7 sm:gap-y-3">
          <div className="sm:row-span-3">
            <SetVisual s={s} products={products} />
          </div>
          <div className="min-w-0 sm:self-end">
            <div className="eyebrow">{s.series} series</div>
            {/* The row wraps: the share test's long "Share · get a deal" button drops under the title on a phone instead of squeezing it
                to one word a line, which pushed the first-screen ad strip below the fold (2026-12-10 review). The icon-only button fits beside it. */}
            <div className="mt-1 flex flex-wrap items-start justify-between gap-x-3 gap-y-2">
              <h1 id="set-title" className="min-w-0 flex-1 basis-40 break-words ph-h1">
                {setH1(s)}
              </h1>
              <ShareButton title={name} path={`/${r.region}/sets/${s.slug}`} kind="set" deal={`/${r.region}/deals`} />
            </div>
          </div>
          <AnswerLine
            parts={setAnswer(name, r, products, pre, checked)}
            stores={storesInMarket(r.market).length}
            adjective={r.adjective}
            checked={checked}
            className="col-span-2 max-w-3xl text-sm leading-6 text-muted sm:col-span-1 sm:col-start-2"
          />
          <ul className="col-span-2 flex flex-wrap gap-2 sm:col-span-1 sm:col-start-2 sm:self-start">
            <SetChips s={s} pre={pre} open={open.length} total={products.length} />
          </ul>
        </div>
        </div>
        <RegionLine />
        <TitleAds tiles={tcgTiles} about={s} />
        {headline && headline.lowestPriceCents != null && headline.slug !== way?.p.slug && (
          <Link prefetch={false} href={`/${r.region}/p/${headline.slug}`}
            className="mt-3 inline-flex min-h-11 flex-wrap items-center gap-x-2 rounded-lg text-sm font-semibold text-ink hover:underline">
            <span>{headline.name}</span>
            <span className="tabular text-open">{pre ? "Pre-order from" : "From"} {money(headline.lowestPriceCents, r.market)}</span>
            <span>Compare stores →</span>
          </Link>
        )}
        {(way || pre || us) && (
          // Two fixed columns from sm (the cheapest pack; then the calendar and the labelled TCGplayer link stacked), so no line
          // wraps differently when the web font arrives and nothing below moves.
          <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-center sm:gap-x-6">
            {way ? (
              <Link
                href={`/${r.region}/p/${way.p.slug}`}
                prefetch={false}
                className="tile group flex min-h-11 items-center gap-3 px-4 py-2.5 text-sm text-ink sm:justify-self-start"
              >
                <Icon name="tag" size={18} className="text-muted" />
                <span className="min-w-0">
                  <span className="text-muted">{pre ? "Cheapest pre-order per pack:" : "Cheapest way in:"}</span> <span className="font-semibold">{way.p.productType}</span> at{" "}
                  <span className="tabular font-bold text-open">{money(way.perPack, r.market)}</span> a pack
                </span>
                <Icon name="arrow-right" size={18} className="ml-auto text-muted transition-transform group-hover:translate-x-0.5" />
              </Link>
            ) : (
              <span className="hidden sm:block" />
            )}
            {(pre || us) && (
              <div className="flex flex-col gap-2 sm:items-end">
                {pre && <AddToCalendar code={s.code} name={s.name} date={s.releaseDate} slug={s.slug} url={`${SITE_URL}${path}`} when={shortDate(s.releaseDate)} />}
                {us && (
                  <>
                    <OutboundLink href={tcgplayerSearchUrl(s.name, r.region, "set-tcgplayer")} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement="set-tcgplayer" className="btn-buy min-h-11">
                      {pre ? `Search TCGplayer for ${s.name}` : `Shop ${s.name} on TCGplayer`} <span aria-hidden="true">↗</span>
                    </OutboundLink>
                    <span className="text-xs text-muted sm:text-right">{AFFILIATE_NOTE_SHORT}</span>
                  </>
                )}
                {/* No Amazon category search here (2026-11-02): Amazon's Operating Agreement wants every link to lead to a specific product. */}
              </div>
            )}
          </div>
        )}
        {watch && watchId && (
          // A button in the server HTML; the form opens in place on a tap, never by itself (as on the product page).
          <div className="mt-4 max-w-md">
            <PriceAlertForm
              site={ALERT_SITE_KEY}
              productId={watchId}
              region={r.market}
              priceCents={cardOpen(watch) ? watch.lowestPriceCents : null}
              buttonClassName="btn-ghost min-h-11"
              prominent
              summary={setAlertLabel(s.name, watch)}
            />
            <p className="mt-1.5 text-xs text-muted">
              For the {watch.name}
              {cardOpen(watch) && watch.lowestPriceCents != null ? `, ${money(watch.lowestPriceCents, r.market)} at the cheapest ${r.adjective} listing today` : ""}. Free, no account.
            </p>
          </div>
        )}
      </section>

      {pre && preorderPath(r.region, s.code) && (
        <Link
          href={preorderPath(r.region, s.code)!}
          prefetch={false}
          className="tile mt-4 flex flex-wrap items-center justify-between gap-3 px-5 py-4"
        >
          <span>
            <span className="font-semibold">{s.name} pre-orders, store by store</span>
            <span className="block text-sm text-muted">Every {r.adjective} store taking pre-orders, cheapest first, with what is in each box and the key dates.</span>
          </span>
          <span className="shrink-0 text-sm font-semibold text-brand">Compare pre-orders →</span>
        </Link>
      )}
      <section aria-labelledby="set-guide" className="note mt-8 p-5 sm:p-6">
        <h2 id="set-guide" className="sec-h2">
          Is {name} worth buying? What to know first
        </h2>
        <dl className="mt-3 divide-y divide-line text-sm">
          {guide.map((g) => (
            <div key={g.term} className="grid gap-1 py-2.5 sm:grid-cols-[11rem_minmax(0,1fr)] sm:gap-4">
              <dt className="font-semibold text-ink">{g.term}</dt>
              <dd className="text-muted">
                {g.detail}
                {g.link && (
                  <>
                    {" "}
                    <Link href={g.link.href} prefetch={false} className="font-semibold text-brand hover:underline">
                      {g.link.label} →
                    </Link>
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>
      </section>
      <ReleaseWatch key={path} item={{ path, name: s.name, date: s.releaseDate }}
        launch={launch}
        listings={products.map(p => [p.slug, p.name, cardOpen(p) ? p.lowestPriceCents : null])} />
      <LaunchAlertRow setCode={s.code} r={r} place="set" className="mt-4" />
      <Section id="products" title={`${s.name} sealed products`} kicker={products.length ? `${products.length} listed in ${r.inName}` : undefined} className="mt-10 sm:mt-12">
        <CaseShelf title={`Buy ${s.name} by the case`} cases={caseShelf} region={r.region} page="set" className="mb-6" />
        {products.length ? (
          // "In stock only", on by default (components/StockFilter): in stock first; the sold-out ones are in the HTML, hidden until
          // the filter is off. With nothing in stock, the whole list shows (there is nothing to filter to).
          open.length && open.length < products.length ? (
            <StockFilter soldCount={products.length - open.length} soldOut={<div className="mt-4"><ProductGrid products={products.filter((p) => !cardOpen(p))} region={r.region} /></div>}>
              <ProductGrid products={open} region={r.region} eager={4} tiles="set" strip={strip} />
            </StockFilter>
          ) : (
            <ProductGrid products={products} region={r.region} eager={4} tiles="set" strip={strip} />
          )
        ) : (
          <>
            <Empty
              actions={[
                { href: `/${r.region}/sets`, label: "Every set" },
                { href: `/${r.region}/releases`, label: "Release calendar" },
              ]}
            >
              No {r.adjective} store we track lists {s.name} sealed product right now.
            </Empty>
            <div className="mt-4 empty:hidden">{strip}</div>
          </>
        )}
      </Section>
      {/* Chase cards (lib/chase-cards.ts, 2026-11-30): below the sealed products, never above a price; no card pages of our own. */}
      <ChaseCards setName={s.name} region={r.region} cards={chaseFor(s.slug)} setHref={cardListHref(s.name)} />
      {boxValueKinds(s.code).length > 0 && <BoxValueLink href={boxValueHref(r.region, s.slug)} setName={s.name} kind={boxValueKinds(s.code)[0]} />}
      {perPack.length > 0 && (
        <Section id="per-pack" title={perPackHeading(perPack)} kicker={`Per booster pack, ${pre ? "cheapest pre-order" : "in stock now"}`}>
          <PerPackStrip r={r} items={perPack} />
          <p className="mt-3 text-xs text-muted">
            The lowest {pre ? "pre-order" : "in-stock"} price of each product type in {r.inName}, divided by the booster packs it holds. Extras (promos, sleeves, dice)
            aren&rsquo;t priced in.
          </p>
        </Section>
      )}

      {spread.length > 0 && (
        <Section id="spread" title={`How much ${r.adjective} stores differ on ${s.name}`} kicker="Cheapest listing vs the typical store">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-muted">
                  <th className="py-2 pr-3 font-semibold">Product</th>
                  <th className="px-3 py-2 text-right font-semibold">Cheapest</th>
                  <th className="px-3 py-2 text-right font-semibold">Typical store</th>
                  <th className="py-2 pl-3 text-right font-semibold">Difference</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {spread.map((x) => (
                  <tr key={x.p.slug}>
                    <td className="py-2.5 pr-3">
                      <Link href={`/${r.region}/p/${x.p.slug}`} prefetch={false} className="font-semibold text-ink hover:underline">{x.p.name}</Link>
                      <span className="block text-xs text-muted">{x.p.inStockStores} stores in stock</span>
                    </td>
                    <td className="tabular px-3 py-2.5 text-right font-bold text-open">{money(x.lowest, r.market)}</td>
                    <td className="tabular px-3 py-2.5 text-right">{money(x.median, r.market)}</td>
                    <td className="tabular py-2.5 pl-3 text-right">{money(x.saveCents, r.market)} ({x.savePct}%) less</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="mt-3 text-xs text-muted">The typical store is the median price of the {r.adjective} stores with the product in stock today. Postage not included.</p>
        </Section>
      )}

      {!launch && <SetPremiumTip setName={name} setSlug={s.slug} region={r.region} />}

      {/* The weekly price-drops email, one field (components/WeeklyDropsBox.tsx, 2026-11-12). */}
      {weeklyBoxLive() && <WeeklyDropsBox site={ALERT_SITE_KEY} region={r.market} siteName="DexCompare" placement="set" className="mt-10 max-w-2xl" buttonClassName="btn-primary" />}


      <section aria-labelledby="about-set" className="mt-16 grid gap-6 sm:mt-20 lg:grid-cols-[minmax(0,1fr)_22rem] lg:gap-10">
        <div>
          <h2 id="about-set" className="sec-h2">
            About {name}
          </h2>
          <div className="prose-dex mt-4">
            {/* The page's answer in a sentence (it was above the grid until 2026-11-13). */}
            <p>{setDescription(s, r, products)}</p>
            {setIntro(s, r, products).map((t) => (
              <p key={t}>{t}</p>
            ))}
          </div>
          <nav aria-label="Keep exploring" className="mt-6">
            <h3 className="eyebrow">Keep exploring</h3>
            <ul className="mt-3 flex flex-wrap gap-2">
              {explore.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} prefetch={false} className="chip min-h-10">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
        <div className="note self-start p-5">
          <h3 className="eyebrow">Set facts</h3>
          <dl className="mt-3 divide-y divide-line text-sm">
            {facts.map((f) => (
              <div key={f.term} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-muted">{f.term}</dt>
                <dd className="text-right font-semibold">
                  {f.detail}
                  {f.msrp && <span className="block text-xs font-normal text-muted">US MSRP {f.msrp}</span>}
                </dd>
              </div>
            ))}
          </dl>
          {facts.some((f) => f.msrp) && <p className="mt-2 text-xs text-muted">{RRP_NOTE}</p>}
        </div>
      </section>

      {(prev || next) && (
        <nav aria-label="Previous and next sets" className="mt-12 grid gap-3 sm:grid-cols-2">
          {prev ? <SetLink r={r} s={prev} dir="prev" /> : <span className="hidden sm:block" />}
          {next && <SetLink r={r} s={next} dir="next" />}
        </nav>
      )}
      {related.length > 0 && (
        <nav aria-label={`More ${s.series} sets`} className="mt-8">
          <h2 className="sub-h2">More {s.series} sets</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-3">
            {related.map((x) => (
              <li key={x.code}>
                <SetLink r={r} s={x} dir="related" />
              </li>
            ))}
          </ul>
        </nav>
      )}
      {summary.paragraphs.length > 0 && (
        <Folds label={`${name} prices today`}>
          <Fold id="today-h" title={`${name} prices in ${r.inName} today`}>
            <HubSummaryText title={`${name} prices in ${r.inName} today`} paragraphs={summary.paragraphs} />
          </Fold>
        </Folds>
      )}
      <HubFaqSection faq={faq} id="set-faq" title={`Questions about ${name}`} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
    </div>
  );
}

/** The release chip and the stock chip. */
function SetChips({ s, pre, open, total }: { s: PokemonSet; pre: boolean; open: number; total: number }) {
  return (
    <>
      <li>
        <span className="inline-flex min-h-8 items-center gap-1.5 rounded-full bg-raised px-3 text-xs font-semibold text-ink ring-1 ring-inset ring-line">
          <Icon name="calendar" size={14} className="text-muted" />
          <time dateTime={s.releaseDate}>{releaseChip(s)}</time>
        </span>
      </li>
      {total > 0 && (
        <li>
          <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full bg-raised px-3 text-xs font-semibold ring-1 ring-inset ring-line ${open ? "text-ink" : "text-muted"}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${open ? (pre ? "bg-pre" : "bg-open") : "bg-sold"}`} aria-hidden="true" />
            {open ? `${open} ${pre ? "open for pre-order" : "in stock"}` : "None in stock right now"}
          </span>
        </li>
      )}
    </>
  );
}

/**
 * The hero's picture: the set's logo; a set without one in sets.ts (the newest, until pokemontcg.io has them) shows its first
 * booster box or ETB on a white plate, then any product photo, then the set's name set in type. Sized before it loads.
 */
function SetVisual({ s, products }: { s: PokemonSet; products: ProductCardData[] }) {
  if (s.logo) {
    return (
      <img
        src={s.logo}
        alt={`${s.name} logo`}
        width={192}
        height={80}
        fetchPriority="high"
        decoding="async"
        className="h-14 w-28 object-contain sm:h-20 sm:w-48"
      />
    );
  }
  const pick =
    products.find((p) => p.productType === "Booster Box" && p.imageUrl) ??
    products.find((p) => p.productType === "Elite Trainer Box" && p.imageUrl) ??
    products.find((p) => p.imageUrl);
  const src = thumb(pick?.imageUrl, 240);
  return (
    <div className="plate flex h-20 w-20 shrink-0 items-center justify-center sm:h-28 sm:w-28">
      {src ? (
        <img src={src} alt={`${s.name} ${pick!.productType}`} width={112} height={112} fetchPriority="high" decoding="async" className="h-full w-full object-contain p-1.5" />
      ) : (
        <span className="px-2 text-center font-display text-sm font-bold leading-tight text-[#5c606c]">{s.name}</span>
      )}
    </div>
  );
}

const SHORT: Record<string, string> = {
  "Booster Box": "Booster box",
  "Elite Trainer Box": "ETB",
  "Pokémon Center Elite Trainer Box": "Pokémon Center ETB",
  "Booster Bundle": "bundle",
  Blister: "blister",
  "Sleeved Booster": "sleeved booster",
  "Booster Pack": "loose pack",
  "Build & Battle Box": "Build & Battle",
};

const HEADLINE = ["Booster Box", "Elite Trainer Box", "Booster Bundle"];

/**
 * "Booster box vs ETB vs bundle: cheapest per pack" (what people search: "<set> booster box vs etb"), from the types actually
 * compared: the headline three first, then the others, so a set sold without a box never names one.
 */
function perPackHeading(items: PerPackPick[]): string {
  const types = items.map((i) => i.p.productType);
  const ordered = [...HEADLINE.filter((t) => types.includes(t)), ...types.filter((t) => !HEADLINE.includes(t))];
  const names = ordered.slice(0, 3).map((t) => SHORT[t] ?? t);
  if (names.length < 2) return `${names[0] ?? "Packs"}: price per pack`;
  const text = names.join(" vs ");
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}: cheapest per pack`;
}

function PerPackStrip({ r, items }: { r: RegionInfo; items: PerPackPick[] }) {
  const floor = Math.min(...items.map((i) => i.perPack));
  return (
    <ol className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {items.map(({ p, perPack, packs }) => {
        const t = PRODUCT_TYPES.find((x) => x.label === p.productType);
        const cheapest = perPack === floor;
        return (
          <li key={p.slug}>
            <Link href={`/${r.region}/p/${p.slug}`} prefetch={false} className={`tile flex h-full flex-col gap-1 p-4`}>
              <span className="text-xs font-semibold uppercase tracking-wide text-muted">{t?.label ?? p.productType}</span>
              <span className="tabular font-display text-xl font-extrabold sm:text-2xl">
                {money(perPack, r.market)} <span className="whitespace-nowrap text-sm font-semibold text-muted">/ pack</span>
              </span>
              <span className="text-xs text-muted">
                {money(p.lowestPriceCents, r.market)} for {packs} {packs === 1 ? "pack" : "packs"}
              </span>
              {cheapest && <span className="mt-1 w-fit rounded-full border border-open/40 px-2 py-0.5 text-[11px] font-bold text-open">Cheapest per pack</span>}
            </Link>
          </li>
        );
      })}
    </ol>
  );
}

function SetLink({ r, s, dir }: { r: RegionInfo; s: PokemonSet; dir: "prev" | "next" | "related" }) {
  const pre = isPreorderSet(s.code);
  return (
    <Link
      href={`/${r.region}/sets/${s.slug}`}
      prefetch={false}
      className={`tile group flex min-h-16 items-center gap-3 p-4 ${dir === "next" ? "flex-row-reverse text-right" : ""}`}
    >
      <Icon name="arrow-right" size={20} className={`text-muted transition-transform group-hover:text-brand ${dir === "prev" ? "rotate-180 group-hover:-translate-x-0.5" : "group-hover:translate-x-0.5"}`} />
      <span className="min-w-0">
        <span className="block text-xs font-semibold uppercase tracking-wide text-muted">{dir === "prev" ? "Previous set" : dir === "next" ? "Next set" : s.series}</span>
        <span className="block truncate font-semibold group-hover:text-brand">{withPokemon(s.name)}</span>
        <span className="block text-xs text-muted">{pre ? `Out ${shortDate(s.releaseDate)}` : `Released ${shortDate(s.releaseDate)}`}</span>
      </span>
    </Link>
  );
}
