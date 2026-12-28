import { MoreRow } from "@/components/MoreRow";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { cache, Fragment } from "react";
import { Ago } from "@/components/Ago";
import { AnswerLead } from "@/components/AnswerLine";
import { Breadcrumbs } from "@/components/Breadcrumbs";
import { NearRetailAlert } from "@/components/NearRetailAlert";
import { WebPushButton } from "@/components/WebPushButton";
import { OutboundLink } from "@/components/OutboundLink";
import { Empty, Section } from "@/components/Section";
import { StockPill } from "@/components/StockPill";
import { ALERT_SITE_KEY } from "@/lib/alert-feed";
import { msrpAnswer } from "@/lib/answer-lines";
import { lastCheckedAt } from "@/lib/data";
import { fitTitle } from "@/lib/deals";
import { money, timeAgo } from "@/lib/format";
import { rankCards } from "@/lib/home-demand";
import { thumb } from "@/lib/images";
import { msrpGapText, NEAR_RETAIL_PATH, NEAR_RETAIL_PCT, NEAR_RETAIL_PLACEMENT } from "@/lib/near-retail";
import { nearRetailData, type NearRetailRow, type WatchRow } from "@/lib/near-retail-data";
import { msrpPicks } from "@/lib/og/msrp-card";
import { regionOrNotFound, type RegionInfo } from "@/lib/regions";
import { RRP_NOTE } from "@/lib/rrp";
import { SET_BY_CODE } from "@/lib/sets";
import { itemListJsonLd, jsonLd, pageMeta } from "@/lib/seo";

// /us/in-stock-at-msrp (owner, 2026-12-19: growth ventures pick "Pokémon push"; DECISIONS.md "In stock at MSRP"): every US Pokémon
// sealed product a shopper can order today at no more than 10% over TPCi's MSRP (lib/near-retail.ts), each with a button straight to
// the cheapest store that has it (placement near-retail), and the popular boxes and ETBs that are not there yet, each with a one-field
// email alert at the near-retail price. US only: MSRP is TPCi's US list price (lib/rrp.ts), so every other region's URL goes to this one and the page
// has no regional alternates. Rendered per request, kept by Vercel's CDN and purged by every import (next.config.js CDN_PAGES), never
// ISR; reads no cookie.
export const dynamic = "force-dynamic";

const TITLE = "Pokémon cards in stock at MSRP today: where to buy at retail";
const getData = cache(() => nearRetailData());

function usOnly(region: string): RegionInfo {
  const r = regionOrNotFound(region);
  if (r.region !== "us") redirect(NEAR_RETAIL_PATH);
  return r;
}

export async function generateMetadata({ params }: { params: { region: string } }): Promise<Metadata> {
  const r = usOnly(params.region);
  const [{ groups, total }, checked] = await Promise.all([getData(), lastCheckedAt(r.market)]);
  const description = total
    ? `${total} Pokémon booster boxes, ETBs, bundles and packs are in stock at a US store today at MSRP or no more than ${NEAR_RETAIL_PCT}% over it. The cheapest store for each, checked twice a day, and an email when the rest are back near retail.`
    : `Which Pokémon booster boxes, ETBs and bundles are in stock at a US store at or near MSRP today, checked twice a day, and an email when one is.`;
  // The link's picture: four of today's rows with their photos and prices (app/og/msrp). The day keeps an old copy off a new post.
  const image = msrpPicks(groups.flatMap((g) => g.rows)).length ? `/og/msrp${checked ? `?d=${checked.toISOString().slice(0, 10)}` : ""}` : null;
  return { ...pageMeta({ title: TITLE, description, path: NEAR_RETAIL_PATH, image }), title: fitTitle(TITLE) };
}

export default async function InStockAtMsrpPage({ params }: { params: { region: string } }) {
  const r = usOnly(params.region);
  const [{ groups, total, watch }, checked] = await Promise.all([getData(), lastCheckedAt(r.market)]);
  const all = groups.flatMap((g) => g.rows);
  const under = all.filter((x) => x.card.lowestPriceCents! <= x.msrpCents).length;
  const ld = all.length ? itemListJsonLd({ name: "Pokémon sealed in stock at or near MSRP in the US", path: NEAR_RETAIL_PATH, items: all.map((x) => ({ path: `/us/p/${x.card.slug}`, name: x.card.name, image: x.card.imageUrl })) }) : null;
  // The heading's own question, answered in the first line: the most wanted box and ETB in stock at MSRP or less, and where.
  const bestOf = new Map(all.map((x) => [x.card.slug, x]));
  const line = msrpAnswer(
    r,
    rankCards(all.filter((x) => x.best && !x.preorder).map((x) => x.card)).map((card) => {
      const { best, msrpCents } = bestOf.get(card.slug)!;
      return { productType: card.productType, name: card.name, cents: best!.cents, msrp: msrpCents, store: best!.marketplace ? null : best!.storeName };
    }),
    checked,
  );
  const shown = groups.filter((g) => g.rows.length);
  const push = (
    <div className="mt-6 max-w-3xl">
      <WebPushButton topic="msrp" />
    </div>
  );
  let position = 0;

  return (
    <div className="page py-8">
      <Breadcrumbs items={[{ href: "/us", label: r.name }, { label: "In stock at MSRP" }]} />
      <header className="max-w-3xl">
        <div className="eyebrow">Buy at retail · {r.name}</div>
        <h1 className="mt-2 ph-h1">Pokémon in stock at MSRP today</h1>
        <p className="ph-lede" data-answer="">
          <AnswerLead parts={line} />
          Prices checked {checked ? <Ago iso={checked.toISOString()} initial={timeAgo(checked)} /> : "twice a day"}, before shipping.
        </p>
        <p className="mt-3 text-sm text-muted">
          {total ? (
            <>
              <strong className="font-semibold text-ink">
                {total} {total === 1 ? "product" : "products"}
              </strong>{" "}
              in stock for no more than {NEAR_RETAIL_PCT}% over MSRP{under ? `, ${under} of them at MSRP or under it` : ""}.
            </>
          ) : (
            "Nothing is in stock at or near MSRP at a US store right now."
          )}
        </p>
      </header>

      {/* The groups below, one row that scrolls sideways on a phone: a link post leads here, and the first product belongs on its first screen. */}
      <MoreRow>
        <ul className="scroller mt-4 gap-2 text-sm sm:flex-wrap sm:[mask-image:none]">
          {shown.map(({ group, rows }) => (
            <li key={group.id}>
              <a href={`#${group.id}`} className="chip min-h-10">
                {group.title} <span className="tabular text-muted">{rows.length}</span>
              </a>
            </li>
          ))}
          {watch.length > 0 && (
            <li>
              <a href="#alerts" className="chip min-h-10">
                Not near retail yet: get an email
              </a>
            </li>
          )}
        </ul>
      </MoreRow>

      {shown.map(({ group, rows }, i) => (
        <Fragment key={group.id}>
          <Section id={group.id} title={group.title} kicker="Cheapest against MSRP first" className={i ? "mt-12 sm:mt-16" : "mt-8 sm:mt-10"}>
            <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
              {rows.map((row) => (
                <li key={row.card.slug}>
                  <NearRow row={row} r={r} position={++position} />
                </li>
              ))}
            </ol>
          </Section>
          {/* After the first group, not above it: it draws itself once the page has loaded, and would push the prices down under a reader's thumb. */}
          {i === 0 && push}
        </Fragment>
      ))}
      {!total && push}
      {!total && (
        <Section id="none" title="In stock at or near MSRP">
          <Empty actions={[{ href: "/us/deals", label: "Today's deals" }, { href: "/us/back-in-stock", label: "Back in stock" }]}>
            No product is in stock at a US store for {NEAR_RETAIL_PCT}% over MSRP or less right now. Set an alert below and we&rsquo;ll email you when one is.
          </Empty>
        </Section>
      )}

      {watch.length > 0 && (
        <Section id="alerts" title="Not near retail yet? Get an email when it is" kicker="Sold out or marked up today">
          <p className="-mt-2 mb-4 max-w-3xl text-sm text-muted">
            The boxes and ETBs people look at most that no US store has at or near MSRP today. One email when a store has it for the price shown or less, or when it is back in
            stock.
          </p>
          <ol className="grid grid-cols-[minmax(0,1fr)] gap-3 md:grid-cols-[repeat(2,minmax(0,1fr))]">
            {watch.map((w) => (
              <li key={w.card.slug}>
                <WatchCard w={w} r={r} />
              </li>
            ))}
          </ol>
        </Section>
      )}

      <Section id="how" title="Is it worth paying more than MSRP?">
        <div className="prose-site max-w-3xl text-sm leading-relaxed">
          <p className="mb-3">
            Near retail means no more than {NEAR_RETAIL_PCT}% over MSRP (a $49.99 Elite Trainer Box at $54.98 or less). Stock moves fast: the store&rsquo;s own page is final.
          </p>
          <p>
            MSRP is The Pokémon Company&rsquo;s US list price: $4.49 a booster pack, $26.94 a booster bundle, $49.99 an Elite Trainer Box, $59.99 a Pokémon Center Elite Trainer
            Box and $161.64 a 36-pack booster box for Scarlet &amp; Violet and Mega Evolution sets. Big-box stores sell at MSRP but rarely have the popular sets for long, so most
            buyers pay a hobby shop or TCGplayer seller more.
          </p>
          <p className="mt-3">
            A few percent over MSRP from a store that has it today is usually the real retail price. Well over it, the product is being resold: if you can wait, set an alert and
            let the price come to you. Older sets are no longer printed, so their prices rarely come back to MSRP; this page lists them only when a store still has one near it.
          </p>
          <p className="mt-3 text-xs text-muted">
            {RRP_NOTE} Store prices are before tax and delivery. TCGplayer is a marketplace, shown where it is the cheapest. Pre-orders are marked.
          </p>
        </div>
        <ul className="mt-4 flex flex-wrap gap-2">
          <li>
            <Link href="/us/missed-the-drawing" prefetch={false} className="chip min-h-10">
              Missed the Walmart or Target drawing?
            </Link>
          </li>
          <li>
            <Link href="/us/back-in-stock" prefetch={false} className="chip min-h-10">
              Back in stock this week
            </Link>
          </li>
          <li>
            <Link href="/us/deals" prefetch={false} className="chip min-h-10">
              Today&rsquo;s deals
            </Link>
          </li>
          <li>
            <Link href="/us/releases" prefetch={false} className="chip min-h-10">
              Release dates and pre-orders
            </Link>
          </li>
        </ul>
      </Section>
      {ld && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(ld) }} />}
    </div>
  );
}

function Thumb({ href, name, imageUrl, type }: { href: string; name: string; imageUrl: string | null; type: string }) {
  const img = thumb(imageUrl, 200);
  return (
    <Link href={href} prefetch={false} className="plate flex h-16 w-16 shrink-0 items-center justify-center">
      {img ? <img src={img} alt={name} width={64} height={64} loading="lazy" decoding="async" className="h-full w-full object-contain p-1 mix-blend-multiply" /> : <span className="text-[10px] font-semibold text-faint">{type}</span>}
    </Link>
  );
}

/** One near-retail product: today's price against MSRP, and a button straight to the cheapest store (placement near-retail). */
function NearRow({ row, r, position }: { row: NearRetailRow; r: RegionInfo; position: number }) {
  const { card, best } = row;
  const href = `/us/p/${card.slug}`;
  const set = card.setCode ? SET_BY_CODE.get(card.setCode) : null;
  const cents = best?.cents ?? card.lowestPriceCents!;
  return (
    <div className="tile flex h-full flex-col gap-3 p-2.5 pr-3">
      <div className="flex items-center gap-3">
        <Thumb href={href} name={card.name} imageUrl={card.imageUrl} type={card.productType} />
        <span className="min-w-0 flex-1">
          <Link href={href} prefetch={false} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand">
            {card.name}
          </Link>
          <span className="block truncate text-xs text-faint">
            {card.productType}
            {set ? ` · ${set.name}` : ""}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <StockPill state="open" preorder={row.preorder} size="sm">
              {row.preorder ? "Pre-order" : card.inStockStores > 0 ? `In stock at ${card.inStockStores} ${card.inStockStores === 1 ? "store" : "stores"}` : "In stock on TCGplayer"}
            </StockPill>
            <span className="text-[11px] text-muted">
              MSRP {money(row.msrpCents, r.market)} · <span className={cents <= row.msrpCents ? "font-semibold text-ink" : undefined}>{msrpGapText(cents, row.msrpCents)}</span>
            </span>
          </span>
        </span>
      </div>
      {best ? (
        <div className="mt-auto flex items-center gap-3">
          <OutboundLink
            href={best.href}
            rel={best.rel}
            retailer={best.retailer}
            placement={NEAR_RETAIL_PLACEMENT}
            go={{ region: r.region, store: best.storeKey }}
            item={{ product: card.slug, store: best.storeKey, priceCents: best.cents, position }}
            className="btn-primary flex min-h-11 min-w-0 flex-1 items-center justify-center gap-1.5 px-3 text-sm"
            aria-label={`Buy ${card.name} at ${best.storeName} for ${money(best.cents, r.market)}`}
          >
            <span className="min-w-0 truncate">Buy at {best.storeName}</span>
            <span className="tabular shrink-0">· {money(best.cents, r.market)}</span>
          </OutboundLink>
          <Link href={href} prefetch={false} className="shrink-0 text-xs font-semibold text-muted underline underline-offset-2 hover:text-ink">
            Compare<span className="max-sm:sr-only"> {card.listedStores > 1 ? `${card.listedStores} stores` : "prices"}</span>
          </Link>
        </div>
      ) : (
        <Link href={href} prefetch={false} className="btn mt-auto min-h-11 text-center text-sm">
          From {money(cents, r.market)}: compare stores
        </Link>
      )}
    </div>
  );
}

/** One product that is not near retail today: why (sold out, or the cheapest price), and the alert at the near-retail price. */
function WatchCard({ w, r }: { w: WatchRow; r: RegionInfo }) {
  const { card } = w;
  const href = `/us/p/${card.slug}`;
  const open = card.inStockStores > 0 || card.marketplaceOpen;
  const ceiling = money(w.ceilingCents, r.market);
  return (
    <div className="tile flex h-full flex-col gap-3 p-2.5 pr-3">
      <div className="flex items-center gap-3">
        <Thumb href={href} name={card.name} imageUrl={card.imageUrl} type={card.productType} />
        <span className="min-w-0 flex-1">
          <Link href={href} prefetch={false} className="line-clamp-2 text-sm font-semibold leading-snug hover:text-brand">
            {card.name}
          </Link>
          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1">
            <StockPill state={open ? "open" : "soldout"} size="sm">
              {open && card.lowestPriceCents != null ? `Cheapest ${money(card.lowestPriceCents, r.market)}` : "Sold out everywhere we check"}
            </StockPill>
            <span className="text-[11px] text-muted">
              MSRP {money(w.msrpCents, r.market)}
              {open && card.lowestPriceCents != null ? ` · ${msrpGapText(card.lowestPriceCents, w.msrpCents)}` : ""}
            </span>
          </span>
        </span>
      </div>
      <div className="mt-auto">
        <NearRetailAlert site={ALERT_SITE_KEY} productId={card.id} slug={card.slug} ceilingCents={w.ceilingCents} ceilingText={ceiling} />
      </div>
    </div>
  );
}
