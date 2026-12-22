import Link from "next/link";
import type { ReactNode } from "react";
import type { OfferView } from "@/lib/data";
import { offerLink, offerRetailer, REL_SPONSORED, TCGPLAYER_KEY, TCGPLAYER_RETAILER, tcgplayerSearchUrl, type Placement } from "@/lib/affiliate";
import { ebayRowNote, FULL_ROWS, moreClosedLabel, moreOpenLabel, splitRows, tableFooter, type PriceFloor } from "@/lib/ebay-offer-row";
import { money, timeAgo } from "@/lib/format";
import { amazonFor, amazonHref, AMAZON_REL } from "@/lib/amazon";
import { AMAZON_CLOCK, type AmazonLive } from "@/lib/amazon-live";
import { AMAZON_PRICE_DISCLAIMER } from "./AmazonPrice";
import { DUTIES_NOTE, REGIONS, type Region } from "@/lib/regions";
import { addressCount, shippingCell } from "@/lib/shipping";
import { SHIP_UNKNOWN } from "@/lib/shipping-quote";
import { offerIsStale, offerStock } from "@/lib/sealed-offers";
import { OfferRowsWithEbay } from "./EbayStrip";
import type { CaseLineData } from "@/lib/case-line";
import { cheapestDelivered, rankRows } from "@/lib/shipping-rank";
import { pctOf } from "@/lib/format";
import { usd, type TcgplayerMatch } from "./Marketplaces";
import { Chevron, ShippingToggle, StoreRows, type StoreRowData } from "./OfferRows";

// The region's offers, ranked (in the US that includes TCGplayer's, badged as a marketplace), and, with `ebay`, ONE eBay row among
// them: the product's lowest-priced own eBay listing, ranked by its price among the stores you can buy from now, tinted, labelled "Ad",
// with eBay's blue button (EbayStrip.tsx OfferRowsWithEbay, lib/ebay-offer-row.ts). The owner's call: DexCompare compares websites, and
// eBay is one. When the eBay listing is cheaper than every store you can buy from it is the best price ("Best price" on it, "Best store
// price" on the cheapest store, and the product page's best-price card shows it: BestPriceCard.tsx); nothing counts it (the title's store
// count, the median).
// The store rows are decided here, on the server (StoreRowData); the browser's list renders them and places the eBay row among them.
//
// The growth release: the first eight rows of the ranked list show (lib/ebay-offer-row.ts VISIBLE_ROWS), the rest sit in two server-rendered
// <details> (more open rows; then the sold-out and not-checked ones), so every link stays in the HTML. One red button only, on the cheapest
// open row; the other open rows get the quieter .btn-soft, sold-out rows .btn-ghost. On a phone a row is three short lines (88 px): the
// store and its stock pill, the price, the host and when it was read, the button beside the last two. The long explanations sit in one
// "How these prices work" <details> under the table; the labels that belong next to a link ("affiliate link", "Ad") stay beside it.

/** The store's country on an EU row (one region, many countries: delivery depends on where the store is); null elsewhere. */
function storeFrom(o: OfferView, region: Region): { code: string; name: string } | null {
  const c = o.storeCountry?.toUpperCase();
  if (region !== "eu" || !c || c === "EU" || o.marketplace) return null;
  let name = c;
  try {
    name = new Intl.DisplayNames(["en"], { type: "region" }).of(c) ?? c;
  } catch {
    /* an unknown code keeps its letters */
  }
  return { code: c, name };
}

export function OfferTable({
  offers,
  region,
  preorder,
  packs = null,
  ebay = null,
  notes = [],
  placement = "product-table",
  top = null,
  numbered = false,
  bestLabel,
  ranked,
  product,
  pinned = null,
  medianCents = null,
  medianStores = 0,
  caseLine = null,
}: {
  offers: OfferView[];
  region: Region;
  preorder: boolean;
  /** Booster packs per unit (src/lib/packs.ts), for a per-pack price under each row's price. Null = not shown. */
  packs?: number | null;
  /** The product's eBay row: its slug (its own listings), the eBay search used when it has none, the store-price floor and the pack count
   *  listings are checked against (lib/ebay-offer-row.ts rowPacks). Null = no eBay row. */
  ebay?: { slug: string; query: string; floor: PriceFloor | null; packs: number | null } | null;
  /** The page's own explanations (shipping, TCGplayer, per pack, MSRP), first in "How these prices work". */
  notes?: string[];
  /** cm1 (lib/case-line.ts): this box's case at TCGplayer, drawn under the paid rows for the test's "line" arm. */
  caseLine?: CaseLineData | null;
  /** Whose buttons these are, for the affiliate sub-id and buy_click: the product page's table unless a page says otherwise (the pre-order page: "preorders"). */
  placement?: Placement;
  /** Rows pinned at the top of the card, above the ranked rows (the pre-order page's marketplace rows and its "Stores" label). */
  top?: ReactNode;
  /** Number the open rows 1, 2, 3… in price order (the pre-order page). The product page's table is not numbered. */
  numbered?: boolean;
  /** The cheapest open row's badge, when "Best price" would say more than the table knows (the pre-order page: "Cheapest" on a phone,
   *  "Cheapest store" from sm, so a long store name keeps its room). */
  bestLabel?: { short: string; full: string };
  /** The footer's ranking sentence, when the page ranks differently from "In stock first, then cheapest." */
  ranked?: string;
  /** The product's slug: the rows' buttons go through /go and their click events name it (lib/click-events.ts). */
  product?: string;
  /**
   * The product page (with `ebay`): the stores first, cheapest first, then eBay, TCGplayer and Amazon in a labelled
   * "Marketplaces" block below them (mobile test report, 2026-12-02, BUG-02: the marketplaces sat above the cheapest store,
   * so the list opened with ads and the cheapest store was fourth, below the fold; the block sat above the stores since
   * 2026-11-26). TCGplayer's row is its offer among `offers` in the US; elsewhere `tcgplayer`, the US$ offer
   * (usMarketplace), shown in US$ and never the best price; with neither, a TCGplayer search. Null: TCGplayer, if among
   * `offers`, ranks with the stores.
   */
  pinned?: { productName: string; tcgplayer: TcgplayerMatch | null; amazon?: AmazonLive | null; /** A type Amazon does not carry (lib/amazon.ts amazonCarries): no Amazon row. */ noAmazon?: boolean } | null;
  /** The median of the in-stock stores' prices (ProductStat), for the "% below market" badge: null = no badge. */
  medianCents?: number | null;
  /** Stores in stock behind that median: the badge needs at least 3 (format.ts medianSaving's bar). */
  medianStores?: number;
}) {
  const r = REGIONS[region];
  const { rows, tcg, amazon, storeOffers } = offerRowsData({ offers, region, packs, placement, numbered, bestLabel, product, pinned: ebay ? pinned : null, medianCents, medianStores });
  const footer = tableFooter(!!ebay);
  // The cheapest delivered total (price + cheapest measured shipping): the headline above the table, only when it is not the
  // price-cheapest row (then the "Best price" badge already says it) and only where shipping was actually measured.
  const delivered = cheapestDelivered(rows);
  const priceCheapest = rows.find((row) => row.open);
  const deliveredHeadline = delivered && priceCheapest && delivered.row !== priceCheapest ? delivered : null;
  return (
    <>
      {/* The tax line and the ranking switch: server-rendered at "Price"; the switch re-ranks the rows in the browser (OfferRows.tsx). */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        {/* Phones skip the tax line here (design pass 2026-12-16): it is repeated in "How prices work" under the table. */}
        <p className="hidden text-xs text-muted sm:block">{r.taxNote}</p>
        <ShippingToggle />
      </div>
      {deliveredHeadline && (
        <p className="mb-2 text-sm text-muted" data-delivered-headline="">
          Cheapest delivered: <b className="tabular font-semibold text-ink">{money(deliveredHeadline.total, r.market)}</b> total at {deliveredHeadline.row.name} (
          {deliveredHeadline.row.price} + {deliveredHeadline.row.ship ? money(deliveredHeadline.row.ship.min, r.market) : ""} shipping, cheapest measured)
        </p>
      )}
      <div className="card overflow-hidden">
        {top}
        {ebay ? (
          <OfferRowsWithEbay rows={rows} tcg={tcg} amazon={amazon} region={region} slug={ebay.slug} query={ebay.query} floor={ebay.floor} packs={ebay.packs} allowBest={!preorder} preorder={preorder} caseLine={caseLine} />
        ) : (
          <StoreRows rows={rows} preorder={preorder} />
        )}
        <p className="border-t border-line px-4 py-2.5 text-xs text-muted sm:px-5">
          {ranked ?? footer.ranked}{" "}
          <Link href="/about" prefetch={false} className="underline underline-offset-2 hover:text-ink">
            {footer.noPay}
          </Link>
          {footer.ad && ` ${footer.ad}`}
        </p>
      </div>
      <HowPricesWork>
        {notes.length > 0 && <p>{notes.join(" ")}</p>}
        <p>
          Shipping beside a price is what that store&rsquo;s own checkout quoted, measured weekly, for one item around that price to{" "}
          {addressCount(r.market)} {addressCount(r.market) === 1 ? "address" : "addresses"} in {r.inName}; a range means it depends on where you
          are (or the order value). &ldquo;{SHIP_UNKNOWN}&rdquo; means we have no measurement for that store. &ldquo;Price + shipping&rdquo; ranks
          by the price plus the cheapest measured shipping, stores without a measurement after the rest. The store&rsquo;s checkout is final.{" "}
          {r.taxNote} {DUTIES_NOTE}
        </p>
        <p>
          Prices are each store&rsquo;s own, in {r.currency}, read from their public product listings about twice a day; each row says when.
          &ldquo;Not checked recently&rdquo; means we couldn&rsquo;t read that store for over three days, so its stock is unknown. No store pays
          to be listed or to rank higher: <Link href="/about" prefetch={false} className="underline underline-offset-2 hover:text-ink">how DexCompare works</Link>.
          {tcg && " TCGplayer is a US marketplace of many sellers, pinned at the top of the table, under eBay; its link is an affiliate link, and outside the US its price is in US$ and never compared with the stores'."}
          {amazon && !amazon.live && ` ${amazon.name} is pinned at the top of the table: with no price from Amazon it is a search, never ranked or the best price, and its link is an affiliate link. As an Amazon Associate I earn from qualifying purchases.`}
          {amazon?.live && ` ${amazon.name} is pinned at the top of the table with Amazon's own price for this listing, shown with its time and never ranked or the best price; its link is an affiliate link. As an Amazon Associate I earn from qualifying purchases. * ${AMAZON_PRICE_DISCLAIMER}`}
          {storeOffers.some((o) => o.marketplace) && " TCGplayer is a marketplace of many sellers; it ranks by price and stock like any store, and its link is an affiliate link."}
        </p>
        {ebay && <p>{ebayRowNote(region).trim()}</p>}
        <p data-seller-note="">
          {SELLER_NOTE}{" "}
          <Link href="/how-we-pick-stores" prefetch={false} className="underline underline-offset-2 hover:text-ink">
            How we pick stores
          </Link>
          .
        </p>
      </HowPricesWork>
    </>
  );
}

/**
 * The table's rows as data, decided on the server (StoreRowData): the stores, and with `pinned` the TCGplayer and Amazon rows. Shared by
 * OfferTable and the tile quick view (/api/quick/<region>/<slug>, components/QuickView.tsx), so both draw the same rows in the same order.
 */
export function offerRowsData({
  offers,
  region,
  packs = null,
  placement = "product-table",
  numbered = false,
  bestLabel,
  product,
  pinned = null,
  medianCents = null,
  medianStores = 0,
}: {
  offers: OfferView[];
  region: Region;
  packs?: number | null;
  placement?: Placement;
  numbered?: boolean;
  bestLabel?: { short: string; full: string };
  product?: string;
  /** OfferTable passes it only with an eBay row (the product page). */
  pinned?: { productName: string; tcgplayer: TcgplayerMatch | null; amazon?: AmazonLive | null; /** A type Amazon does not carry (lib/amazon.ts amazonCarries): no Amazon row. */ noAmazon?: boolean } | null;
  medianCents?: number | null;
  medianStores?: number;
}) {
  const r = REGIONS[region];
  const now = Date.now();
  const pin = pinned;
  const tcgOffer = pin ? offers.find((o) => o.marketplace) ?? null : null;
  const storeOffers = tcgOffer ? offers.filter((o) => o !== tcgOffer) : offers;
  const cheapestOpen = storeOffers.find((o) => offerStock(o, now) === "open");
  // Each row as data (prices formatted, stock state and links decided here, on the server): the browser's list (OfferRowsWithEbay)
  // renders the rows from it. Passing data, not rendered rows, keeps the page's RSC payload small: a row is ~350 bytes of data where
  // its element tree was ~1.5 KB, on top of the same row in the HTML.
  let rank = 0;
  const ships = storeOffers.map((o) => (o.marketplace ? null : shippingCell(o.store, r.market, o.priceCents, (c) => money(c, r.market))));
  // The rows that stay full: the first FULL_ROWS by price AND the first FULL_ROWS by price + shipping, so the long table's cheapest ten
  // (lib/row-filter.ts) are full rows in either ranking the visitor picks (2026-12-09).
  const fullByTotal = new Set(
    rankRows(
      storeOffers.map((o, i) => ({ i, open: offerStock(o, now) === "open", cents: o.priceCents, ship: ships[i] })),
      "total",
    )
      .slice(0, FULL_ROWS)
      .map((x) => x.i),
  );
  const rows: StoreRowData[] = storeOffers.map((o, i) => {
    const state = offerStock(o, now);
    const link = offerLink(o.store, o.url, region, placement);
    const open = state === "open";
    // Past FULL_ROWS a row is drawn lean (OfferRows.tsx LeanRow), so its data drops what only the full row draws (site review X1):
    // the listing's title, the cart line, the per-pack price and the shipping text (its cents stay: "Price + shipping" ranks by them).
    if (i >= FULL_ROWS && !fullByTotal.has(i)) {
      const ship = ships[i];
      return {
        ...(numbered && open ? { rank: ++rank } : {}),
        ...(bestLabel && o === cheapestOpen ? { badge: bestLabel } : {}),
        key: o.store,
        cents: o.priceCents,
        open,
        state,
        best: o === cheapestOpen,
        name: o.storeName,
        host: "",
        title: "",
        marketplace: o.marketplace,
        href: link.href,
        rel: link.rel,
        sponsored: link.sponsored,
        retailer: offerRetailer(o.store, o.storeName, r.market),
      from: storeFrom(o, region),
        placement,
        region,
        product,
        position: i + 1,
        price: money(o.priceCents, r.market),
        totalPrice: ship && ship.max > 0 ? money(o.priceCents + ship.min, r.market) : null,
        totalFrom: ship ? ship.max > ship.min : false,
        perPack: null,
        lastSeen: o.lastSeen,
        ago: timeAgo(o.lastSeen, now),
        ship: ship && { min: ship.min, max: ship.max, text: "", hint: "", title: "", total: "" },
        lean: true,
      };
    }
    const ship = ships[i];
    return {
      ...(numbered && open ? { rank: ++rank } : {}),
      ...(bestLabel && o === cheapestOpen ? { badge: bestLabel } : {}),
      key: o.store,
      cents: o.priceCents,
      open,
      state,
      best: o === cheapestOpen,
      name: o.storeName,
      host: o.storeHost,
      title: o.title,
      marketplace: o.marketplace,
      href: link.href,
      rel: link.rel,
      sponsored: link.sponsored,
      retailer: offerRetailer(o.store, o.storeName, r.market),
      from: storeFrom(o, region),
      placement,
      region,
      product,
      position: i + 1,
      price: money(o.priceCents, r.market),
      totalPrice: ship && ship.max > 0 ? money(o.priceCents + ship.min, r.market) : null,
      totalFrom: ship ? ship.max > ship.min : false,
      // packs.ts perPackCents, inlined: this module is also in the browser's bundle (StoreRow), and packs.ts brings sets.ts and the
      // title classifier with it
      perPack: packs && open && o.priceCents > 0 ? money(Math.round(o.priceCents / packs), r.market) : null,
      lastSeen: o.lastSeen,
      ago: timeAgo(o.lastSeen, now),
      // The sentence (`title`) is said once under the table, not on every row (OfferRows.tsx ShipLine).
      ship: ship && { ...ship, title: "" },
      // Every row is a store row for the cart (owner, 2026-11-16: eBay and TCGplayer included), on its tagged link.
      cart: { productUrl: o.url, currency: r.currency },
    };
  });
  const tcg = pin ? tcgRow(tcgOffer, pin, region, placement, now, product) : null;
  const amazon = pin && !pin.noAmazon ? amazonRow(pin.productName, region, now, product, pin.amazon ?? null) : null;
  // "% below market" per row (the median of the in-stock stores, at least 3 of them: format.ts medianSaving's bar) and the
  // cheapest-delivered row (price + cheapest measured shipping): both are facts about today's rows, never a guess, and a row
  // without measured shipping is never the best deal.
  for (const row of rows) {
    if (row.open && medianCents && medianStores >= 3) {
      const pct = pctOf(row.cents, medianCents);
      if (pct != null && pct <= -10) row.belowMarketPct = pct;
    }
  }
  const deliveredBest = cheapestDelivered(rows);
  if (deliveredBest) deliveredBest.row.bestDeal = true;
  return { rows, tcg, amazon, storeOffers };
}

/**
 * The pinned TCGplayer row (OfferTable `pinned`), as store-row data: in the US its offer, ranked by nothing but shown second, and the best
 * price when cheapest (a stale-priced offer past 72 h included, labelled stale: lib/sealed-offers.ts offerIsStale); elsewhere its US$ offer,
 * labelled and never compared; with no match, a search. TCGplayer's ink button either way.
 */
function tcgRow(offer: OfferView | null, pin: { productName: string; tcgplayer: TcgplayerMatch | null }, region: Region, placement: Placement, now: number, product?: string): StoreRowData {
  const r = REGIONS[region];
  const us = r.market === "US";
  const base = { key: TCGPLAYER_KEY, name: "TCGplayer", marketplace: true, retailer: TCGPLAYER_RETAILER, placement, product, kind: "tcgplayer" as const, perPack: null, ship: null };
  const m: TcgplayerMatch | null = offer ?? (us ? null : pin.tcgplayer);
  if (!m) {
    return {
      ...base,
      cents: 0,
      open: true,
      state: "open",
      best: false,
      host: "tcgplayer.com",
      title: `Search TCGplayer for ${pin.productName}`,
      href: tcgplayerSearchUrl(pin.productName, region, placement),
      rel: REL_SPONSORED,
      sponsored: true,
      price: "",
      lastSeen: new Date(now).toISOString(),
      ago: "",
      search: true,
      ...(us ? {} : { note: "US marketplace, prices in US$" }),
    };
  }
  const state = offerStock(m, now);
  const link = offerLink(TCGPLAYER_KEY, m.url, region, placement);
  // Past 72 h the offer is "unknown" stock, but its price stays: the row keeps showing with its checked time, labelled stale, and in
  // the US it can still be the best price when cheapest (owner, 2026-12-02). Sold out stays sold out: only an in-stock offer is stale.
  const stale = m.inStock && offerIsStale(m, now);
  return {
    ...base,
    cents: m.priceCents,
    open: state === "open",
    state,
    best: false,
    ...(stale ? { stale: true } : {}),
    host: offer?.storeHost ?? "tcgplayer.com",
    title: m.title,
    href: link.href,
    rel: link.rel,
    sponsored: link.sponsored,
    price: us ? money(m.priceCents, "US") : usd(m.priceCents),
    cart: { productUrl: m.url, currency: us ? r.currency : "USD" },
    lastSeen: m.lastSeen,
    ago: timeAgo(m.lastSeen, now),
    // the US offer goes through /go like every store offer; the US$ offer elsewhere links straight to TCGplayer, as the panel did
    ...(us ? { region } : { comparable: false, note: "US$, ships from the US" }),
  };
}

/**
 * The pinned Amazon row (owner, 2026-10-29: Amazon on DexCompare, like the eBay and TCGplayer rows), where the region has an Amazon tag
 * (lib/amazon.ts): a search for the product on the region's Amazon (its ASIN page when we know it), no price, never the best price.
 */
function amazonRow(productName: string, region: Region, now: number, product?: string, live: AmazonLive | null = null): StoreRowData | null {
  const a = amazonFor(region);
  const href = a && (live?.url ?? amazonHref(region, product ?? "", productName, "amazon-table"));
  if (!a || !href) return null;
  const clock = AMAZON_CLOCK[region];
  // With no price the row is the unpriced "Check on Amazon" search row (owner, 2026-11-17, after the priced-only rule of 2026-11-12 took
  // Amazon clicks to about nothing): an ordinary row at the end of the list, never pinned, ranked or the best price.
  // The item's own listing when the daily import matched one, and its price when this build fetched it under 24 hours ago (2026-11-05).
  const priced = live?.cents && live.at && clock ? { price: money(live.cents, REGIONS[region].market), at: live.at, timeZone: clock.timeZone, zoneLabel: clock.label, off: live.off, deal: live.deal, until: live.until } : null;
  return {
    key: `amazon-${region}`,
    kind: "amazon",
    amazonRegion: region,
    name: a.label,
    marketplace: true,
    retailer: a.label,
    product,
    perPack: null,
    ship: null,
    // Amazon's own price when this build fetched one: the cart list's line (lib/cart-list.ts drops it after 24 hours). Never ranked:
    // the row is pinned outside the ranking and is never `top`.
    cents: priced && live?.cents ? live.cents : 0,
    open: true,
    state: "open",
    best: false,
    host: a.host.replace(/^www\./, ""),
    ...(priced && live ? { cart: { productUrl: href, currency: REGIONS[region].currency } } : {}),
    title: live ? `${productName} on ${a.label}` : `Search ${a.label} for ${productName}`,
    href,
    rel: AMAZON_REL,
    sponsored: true,
    price: "",
    lastSeen: new Date(now).toISOString(),
    ago: "",
    search: true,
    searchText: "Check on Amazon",
    ...(priced ? { live: priced } : {}),
    ...(region === "nz" ? { note: "delivers to NZ for many items" } : {}),
  };
}

/**
 * Who sells (Reddit feedback, 2026-12-21: readers asked about shops' reviews and sealed reliability). Shops are vetted before they are
 * listed; a marketplace's or eBay's price is one individual seller's, whom we do not vet, so nothing here is an endorsement of them.
 */
export const SELLER_NOTE =
  "Who sells: every shop in the table is an independent store we checked before listing it. TCGplayer and eBay are marketplaces: their price is one individual seller's listing, and we do not vet those sellers, so check the seller's rating and return terms there before you buy. Listing a shop or a seller is not an endorsement.";

/** The long explanations, collapsed under the table: one tap away, all in the HTML. */
function HowPricesWork({ children }: { children: ReactNode }) {
  return (
    <details className="group/how mt-3 text-xs text-muted">
      <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded-lg font-semibold text-ink hover:text-brand-strong [&::-webkit-details-marker]:hidden">
        <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="9" />
          <path d="M12 11v5M12 8h.01" />
        </svg>
        How these prices work
        <Chevron className="group-open/how:rotate-180" />
      </summary>
      <div className="max-w-3xl space-y-2 pb-1 leading-5">{children}</div>
    </details>
  );
}

