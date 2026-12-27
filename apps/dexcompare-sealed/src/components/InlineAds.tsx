"use client";

import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { AFFILIATE_NOTE_SHORT, ebayRetailerForHref, REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl, tcgplayerSearchUrl, tilePlacement, type Placement } from "@/lib/affiliate";
import type { TcgplayerTile } from "@/lib/data";
import { tcgAdPrice, TCG_USD_NOTE } from "@/lib/ad-price";
import { thumb } from "@/lib/images";
import type { Region } from "@/lib/regions";
import { OutboundLink } from "./OutboundLink";
import { GUTTER_ADS_ON, GUTTER_MIN } from "./GutterAds";
import { useRailTiles } from "./RailTiles";
import { interleave } from "./AdDock";
import { useSoftRegion } from "./RegionSuggest";
import { CORE_QUIET } from "@/lib/core-quiet";

// The in-page ad banners (owner, 2026-11-14: "separate, big ad banners for TCGplayer and eBay … at the top of a page, directly under the
// hero", replacing the one small mixed row of tiles of 2026-11-13). TWO banners side by side from md (stacked on a phone), each its own
// card: the retailer's wordmark, a headline, a big button, and a row of real products with photo, price and name that scrolls sideways.
//
//   • Where: at the top, once. A region home places it directly under the hero; a product page and a set page directly under their own
//     header; every other region page gets it from the layout, at the top of <main>. Never in the quick view, never a pop-up, never a rail.
//   • No layout shift: both banners are in the server HTML at their final height (every row height is set). TCGplayer's products come
//     from the server; eBay's are fetched in the browser once the banner nears the viewport (useListings: CDN-cached, shared with the
//     page's other eBay reads) and fill the same row. With nothing to list a banner keeps its height and shows its big search button.
//   • Paid links, labelled "Ad", rel sponsored, under their own placements (listings-inline, tcgplayer-strip-inline). eBay and
//     TCGplayer only. Never a store row, a best price, a deal, an alert, or counted as a store.
//   • The phone dock (AdDock.tsx) yields to it ([data-ad]).

export const INLINE_MAX = 6;
/** One banner's height on a desktop (the phone's is shorter, see BANNER): header, one row of tiles. */
export const INLINE_H = 300;

const EBAY: Placement = "listings-inline";

/** The side columns (GutterAds) carry the ads from this width; below it the page keeps ONE compact TCGplayer banner (owner, 2026-12-01: "get rid of the horizontal ones since the vertical ones are all we need"). Same width as GUTTER_MIN. */
const HIDE_WITH_GUTTERS = "min-[1440px]:hidden";
const TCG: Placement = "tcgplayer-strip-inline";

// Pages with their own spot for the banners (the region home, a product page, a set page): the layout's copy skips them.
// The sealed list (search and filter results) too (Fiverr review F4, 2026-11-17: two big banners pushed the results below the fold and
// ignored the search): its results lead, and its own listing strip / query box (BrowseGrid) follow them.
const OWN = [/^\/[a-z]{2}\/?$/, /^\/[a-z]{2}\/p\//, /^\/[a-z]{2}\/sets\/[^/]+\/?$/, /^\/[a-z]{2}\/sealed\/?$/];
export function layoutInlineAdsAllowed(path: string): boolean {
  return !OWN.some((r) => r.test(path));
}

/** eBay's and TCGplayer's tiles taking turns, eBay first, at most INLINE_MAX; one side short hands its turns to the other. Pure, for the tests. */
export function inlineOrder<E, T>(ebay: E[], tcg: T[], max = INLINE_MAX): Array<E | T> {
  return interleave<E | T>([{ items: ebay }, { items: tcg }]).slice(0, max);
}

/** The banners the region layout draws at the top of every page without a spot of its own. */
export function LayoutInlineAds({ region, tiles }: { region: Region; tiles: TcgplayerTile[] }) {
  const path = usePathname() || "";
  if (!layoutInlineAdsAllowed(path)) return null;
  return <InlineAds key={`${region}|${path}`} region={region} tiles={tiles} className="mb-6 mt-8" />;
}

/** The same banners on the landing page, in the visitor's suggested or picked region (the US until known). */
export function SoftInlineAds({ tiles, className = "", at, home }: { tiles: TcgplayerTile[]; className?: string; at?: AdSpot; home?: boolean }) {
  const region = useSoftRegion();
  return <InlineAds key={region} region={region} tiles={tiles} className={className} at={at} home={home} />;
}

type Tile = { key: string; href: string; img: string; title: string; price: string; /** A single card's tile reads under its own placement (lib/ad-singles.ts). */ placement?: Placement };

/** One banner: every height set (phone / desktop), so nothing moves when the tiles arrive. */
const BANNER = "promo-box flex h-[286px] min-w-0 flex-col p-3.5 sm:h-[300px] sm:p-4";
const ROW = "scroller mt-3 h-[184px] gap-2.5 sm:h-[200px] sm:gap-3";

function Banner({
  brand,
  headline,
  sub,
  cta,
  label,
  children,
}: {
  brand: ReactNode;
  headline: string;
  sub: string;
  cta: ReactNode;
  label: string;
  children: ReactNode;
}) {
  return (
    <section role="group" aria-label={label} className={BANNER}>
      <div className="flex h-11 items-center gap-2.5">
        <span className="ad-pill">Ad</span>
        {brand}
        <span className="min-w-0 flex-1">
          <span className="block truncate font-display text-sm font-bold leading-tight text-ink sm:text-base">{headline}</span>
          <span className="block truncate text-[11px] leading-tight text-muted">{sub}</span>
        </span>
        {cta}
      </div>
      {children}
    </section>
  );
}

function TileLink({ t, kind, region, eager = false, placement }: { t: Tile; kind: "ebay" | "tcg"; region: Region; eager?: boolean; placement?: Placement }) {
  return (
    <li className="w-[104px] sm:w-[120px]">
      <OutboundLink
        href={t.href}
        rel={REL_SPONSORED}
        retailer={kind === "ebay" ? ebayRetailerForHref(t.href, region) : TCGPLAYER_RETAILER}
        placement={t.placement ?? placement ?? (kind === "ebay" ? EBAY : TCG)}
        title={`${t.title} · ${t.price}`}
        className="group flex h-[184px] flex-col rounded-xl border border-line bg-surface p-1.5 transition-colors hover:border-ink/40 sm:h-[200px]"
      >
        <span className="plate relative block aspect-square w-full shrink-0 overflow-hidden rounded-lg">
          <img src={t.img} alt={t.title} width={108} height={108} loading={eager ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain p-1" />
        </span>
        <span className="mt-1 line-clamp-2 h-8 text-[11px] font-semibold leading-4">{t.title}</span>
        <span className="tabular mt-auto truncate text-sm font-bold">{t.price}</span>
        <span className="sr-only">, on {kind === "ebay" ? "eBay" : "TCGplayer"}</span>
      </OutboundLink>
    </li>
  );
}

/** What fills a banner's row when there is nothing to list (or the eBay read is still loading): placeholders, or one big search button. */
function Empty({ loading, href, retailer, placement, label, btn }: { loading: boolean; href: string; retailer: string; placement: Placement; label: string; btn: string }) {
  if (loading) {
    return (
      <ul role="list" aria-hidden="true" className={ROW}>
        {Array.from({ length: 4 }, (_, n) => (
          <li key={n} className="h-full w-[104px] rounded-xl bg-raised sm:w-[120px]" />
        ))}
      </ul>
    );
  }
  return (
    <div className={`${ROW.replace("scroller ", "")} flex items-center justify-center rounded-xl bg-raised`}>
      <OutboundLink href={href} rel={REL_SPONSORED} retailer={retailer} placement={placement} className={`${btn} px-5 py-2.5 text-sm`}>
        {label} <span aria-hidden="true">↗</span>
      </OutboundLink>
    </div>
  );
}

/** OFF since 2026-12-03 (owner: "remove any of the other ads that aren't getting clicks"): the banner pair got 21 clicking visitors in 14 days
 *  out of 20,352 (about 1 in 1,000) and earned A$25.50 in 30 days, under the bar (2 clicks per 100 viewers, or A$20 a week outside a sale).
 *  The heavy-ad test's own top pair (heavy-* placements, Bill's test, read 10 Dec) still draws. DECISIONS.md, 2026-12-03. */
export const INLINE_ADS_ON = false;

/** Where a mount sits: "top" = the phone's first screen (phones only), "bottom" = the old spot below the content (from tablet width
 *  up, once the page has a top mount); none = every width under the rails (pages with one mount). */
export type AdSpot = "top" | "bottom";
type InlineProps = { region: Region; tiles: TcgplayerTile[]; className?: string; ebayPlacement?: Placement; tcgPlacement?: Placement; at?: AdSpot; about?: AdAbout | null; /** The home pages' one block draws at every width (owner, 2026-12-25: "ads are there on the homepage"). */ home?: boolean };

export function InlineAds(props: InlineProps) {
  // The Boxing Day block (boxing-* placements, owner 2026-12-25: "more ads … we dont want to miss it") draws its rows too.
  if (!INLINE_ADS_ON && !props.home && !String(props.ebayPlacement ?? "").startsWith("heavy") && !String(props.ebayPlacement ?? "").startsWith("boxing")) return PHONE_TCG_ON ? <PhoneTcgAds region={props.region} tiles={props.tiles} className={props.className} at={props.at} about={props.about} /> : null;
  if (props.at === "top") return null;
  return <InlineAdsOn {...props} />;
}

function InlineAdsOn({ region, tiles, className = "", ebayPlacement = EBAY, tcgPlacement = TCG, home = false }: InlineProps) {
  const EBAY_P = ebayPlacement;
  const TCG_P = tcgPlacement;
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const us = region === "us";
  const tcg: Tile[] = tiles.slice(0, INLINE_MAX).map((t) => ({ key: `t${t.slug}`, href: tcgplayerAffiliateUrl(t.url, region, tilePlacement(TCG_P, t)), img: thumb(t.imageUrl, 400) ?? t.imageUrl, title: t.name, price: tcgAdPrice(t.priceCents, region), placement: tilePlacement(TCG_P, t) }));
  const tcgSearch = tcgplayerSearchUrl("", region, TCG_P);
  // The Boxing Day block shows at every width (owner, 2026-12-25); the other mounts give way to the side rails from 1440px.
  const hide = home || String(EBAY_P).startsWith("boxing") ? "" : HIDE_WITH_GUTTERS;
  // Browser only (as the one block always was): the server HTML holds two empty boxes of the banners' exact height, so no crawler
  // sees an ad unit and nothing moves when they draw.
  if (!mounted) {
    return (
      <div data-inline-ad aria-hidden="true" className={`${className} ${hide}`}>
        <div className="h-[286px] sm:h-[300px]" />
        <div className="h-[15px]" />
      </div>
    );
  }
  return (
    <div data-inline-ad data-ad={TCG_P} className={`${className} ${hide}`}>
      <div>
        <Banner
          label="Ad: sealed on TCGplayer"
          brand={
            <span className="shrink-0 text-lg font-black leading-none tracking-tight sm:text-xl" aria-label="TCGplayer">
              TCG<span className="text-[#1f6fe5]">player</span>
            </span>
          }
          headline="Sealed Pokémon on TCGplayer"
          sub={us ? "In stock on TCGplayer today" : "The US marketplace · prices in US$"}
          cta={
            <OutboundLink href={tcgSearch} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={TCG_P} className="btn-soft shrink-0 px-3 py-1.5 text-xs sm:px-4 sm:text-sm">
              Shop TCGplayer →
            </OutboundLink>
          }
        >
          {tcg.length >= 3 ? (
            <ul role="list" className={ROW}>
              {tcg.map((t, i) => (
                <TileLink key={t.key} t={t} kind="tcg" region={region} eager={i < 3} placement={TCG_P} />
              ))}
            </ul>
          ) : (
            <Empty loading={false} href={tcgSearch} retailer={TCGPLAYER_RETAILER} placement={TCG_P} label="Search sealed Pokémon on TCGplayer" btn="btn-soft" />
          )}
        </Banner>
      </div>
      <p className="mt-2 h-[15px] text-[11px] leading-[15px] text-muted">
        Ad. {AFFILIATE_NOTE_SHORT}
        {!us && ` ${TCG_USD_NOTE}`}
      </p>
    </div>
  );
}

// The phone TCGplayer strip (owner, 2026-12-08: "TCGplayer earnings have dropped … the ads aren't showing on mobile phone"). The side
// rails (GutterAds) need GUTTER_MIN px, so phones, tablets and small laptops saw no TCGplayer ad block at all once the banners went off on
// 2026-12-03. Under that width, the banners' own mount points (below the page's content, never above it) draw ONE TCGplayer banner:
//
//   • SEALED products on TCGplayer, most popular first: the rails' own tiles (`railTcgplayerTiles`, handed down by RailTilesProvider),
//     else the mount's own tiles where no provider sits above; up to PHONE_TCG_MAX, scrolling sideways, and a "Shop TCGplayer" button.
//   • Small "Ad" pill; rel sponsored through OutboundLink, placement `phone-tcg`, so its clicks read on their own (read 22 Dec).
//   • Not a pop-up, never pinned to the screen, no prompt. The server HTML holds an empty box of its exact height, so nothing moves (CLS 0); while the
//     rails are on, windows from GUTTER_MIN up have those instead. TCGplayer only, no other marketplace.
export const PHONE_TCG_ON = true;
export const PHONE_TCG_MAX = 8;
const PHONE: Placement = "phone-tcg";
/** Hidden where the rails show, and only while they do: the rails went off on 21 Dec 2026 but the strip still gave way to them, so a wide
 *  window had no in-page ad at all (found 2026-12-27). A literal, so Tailwind's scanner sees the class; tests pin it to GUTTER_MIN. */
export const PHONE_TCG_HIDE: string = GUTTER_ADS_ON ? "min-[1440px]:hidden" : "";
export const PHONE_TCG_UNTIL = GUTTER_MIN;

/** The strip's tiles: the given sealed tiles in their order (most popular first), up to PHONE_TCG_MAX, placement phone-tcg; none under two. Pure. */
export function phoneTcgTiles(tiles: TcgplayerTile[], region: Region, placement: Placement = PHONE): Tile[] {
  if (tiles.length < 2) return [];
  return tiles.slice(0, PHONE_TCG_MAX).map((t) => ({
    key: `p${t.slug}`,
    href: tcgplayerAffiliateUrl(t.url, region, tilePlacement(placement, t)),
    img: thumb(t.imageUrl, 400) ?? t.imageUrl,
    title: t.name,
    price: tcgAdPrice(t.priceCents, region),
    placement: tilePlacement(placement, t),
  }));
}

// ABOVE THE FOLD ON PHONES (owner, 2026-12-10: "Mobile phone ads for our websites must be near the top … should appear without having to
// scroll"). Pages that place their own block now place it twice: `at="top"` on the phone's first screen and `at="bottom"` in the old spot.
// The top one is the compact strip (PhoneTopStrip), phones only (md:hidden), placement phone-tcg-top so its clicks read on their own; the
// bottom one then shows only from md to the rails' width (max-md:hidden), so no width ever draws two.
export const PHONE_TOP_H = 162;
/** OFF for good (owner, 2026-12-21: "The top banner ad … adds nothing … we probably should just get rid of it completely"; a visitor's
 *  phone showed a search bar and 21 things to tap before any product). Not moved: `at="top"` draws nothing, and since 2026-12-27 the bottom mount shows on phones too. */
export const PHONE_TOP_ON = false;
const PHONE_TOP: Placement = "phone-tcg-top";

/** Whose page a mount is on. Its tiles are that set's own products first (lib/data.ts setTcgplayerTiles), so they lead there instead of the
 *  rails' general list, and the headline names the set once ABOUT_MIN of them really are from it (owner, 2026-12-27: "smarter ad placements"). */
export type AdAbout = { slug: string; name: string };
export const ABOUT_MIN = 3;
export function phoneTcgHeadline(tiles: TcgplayerTile[], about?: AdAbout | null): string {
  const own = about ? tiles.slice(0, PHONE_TCG_MAX).filter((t) => t.setSlug === about.slug).length : 0;
  return about && own >= ABOUT_MIN ? about.name : "Popular sealed and singles";
}

function PhoneTcgAds({ region, tiles, className = "", at, about }: { region: Region; tiles: TcgplayerTile[]; className?: string; at?: AdSpot; about?: AdAbout | null }) {
  const rail = useRailTiles();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  // Core update quiet mode (lib/core-quiet.ts): no top strip; the bottom mount covers phones again (the 2026-12-08 placement).
  if (at === "top" && (CORE_QUIET || !PHONE_TOP_ON)) return null;
  if (at === "top") return <PhoneTopStrip region={region} tiles={rail && rail.length >= 2 ? rail : tiles} mounted={mounted} className={className} />;
  // Phones skip the lower block only while the top strip really draws there.
  if (at === "bottom" && PHONE_TOP_ON && !CORE_QUIET) className = `${className} max-md:hidden`;
  const source = !about && rail && rail.length >= 2 ? rail : tiles;
  const items = phoneTcgTiles(source, region);
  if (!mounted) {
    return (
      <div data-inline-ad aria-hidden="true" className={`${className} ${PHONE_TCG_HIDE}`}>
        <div className="h-[286px] sm:h-[300px]" />
        {/* mt-2 as the note below has: 8px short of the drawn block until 2026-12-09, so the footer moved 8px on hydration. */}
        <div className="mt-2 h-[15px]" />
      </div>
    );
  }
  if (items.length === 0) return null;
  const us = region === "us";
  const search = tcgplayerSearchUrl("", region, PHONE);
  return (
    <div data-inline-ad data-ad={PHONE} className={`${className} ${PHONE_TCG_HIDE}`}>
      <Banner
        label="Ad: popular sealed and singles on TCGplayer"
        brand={
          <span className="shrink-0 text-lg font-black leading-none tracking-tight sm:text-xl" aria-label="TCGplayer">
            TCG<span className="text-[#1f6fe5]">player</span>
          </span>
        }
        headline={phoneTcgHeadline(source, about)}
        sub={us ? "Most popular first" : "Most popular · in US$"}
        cta={
          <OutboundLink href={search} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={PHONE} className="btn-soft shrink-0 px-3 py-1.5 text-xs sm:px-4 sm:text-sm">
            Shop →
          </OutboundLink>
        }
      >
        <ul role="list" className={ROW}>
          {items.map((t, i) => (
            <TileLink key={t.key} t={t} kind="tcg" region={region} placement={PHONE} eager={i < 3} />
          ))}
        </ul>
      </Banner>
      <p className="mt-2 h-[15px] text-[11px] leading-[15px] text-muted">
        Ad. {AFFILIATE_NOTE_SHORT}
        {!us && ` ${TCG_USD_NOTE}`}
      </p>
    </div>
  );
}

/** The phone's first-screen strip: compact, one row of small sealed tiles scrolling sideways, Ad pill, Shop link. Phones only (md:hidden). */
function PhoneTopStrip({ region, tiles, mounted, className }: { region: Region; tiles: TcgplayerTile[]; mounted: boolean; className: string }) {
  const box = `md:hidden ${className}`;
  if (!mounted) return <div data-inline-ad aria-hidden="true" className={box} style={{ height: PHONE_TOP_H }} />;
  const items = phoneTcgTiles(tiles, region, PHONE_TOP);
  if (items.length === 0) return null;
  const us = region === "us";
  return (
    <section role="group" aria-label="Ad: popular sealed and singles on TCGplayer" data-inline-ad data-ad={PHONE_TOP} className={`promo-box flex min-w-0 flex-col p-2 ${box}`} style={{ height: PHONE_TOP_H }}>
      <div className="flex h-5 shrink-0 items-center gap-1.5">
        <span className="ad-pill">Ad</span>
        <span className="min-w-0 flex-1 truncate text-xs font-bold leading-tight text-ink">Top picks · TCGplayer{us ? "" : " · in US$"}</span>
        <OutboundLink href={tcgplayerSearchUrl("", region, PHONE_TOP)} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={PHONE_TOP} className="shrink-0 text-[11px] font-semibold text-ink hover:underline">
          Shop →
        </OutboundLink>
      </div>
      <ul role="list" className="scroller mt-1.5 h-[120px] gap-2">
        {items.map((t, i) => (
          <li key={t.key} className="w-[84px] shrink-0">
            <OutboundLink href={t.href} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={t.placement ?? PHONE_TOP} title={`${t.title} · ${t.price}`} className="group flex h-[120px] flex-col rounded-lg border border-line bg-surface p-1">
              <span className="plate relative block h-[74px] w-full shrink-0 overflow-hidden rounded-md">
                <img src={t.img} alt={t.title} width={76} height={74} loading={i < 3 ? "eager" : "lazy"} decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain p-0.5" />
              </span>
              <span className="mt-1 block h-[14px] truncate text-[10px] font-semibold leading-[14px]">{t.title}</span>
              <span className="tabular block h-4 truncate text-xs font-bold leading-4">{t.price}</span>
              <span className="sr-only">, on TCGplayer</span>
            </OutboundLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
