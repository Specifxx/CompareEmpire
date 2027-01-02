import { TitleAds } from "@/components/TitleAds";
import { WeeklyDropsBox } from "@/components/WeeklyDropsBox";
import { weeklyBoxLive } from "@/lib/weekly-box";
import { ALERT_SITE_KEY } from "@/lib/alert-feed";
import Link from "next/link";
import type { Metadata } from "next";
import { regionOrNotFound, type RegionInfo } from "@/lib/regions";
import { AddToCalendar } from "@/components/AddToCalendar";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NoPreFooter } from "@/components/Ebay";
import { EbayStrip } from "@/components/EbayStrip";
import { Icon } from "@/components/Icon";
import { Empty } from "@/components/Section";
import { FamilyCluster } from "@/components/FamilyCluster";
import { nextSetAnswer } from "@/lib/answer-lines";
import { calendarProducts, CALENDAR_TYPES, cardsBySlug, lastCheckedAt, type ProductCardData } from "@/lib/data";
import { cardOpen } from "@/lib/compact";
import { money, plural, relativeDay } from "@/lib/format";
import { isoDay, nextSet, releaseYears, releasesTitle, setsOfYear, shortDate, titleText } from "@/lib/hub-copy";
import { setCountsGrouped, setPhotos, type SetCount } from "@/lib/hub-data";
import { thumb } from "@/lib/images";
import { daysUntil, timelineItems, timelineMonths, type TimelineMonth } from "@/lib/release-timeline";
import { formatRelease, isPreorderSet } from "@/lib/release";
import { productCalendar, type ProductRelease } from "@/lib/product-releases";
import { jsonLd, pageMeta, regionAlternates, withPokemon } from "@/lib/seo";
import { COUNTRY_GUIDE } from "@/content/guides/country-prices";
import { preorderPath } from "@/lib/preorder-guides";
import { SETS, type PokemonSet } from "@/lib/sets";
import { SITE_URL } from "@/lib/site";
import { RegionLine } from "@/components/RegionLine";

// Rendered per request and kept by Vercel's CDN for a day (next.config.js, CDN_PAGES), never ISR: an ISR write
// costs about twenty renders, and the data only changes with a release, which empties the CDN anyway.
export const dynamic = "force-dynamic";

// How far back the calendar's rich rows look: a set is "new" for four months, long enough
// for the second wave and the pre-orders to settle into stock. The year tables below list the rest.
const RECENT_DAYS = 120;

export function generateMetadata({ params }: { params: { region: string } }): Metadata {
  const r = regionOrNotFound(params.region);
  // The year is the render's: the page re-renders at least daily (its CDN copy lasts a day), so it rolls over on its own on 1 January.
  const now = new Date();
  const year = now.getUTCFullYear();
  const next = nextSet(now);
  const years = releaseYears(year, next);
  const intro = `Pokémon TCG release dates ${years} in ${r.inName}.`;
  const summary = `${intro} ${next ? `${withPokemon(next.name)} is next on ${shortDate(next.releaseDate)}. ` : ""}Compare local prices, stock and pre-orders.`;
  const title = releasesTitle(r, year, next);
  return {
    ...pageMeta({
      title: titleText(title),
      description: summary.length <= 160 ? summary : `${intro} Compare local prices, stock and pre-orders.`,
      path: `/${r.region}/releases`,
      alternates: regionAlternates(r.region, "/releases"),
    }),
    title,
  };
}

/** Sets released in the last RECENT_DAYS days or still to come, newest first (SETS is already newest first). */
function calendarSets(today: string, sets: PokemonSet[] = SETS): PokemonSet[] {
  const since = new Date(Date.parse(`${today}T00:00:00Z`) - RECENT_DAYS * 86400_000).toISOString().slice(0, 10);
  return sets.filter((s) => s.releaseDate >= since);
}

export default async function ReleasesPage({ params }: { params: { region: string } }) {
  const r = regionOrNotFound(params.region);
  const now = new Date();
  const today = isoDay(now);
  const year = now.getUTCFullYear();
  const sets = calendarSets(today);
  const products = productCalendar(today);
  const [counts, cheapest, checked, cards] = await Promise.all([setCountsGrouped(r.market), calendarProducts(r.market, sets.map((s) => s.code)), lastCheckedAt(r.market), cardsBySlug(r.market, [...products.upcoming, ...products.recent].flatMap((p) => p.slugs))]);
  // The same rule as every other page (release.ts): a set is upcoming until its release day.
  const upcoming = sets.filter((s) => isPreorderSet(s.code, now));
  const recent = sets.filter((s) => !isPreorderSet(s.code, now));
  const photos = setPhotos(r.market);
  // One timeline (owner, 2027-01-02): sets and products with a day of their own, month by month, soonest first; then what is just out.
  const ahead = timelineMonths(timelineItems(upcoming, products.upcoming));
  const out = timelineItems(recent, products.recent, true);
  const next = nextSet(now);
  const nextCount = next ? counts.get(next.code) : undefined;
  // The next set, its day and its cheapest pre-orders: what the page is asked, in its first line.
  const line = nextSetAnswer(r, next, (next && cheapest.get(next.code)) || [], checked);
  const thisYear = setsOfYear(year);
  const lastYear = setsOfYear(year - 1);

  const listed = SETS.filter((s) => sets.includes(s) || thisYear.includes(s));
  const ld = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: `Pokémon TCG release dates ${releaseYears(year, next)} (${r.name})`,
    itemListElement: listed.map((s, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name: s.name,
      url: `${SITE_URL}/${r.region}/sets/${s.slug}`,
    })),
  };

  const Row = ({ s, future }: { s: PokemonSet; future: boolean }) => {
    const c = counts.get(s.code);
    const picks = cheapest.get(s.code) ?? [];
    const available = !!c?.inStock;
    return (
      <Entry date={s.releaseDate} today={today} kind={`Set · ${s.series}`} alt={`Pokémon ${s.name} sealed product`} image={photos.get(s.code)}>
          <h3 className="font-display text-xl font-bold leading-tight sm:text-2xl">
            {available ? <Link href={`/${r.region}/sets/${s.slug}`} prefetch={false} className="inline-flex min-h-11 items-center hover:text-brand">
              {s.name}
            </Link> : s.name}
          </h3>
          <p className="mt-1 text-sm text-muted">
            {c ? (
              <>
                {plural(c.products, "product")} listed in {r.inName} ·{" "}
                <span className={c.inStock ? "font-semibold text-ink" : ""}>
                  {c.inStock} {future ? "open for pre-order" : "in stock"}
                </span>
              </>
            ) : (
              `No ${r.adjective} store we track lists it yet.`
            )}
          </p>
          {future && preorderPath(r.region, s.code) && (
            <Link href={preorderPath(r.region, s.code)!} prefetch={false} className="mt-2 inline-block text-sm font-semibold text-brand hover:underline">
              Compare {s.name} pre-orders store by store →
            </Link>
          )}
          {picks.length > 0 && (
            <ul className="mt-3 flex flex-wrap gap-2">
              {CALENDAR_TYPES.map((t) => picks.find((p) => p.productType === t)).map(
                (p) =>
                  p && (
                    <li key={p.slug}>
                      <Link href={`/${r.region}/p/${p.slug}`} prefetch={false} className="chip min-h-10 py-2">
                        <span className="text-muted">{p.productType}</span>
                        <span className="tabular font-semibold">{money(p.lowestPriceCents, r.market)}</span>
                        <span className="text-xs text-muted">{p.inStockStores ? plural(p.inStockStores, "store") : "TCGplayer"}</span>
                      </Link>
                    </li>
                  ),
              )}
            </ul>
          )}
          {(future || (available && now.getTime() < Date.parse(s.releaseDate) + 7 * 86400000)) && (
            <div className="mt-3 flex flex-wrap items-center gap-3">
              {available && <Link href={`/${r.region}/sets/${s.slug}#release-watch`} prefetch={false} className="chip min-h-11">Watch this set · Premium</Link>}
              {future && <AddToCalendar code={s.code} name={s.name} date={s.releaseDate} slug={s.slug} url={available ? `${SITE_URL}/${r.region}/sets/${s.slug}` : `${SITE_URL}/${r.region}/releases`} when={shortDate(s.releaseDate)} />}
            </div>
          )}
      </Entry>
    );
  };

  const Timeline = ({ items, future }: { items: TimelineMonth["items"]; future: boolean }) => (
    <ol className="tl">
      {items.map((x) => (x.kind === "set" ? <Row key={x.set.code} s={x.set} future={future} /> : <ProductEntry key={x.product.key} x={x.product} r={r} cards={cards} today={today} />))}
    </ol>
  );

  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: `/${r.region}`, label: r.name }, { label: "Releases" }]} />
      <h1 className="ph-h1">Pokémon TCG release dates {releaseYears(year, next)}</h1>
      <p className="ph-lede" data-answer="">
        <AnswerLead parts={line} />
        {`Below: every set still to come or out in the last ${RECENT_DAYS} days, with what ${r.adjective} stores have today, then all of ${year} and ${year - 1}. These are the English release dates; stores may ship pre-orders a few days either side.`}
      </p>
      <RegionLine />
      <TitleAds />

      <NextSetBox r={r} next={next} c={nextCount} today={today} />

      {/* Plain links with their counts: a jump, not a filter, so every date stays on the page. */}
      <nav aria-label="Jump to a month" className="scroller mt-8 flex gap-2 overflow-x-auto pb-1 text-sm">
        {ahead.map((m) => (
          <a key={m.id} href={`#${m.id}`} className="chip min-h-11 shrink-0">
            {m.label} <span className="tabular text-muted">{m.items.length}</span>
          </a>
        ))}
        {out.length > 0 && (
          <a href="#recent" className="chip min-h-11 shrink-0">
            Just released <span className="tabular text-muted">{out.length}</span>
          </a>
        )}
        <Link href="/events" prefetch={false} className="chip min-h-11 shrink-0">
          Events near you
        </Link>
      </nav>

      <section className="mt-10 sm:mt-12" aria-labelledby="upcoming">
        <h2 id="upcoming" className="sec-h2">
          Upcoming
        </h2>
        {ahead.length ? (
          ahead.map((m) => (
            <div key={m.id} id={m.id} className="mt-6">
              <h3 className="mb-3 font-display text-lg font-bold text-ink">{m.label}</h3>
              <Timeline items={m.items} future />
            </div>
          ))
        ) : (
          <Empty>No announced set is left to release. New ones appear here as soon as they are added.</Empty>
        )}
      </section>

      <section className="mt-12" aria-labelledby="recent">
        <h2 id="recent" className="mb-4 sec-h2">
          Just released
        </h2>
        {out.length ? <Timeline items={out} future={false} /> : <Empty>Nothing released in the last {RECENT_DAYS} days.</Empty>}
      </section>

      <YearTable id={`sets-${year}`} title={`All ${year} sets`} r={r} sets={thisYear} counts={counts} now={now} empty={`No ${year} set is announced yet.`} />
      <YearTable id={`sets-${year - 1}`} title={`${year - 1} sets`} r={r} sets={lastYear} counts={counts} now={now} empty={`No ${year - 1} set is on the list.`} />

      <p className="mt-8 text-sm text-muted">
        Every set back to {SETS[SETS.length - 1].releaseDate.slice(0, 4)}, in order, is on the{" "}
        <Link href={`/${r.region}/sets`} prefetch={false} className="font-semibold text-brand-strong hover:underline">
          sets page
        </Link>
        .
      </p>
      <ul role="list" className="mt-4 flex flex-wrap gap-2 text-sm">
        <li>
          <Link href={`/${r.region}/guides/pokemon-build-and-battle-box`} prefetch={false} className="chip min-h-10">
            Prerelease kits: the Build &amp; Battle Box
          </Link>
        </li>
        <li>
          <Link href={COUNTRY_GUIDE.path} prefetch={false} className="chip min-h-10">
            Booster box prices by country
          </Link>
        </li>
        <li>
          <Link href={`/${r.region}/guides/how-to-preorder-pokemon-tcg`} prefetch={false} className="chip min-h-10">
            How to pre-order
          </Link>
        </li>
      </ul>
      {/* The weekly price-drops email on a page that brings in new visitors (retention, 2026-11-18; components/WeeklyDropsBox.tsx). */}
      {weeklyBoxLive() && <WeeklyDropsBox site={ALERT_SITE_KEY} region={r.market} siteName="DexCompare" placement="releases" className="mt-12 max-w-2xl" buttonClassName="btn-primary" />}
      {/* The page's closing strip stands in for the pre-footer one, so two never sit back to back. */}
      <FamilyCluster kind="preorder" region={r.region} />

      <NoPreFooter />
      <EbayStrip region={r.region} context="chase" placement="listings-releases" className="mt-10" search={{ kind: "card", query: "" }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />
    </div>
  );
}

/** One stop on the timeline: its day, its photo (the shops' own product photo) and what it is. The line and the dot are .tl (globals.css). */
function Entry({ date, today, kind, image, alt, children }: { date: string; alt: string; today: string; kind: string; image?: string | null; children: React.ReactNode }) {
  const img = thumb(image, 200);
  return (
    <li className="note flex gap-4 p-4 sm:gap-6 sm:p-5">
      <span className="plate flex h-20 w-20 shrink-0 items-center justify-center sm:h-32 sm:w-32">
        {img ? <img src={img} alt={alt} width={128} height={128} loading="lazy" decoding="async" className="h-full w-full object-contain p-1.5 mix-blend-multiply" /> : <Icon name="calendar" size={28} className="text-faint" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-ink">
          <time dateTime={date}>{formatRelease(date)}</time> <span className="font-normal text-muted">· {relativeDay(date, today)}</span>
        </p>
        <p className="text-xs text-muted">{kind}</p>
        {children}
      </div>
    </li>
  );
}

/**
 * A product with a release day of its own (lib/product-releases.ts): the day, what is in the box, this region's cheapest open price,
 * and in the US the list price beside it, so a pre-order asking twice the list price shows as one. Each date names its source.
 */
function ProductEntry({ x, r, cards, today }: { x: ProductRelease; r: RegionInfo; cards: Map<string, ProductCardData>; today: string }) {
  const p = x.slugs.map((s) => cards.get(s)).find(Boolean);
  const open = p && cardOpen(p) && p.lowestPriceCents != null ? p : null;
  const future = x.releaseDate > today;
  return (
    <Entry date={x.releaseDate} today={today} kind="Box, tin or collection" alt={x.name} image={p?.imageUrl}>
      <h3 className="font-display text-lg font-bold leading-tight sm:text-xl">
        {p ? (
          <Link href={`/${r.region}/p/${p.slug}`} prefetch={false} className="inline-flex min-h-11 items-center hover:text-brand">
            {x.name}
          </Link>
        ) : (
          x.name
        )}
      </h3>
      {x.contents && <p className="mt-1 text-sm text-muted">{x.contents}.</p>}
      <p className="mt-2 text-sm">
        {open ? (
          <>
            From <span className="tabular font-semibold">{money(open.lowestPriceCents, r.market)}</span> {future ? "to pre-order" : "in stock"} ·{" "}
            {open.inStockStores ? plural(open.inStockStores, "store") : "TCGplayer"}
          </>
        ) : p ? (
          `Listed in ${r.inName}, not open ${future ? "for pre-order" : "to buy"} right now`
        ) : (
          `No ${r.adjective} store we track lists it yet`
        )}
        {r.market === "US" && x.msrpCents != null && <span className="text-muted"> · US list price {money(x.msrpCents, r.market)}</span>}
      </p>
      <a href={x.source.url} rel="nofollow noopener" target="_blank" className="mt-1 inline-block py-1 text-xs text-muted underline">
        Source: {x.source.label}
      </a>
    </Entry>
  );
}

/** The answer to "when is the next Pokémon set": its name, English date and how far off it is, with a calendar file. */
function NextSetBox({ r, next, c, today }: { r: RegionInfo; next: PokemonSet | null; c: SetCount | undefined; today: string }) {
  if (!next) return null;
  const available = !!c?.inStock;
  const days = daysUntil(next.releaseDate, today);
  const path = available ? `/${r.region}/sets/${next.slug}` : `/${r.region}/releases`;
  return (
    <section aria-labelledby="next-set" className="note mt-8 flex flex-col-reverse gap-5 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-8 sm:p-7">
      <div className="min-w-0">
      <div className="eyebrow">Next set</div>
      <p id="next-set" className="mt-1 font-display text-2xl font-bold leading-tight text-ink sm:text-3xl">
        {available ? <Link href={path} prefetch={false} className="hover:underline">
          {withPokemon(next.name)}
        </Link> : withPokemon(next.name)}
        : <time dateTime={next.releaseDate}>{formatRelease(next.releaseDate)}</time> <span className="text-muted">({relativeDay(next.releaseDate, today)})</span>
      </p>
      <p className="mt-2 text-sm text-muted">
        {next.series} series ·{" "}
        {c ? (
          <>
            {c.inStock} of {plural(c.products, "product")} open for pre-order in {r.inName} today
          </>
        ) : (
          <>no {r.adjective} store we track lists it yet</>
        )}
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <AddToCalendar code={next.code} name={next.name} date={next.releaseDate} slug={next.slug} url={`${SITE_URL}${path}`} when={shortDate(next.releaseDate)} />
        {available && <Link href={path} prefetch={false} className="btn-primary min-h-11">
          Compare {next.name} prices <Icon name="arrow-right" size={18} />
        </Link>}
      </div>
      </div>
      {/* The countdown: the page's copy is redrawn with each day's prices, so the number is the day's. */}
      <p className="shrink-0 text-left sm:text-center">
        <span className="tabular block font-display text-5xl font-bold leading-none text-ink sm:text-7xl">{days}</span>
        <span className="mt-1 block text-sm text-muted">{days === 1 ? "day to go" : "days to go"}</span>
      </p>
    </section>
  );
}

/** A year's sets in a compact table: name (linked where a store lists it), series, English release date, and this region's counts. */
function YearTable({ id, title, r, sets, counts, now, empty }: { id: string; title: string; r: RegionInfo; sets: PokemonSet[]; counts: Map<string, SetCount>; now: Date; empty: string }) {
  return (
    <section className="mt-12" aria-labelledby={id}>
      <h2 id={id} className="mb-4 sec-h2">
        {title}
      </h2>
      {sets.length ? (
        <div className="tbl-wrap">
          <table className="w-full text-sm">
            <thead className="border-b border-line text-left text-[11px] font-semibold uppercase tracking-wide text-faint">
              <tr>
                <th scope="col" className="px-3 py-2.5 sm:px-5">
                  Set
                </th>
                <th scope="col" className="hidden px-3 py-2.5 sm:table-cell">
                  Series
                </th>
                <th scope="col" className="px-3 py-2.5">
                  English release
                </th>
                <th scope="col" className="px-3 py-2.5 text-right sm:px-5">
                  In {r.inName}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {sets.map((s) => {
                const c = counts.get(s.code);
                const pre = isPreorderSet(s.code, now);
                return (
                  <tr key={s.code} className="transition-colors hover:bg-raised">
                    <th scope="row" className="px-3 py-3 text-left font-semibold sm:px-5">
                      {c ? (
                        <Link href={`/${r.region}/sets/${s.slug}`} prefetch={false} className="inline-flex min-h-10 items-center hover:text-brand">
                          {s.name}
                        </Link>
                      ) : (
                        s.name
                      )}
                      <span className="block text-xs font-normal text-muted sm:hidden">{s.series}</span>
                    </th>
                    <td className="hidden px-3 py-3 text-muted sm:table-cell">{s.series}</td>
                    <td className="px-3 py-3">
                      <time dateTime={s.releaseDate} className="whitespace-nowrap">
                        {shortDate(s.releaseDate)}
                      </time>
                      {pre && <span className="tag mt-0.5 flex w-fit sm:ml-1.5 sm:mt-0 sm:inline-flex">Pre-order</span>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-3 text-right sm:px-5">
                      {c ? (
                        <>
                          <span className={`font-semibold ${c.inStock ? "text-ink" : "text-muted"}`}>
                            {c.inStock} {pre ? "on pre-order" : "in stock"}
                          </span>
                          <span className="block text-xs text-muted">of {plural(c.products, "product")}</span>
                        </>
                      ) : (
                        <span className="text-muted">Not listed</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>{empty}</Empty>
      )}
    </section>
  );
}
