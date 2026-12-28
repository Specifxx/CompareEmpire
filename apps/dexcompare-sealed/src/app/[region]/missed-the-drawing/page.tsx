import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache } from "react";
import { Ago } from "@/components/Ago";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { OutboundLink } from "@/components/OutboundLink";
import { Empty, Section } from "@/components/Section";
import { StockPill } from "@/components/StockPill";
import { StockRow } from "@/components/StockRow";
import { XpSeen, XpShow } from "@/components/Xp";
import { lastCheckedAt, type ProductCardData } from "@/lib/data";
import { fitTitle } from "@/lib/deals";
import { drawingDay, drawingWindow, vsDrawing, type Drawing } from "@/lib/drawings";
import { drawingsData, DRAWING_PLACEMENT, type DrawingRow } from "@/lib/drawings-data";
import { money, timeAgo } from "@/lib/format";
import { thumb } from "@/lib/images";
import { regionOrNotFound, type RegionInfo } from "@/lib/regions";
import { itemListJsonLd, jsonLd, pageMeta } from "@/lib/seo";

// /us/missed-the-drawing (owner, 2026-12-14: untapped-demand research item 6; DECISIONS.md "Missed the drawing"): every product a
// recent Walmart or Target Pokémon drawing offered (lib/drawings.ts, each by its own catalogue slug), with the cheapest US store that
// has it in stock today and, where the source printed it, the drawing's own price beside it. US only: both chains' drawings are US
// sales, so every other region's URL goes to this one and the page has no regional alternates. Rendered per request and kept by Vercel's CDN
// (next.config.js CDN_PAGES), never ISR; reads no cookie. The test kit's w1 (lib/xp.ts) draws each row two ways.
export const dynamic = "force-dynamic";

const PATH = "/us/missed-the-drawing";
const TITLE = "Missed the Walmart or Target Pokémon drawing? Cheapest in stock now";
const getData = cache(() => drawingsData());

function usOnly(region: string): RegionInfo {
  const r = regionOrNotFound(region);
  if (r.region !== "us") redirect(PATH);
  return r;
}

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  usOnly(params.region);
  const { rows } = await getData();
  const open = rows.filter((x) => x.best).length;
  const description = open
    ? `Lost the Walmart or Target Pokémon drawing? ${open} of the ${rows.length} products the latest drawings offered are in stock at a US store today. The cheapest price for each, checked twice a day.`
    : "Lost the Walmart or Target Pokémon drawing? The products the latest drawings offered, and the cheapest US store with each in stock, checked twice a day.";
  return { ...pageMeta({ title: TITLE, description, path: PATH }), title: fitTitle(TITLE) };
}

export default async function MissedTheDrawingPage({ params }: { params: { region: string } }) {
  const r = usOnly(params.region);
  const [{ drawings, rows, next }, checked] = await Promise.all([getData(), lastCheckedAt(r.market)]);
  const open = rows.filter((x) => x.best);
  const below = open.filter((x) => x.drawingCents != null && x.best!.cents <= x.drawingCents);
  const latest = drawings[0] ?? null;
  const ld = rows.length ? itemListJsonLd({ name: "Pokémon drawing products in stock in the US", path: PATH, items: rows.map((x) => ({ path: `/us/p/${x.slug}`, name: x.name, image: x.imageUrl })) }) : null;

  return (
    <div className="page py-8">
      {rows.length > 0 && <XpSeen id="w1" />}
      <Breadcrumbs items={[{ href: "/us", label: r.name }, { label: "Missed the drawing" }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Walmart &amp; Target drawings · {r.name}</div>
        <h1 className="mt-2 ph-h1">Missed the Walmart or Target Pokémon drawing? Here&rsquo;s the cheapest in stock now</h1>
        <p className="ph-lede">
          Walmart and Target now sell their hardest-to-find Pokémon product by drawing, and most people who enter don&rsquo;t win. Every product the latest drawings offered is
          below, with the cheapest US store that has it in stock today. Prices checked {checked ? <Ago iso={checked.toISOString()} initial={timeAgo(checked)} /> : "twice a day"}.
        </p>
      </header>

      {rows.length > 0 && (
        <div className="card mt-6 max-w-3xl p-4 sm:p-5">
          <p className="text-base font-semibold">
            {open.length} of the {rows.length} products are in stock at a US store right now.
          </p>
          <p className="mt-1 text-sm text-muted">
            {below.length > 0
              ? `${below.map((x) => x.name).join(", ")} ${below.length === 1 ? "costs" : "cost"} no more today than ${below.length === 1 ? "its" : "their"} drawing price. `
              : ""}
            {latest ? `Latest drawing: ${latest.retailer}, ${drawingDay(latest.day)}.` : ""} Stock moves fast: the store&rsquo;s own page is final.
          </p>
        </div>
      )}

      <Section id="products" title="From the latest drawings" kicker="In stock first">
        {rows.length ? (
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
            {rows.map((row, i) => (
              <li key={row.slug}>
                <XpShow id="w1" arm="compare">
                  <StockRow p={asCard(row)} r={r} buy extra={<DrawingNote row={row} r={r} />} />
                </XpShow>
                <XpShow id="w1" arm="direct">
                  <DirectRow row={row} r={r} position={i + 1} />
                </XpShow>
              </li>
            ))}
          </ol>
        ) : (
          <Empty actions={[{ href: "/us/back-in-stock", label: "Back in stock" }, { href: "/us/ultra-premium-collections", label: "Ultra-Premium Collections" }]}>
            No drawing products to show right now.
          </Empty>
        )}
        <p className="mt-3 max-w-3xl text-xs text-muted">
          Drawing prices are the retailer&rsquo;s own, as reported by the source named under each drawing below. Store prices are before tax and delivery. TCGplayer is a
          marketplace, shown where it is the cheapest.
        </p>
      </Section>

      <Section id="drawings" title="The drawings on this page" kicker="Newest first">
        <ul className="grid max-w-3xl gap-2 text-sm">
          {drawings.map((d) => (
            <DrawingLine key={d.id} d={d} />
          ))}
        </ul>
      </Section>

      <Section id="how" title="How the drawings work">
        <div className="prose-site max-w-3xl text-sm leading-relaxed">
          <h3 className="font-semibold">Walmart</h3>
          <p>
            Walmart runs its Pokémon drawings on walmart.com, usually as a one-hour window on a weekday afternoon (Pacific time). You enter once per account, choosing the
            quantity, address and card first; after the window closes Walmart picks winners at random and charges only them. Walmart hasn&rsquo;t published a schedule, and
            each drawing&rsquo;s product page has the rules.
          </p>
          <h3 className="mt-4 font-semibold">Target</h3>
          <p>
            Target&rsquo;s drawings are entered from the product page with a Target account: one free entry, and entering early doesn&rsquo;t help. Selected guests are emailed
            and have about 24 hours to check out, and drawing orders ship (no pickup). Target hasn&rsquo;t published a schedule either.
          </p>
          <h3 className="mt-4 font-semibold">Is it worth paying more than the drawing price?</h3>
          <p>
            The drawing price is what a winner pays; everyone else pays what stores charge. Where we know the drawing price, the list shows how far today&rsquo;s cheapest US
            store is above or below it. Some drawing products are back near their drawing price within days, so if the gap is wide, set a price alert on the product&rsquo;s
            page and let the price come to you.
          </p>
        </div>
      </Section>

      <Section id="next" title="When is the next drawing?">
        {next?.drawing.window && (
          <div className="mb-4 max-w-3xl text-sm">
            <p>
              <strong>
                {next.drawing.retailer}: {drawingWindow(next.drawing.window)}.
              </strong>{" "}
              Lineup and prices as reported by{" "}
              <a href={next.drawing.source.url} rel="nofollow noopener" target="_blank" className="underline underline-offset-2 hover:text-brand">
                {next.drawing.source.name}
              </a>
              ; {next.drawing.retailer}&rsquo;s own drawing page is final. What each costs without winning, at the cheapest US store today:
            </p>
            <ul className="card mt-3 divide-y divide-line">
              {next.rows.map((x) => (
                <li key={x.slug} className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-2.5">
                  <Link href={`/us/p/${x.slug}`} prefetch={false} className="font-semibold hover:text-brand">
                    {x.name}
                  </Link>
                  <span className="tabular text-muted">
                    {x.drawingCents != null && <>drawing {money(x.drawingCents, r.market)} · </>}
                    {x.best ? <>in stock from {money(x.best.cents, r.market)}</> : "sold out everywhere we check"}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <p className="max-w-3xl text-sm text-muted">
          Neither retailer announces drawings far ahead. This page lists each new drawing&rsquo;s products as soon as they are known. Until then, these show what is moving:
        </p>
        <ul className="mt-4 flex flex-wrap gap-2">
          <li>
            <Link href="/us/back-in-stock" prefetch={false} className="chip min-h-10">
              Back in stock this week
            </Link>
          </li>
          <li>
            <Link href="/us/ultra-premium-collections" prefetch={false} className="chip min-h-10">
              Ultra-Premium Collections
            </Link>
          </li>
          <li>
            <Link href="/us/sets/30th-celebration" prefetch={false} className="chip min-h-10">
              30th Celebration prices
            </Link>
          </li>
          <li>
            <Link href="/us/sealed?stock=in" prefetch={false} className="chip min-h-10">
              Everything in stock
            </Link>
          </li>
        </ul>
      </Section>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
    </div>
  );
}

function asCard(row: DrawingRow): ProductCardData {
  return {
    slug: row.slug,
    name: row.name,
    productType: row.productType,
    setCode: row.setCode,
    imageUrl: row.imageUrl,
    lowestPriceCents: row.best?.cents ?? null,
    inStockStores: row.openStores,
    listedStores: row.listedStores,
    marketplaceOpen: !!row.best?.marketplace,
    medianOpenCents: null,
    releaseDate: null,
  };
}

function retailerLabel(row: DrawingRow): string {
  return `${row.retailers.join(" & ")} drawing`;
}

/** "Walmart drawing · Wed, Dec 9 · drawing price $35.00, today 14% below it": the row's own facts, in both arms. */
function DrawingNote({ row, r }: { row: DrawingRow; r: RegionInfo }) {
  const gap = row.best && row.drawingCents != null ? vsDrawing(row.best.cents, row.drawingCents) : null;
  return (
    <span className="text-[11px] text-muted">
      {retailerLabel(row)} · {drawingDay(row.drawing.day)}
      {row.drawingCents != null && (
        <>
          {" "}
          · drawing price {money(row.drawingCents, r.market)}
          {gap != null && <span className={gap <= 0 ? "font-semibold text-ink" : undefined}>{gap === 0 ? ", the same today" : gap < 0 ? `, today ${-gap}% below it` : `, today ${gap}% above it`}</span>}
        </>
      )}
    </span>
  );
}

/** w1's "direct" arm: the same facts, and a large button straight to today's cheapest in-stock offer. */
function DirectRow({ row, r, position }: { row: DrawingRow; r: RegionInfo; position: number }) {
  const img = thumb(row.imageUrl, 200);
  const href = `/us/p/${row.slug}`;
  return (
    <div className="tile flex flex-col gap-3 p-2.5 pr-3">
      <div className="flex items-center gap-3">
        <Link href={href} prefetch={false} className="plate flex h-16 w-16 shrink-0 items-center justify-center">
          {img ? <img src={img} alt={row.name} width={64} height={64} loading="lazy" decoding="async" className="h-full w-full object-contain p-1 mix-blend-multiply" /> : <span className="text-[10px] font-semibold text-faint">{row.productType}</span>}
        </Link>
        <span className="min-w-0 flex-1">
          <Link href={href} prefetch={false} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand">
            {row.name}
          </Link>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <StockPill state={row.best ? "open" : "soldout"} preorder={row.preorder} size="sm">
              {row.best ? (row.openStores > 0 ? `In stock at ${row.openStores} ${row.openStores === 1 ? "store" : "stores"}` : "In stock on TCGplayer") : "Sold out everywhere we check"}
            </StockPill>
            <DrawingNote row={row} r={r} />
          </span>
        </span>
      </div>
      {row.best ? (
        <div className="flex items-center gap-3">
          <OutboundLink
            href={row.best.href}
            rel={row.best.rel}
            retailer={row.best.retailer}
            placement={DRAWING_PLACEMENT}
            go={{ region: r.region, store: row.best.storeKey }}
            item={{ product: row.slug, store: row.best.storeKey, priceCents: row.best.cents, position }}
            className="btn-primary flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 px-3 text-sm"
            aria-label={`Buy ${row.name} at ${row.best.storeName} for ${money(row.best.cents, r.market)}`}
          >
            <span className="min-w-0 truncate">Buy at {row.best.storeName}</span>
            <span className="tabular shrink-0">· {money(row.best.cents, r.market)}</span>
          </OutboundLink>
          <Link href={href} prefetch={false} className="shrink-0 text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink">
            Compare {row.listedStores > 1 ? `${row.listedStores} stores` : "prices"}
          </Link>
        </div>
      ) : (
        <Link href={href} prefetch={false} className="btn min-h-11 text-center text-sm">
          Get a back-in-stock alert
        </Link>
      )}
    </div>
  );
}

function DrawingLine({ d }: { d: Drawing }) {
  return (
    <li className="card flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1 px-4 py-3">
      <span>
        <strong>{d.retailer}</strong> · {drawingDay(d.day)} · {d.items.length} {d.items.length === 1 ? "product" : "products"} we track
      </span>
      <a href={d.source.url} rel="nofollow noopener" target="_blank" className="text-xs text-muted underline underline-offset-2 hover:text-ink">
        Source: {d.source.name}
      </a>
    </li>
  );
}
