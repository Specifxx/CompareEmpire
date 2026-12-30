"use client";
// The side rails (owner, 2026-12-06: "a couple of cards or sealed products in rectangles on the left and right side that kinda blend
// into the background … the Ad disclosure in extremely small fine print … only where there is empty side space"). Two TCGplayer tiles
// on the left and two on the right of a wide window, both drawn from the same tiles the page's banners read (no eBay here any more).
//
//   • Only where it fits: from GUTTER_MIN px wide (1440px laptops up), sized to the empty space (globals.css `.gutter-ads`), never over
//     the page column, the header or the footer. Each rail sits absolutely inside <main> beside the page. Below GUTTER_MIN nothing
//     mounts (phones keep the dock).
//   • Browser only: nothing in the server HTML (no SEO change), absolutely placed, so nothing on the page moves when it mounts (CLS 0).
//   • No card, no border, no background: the tiles take the page's own text colour. A tiny "Ad" label, rel sponsored, under the
//     placement `gutter-tcg`. TCGplayer only, never eBay or Amazon.
//   • Never in the app (.capacitor-native). Static: nothing animates, opens or covers anything.
//   • `sides`: "both" (the heavy-ad site, lib/ad-heavy.ts) draws the left and right rails; "right" draws the right rail only.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { pinContext } from "@/lib/sealed-rank";
import { REL_SPONSORED, TCGPLAYER_RETAILER, tcgplayerAffiliateUrl, tilePlacement, type Placement } from "@/lib/affiliate";
import { ownSetFirst, remix } from "@/lib/ad-singles";
import type { TcgplayerTile } from "@/lib/data";
import { tcgAdPrice } from "@/lib/ad-price";
import { thumb } from "@/lib/images";
import type { Region } from "@/lib/regions";
import { useRailTop } from "@/lib/use-rail-top";
import { OutboundLink } from "./OutboundLink";
import { useSoftRegion } from "./RegionSuggest";

/** The narrowest window with room for a rail beside the page's 1152px content (about 144px each, 14px clear of it): 1440px laptops up. */
export const GUTTER_MIN = 1440;
/** Up to this many tiles across both rails. */
export const GUTTER_TILES = 10;
/** Tiles per side. */
export const PER_SIDE = 5;
const TCG: Placement = "gutter-tcg";

type Tile = { key: string; href: string; img: string; title: string; price: string; placement: Placement };


/**
 * Most popular first at the top of BOTH rails (owner, 2026-12-08): the tiles come ranked (lib/data.ts `railTcgplayerTiles`) and are
 * dealt alternately, the best top left, the second top right, the third second left, and so on, up to PER_SIDE each; with the right
 * rail alone, it takes them in order. The banners are off, so no tile is held back for them. Pure.
 */
export function splitSides<T>(tiles: T[], sides: "both" | "right" = "both"): { left: T[]; right: T[] } {
  if (sides === "right") return { left: [], right: tiles.slice(0, PER_SIDE) };
  const left: T[] = [];
  const right: T[] = [];
  tiles.forEach((t, i) => {
    const side = i % 2 === 0 ? left : right;
    if (side.length < PER_SIDE) side.push(t);
  });
  return { left, right };
}

function useWide(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    if (document.documentElement.matches(".capacitor-native")) return;
    const mq = window.matchMedia(`(min-width: ${GUTTER_MIN}px)`);
    const update = () => setWide(mq.matches);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);
  return wide;
}

/** OFF 21 to 30 Dec 2026 ("too much of us, repels people"). ON again (owner, 2026-12-30: "Why are the TCGPlayer ads listings at the bottom of
 *  every page. They should be higher up or on the sides"; "for pages like the homepage … put it on the sides"). */
export const GUTTER_ADS_ON: boolean = true;

export function GutterAds(props: { region: Region; tiles: TcgplayerTile[]; sides?: "both" | "right" }) {
  if (!GUTTER_ADS_ON) return null;
  return <GutterAdsOn {...props} />;
}

function GutterAdsOn({ region, tiles, sides = "both" }: { region: Region; tiles: TcgplayerTile[]; sides?: "both" | "right" }) {
  const wide = useWide();
  const pathname = usePathname();
  const top = useRailTop(wide, pathname);
  if (!wide || top === null) return null;
  // Boxes and cases (owner, 2026-12-18; lib/sealed-rank.ts): on a set's page that set's case, then box, take the first tiles.
  const set = /\/sets\/([^/?#]+)/.exec(pathname ?? "")?.[1] ?? null;
  // One in three a single card (owner, 2026-12-19; lib/ad-singles.ts): the pin reorders the sealed tiles only, then the split is dealt
  // again, the set's own chase cards first.
  const ordered = set ? remix(tiles, (s) => pinContext(s, (t) => ({ set: t.setSlug ?? null, type: `${t.type ?? ""} ${t.name}` }), { set }, { boxAlso: ["elite trainer box", "etb"] }), (c) => ownSetFirst(c, set)) : tiles;
  const { left, right } = splitSides(ordered.slice(0, GUTTER_TILES), sides);
  return (
    <>
      {sides === "both" && left.length >= PER_SIDE && <Rail side="left" tiles={toItems(left, region)} top={top} />}
      {right.length >= PER_SIDE && <Rail side="right" tiles={toItems(right, region)} top={top} />}
    </>
  );
}

/** The same rails on the pages with no region of their own (the landing page, the blog…), in the visitor's suggested region. */
export function SoftGutterAds({ tiles, sides = "both" }: { tiles: TcgplayerTile[]; sides?: "both" | "right" }) {
  const region = useSoftRegion();
  return <GutterAds key={region} region={region} tiles={tiles} sides={sides} />;
}

function toItems(tiles: TcgplayerTile[], region: Region): Tile[] {
  return tiles.map((t) => ({
    key: `t${t.slug}`,
    href: tcgplayerAffiliateUrl(t.url, region, tilePlacement(TCG, t)),
    img: thumb(t.imageUrl, 400) ?? t.imageUrl,
    title: t.name,
    price: tcgAdPrice(t.priceCents, region),
    placement: tilePlacement(TCG, t),
  }));
}

function Rail({ side, tiles, top }: { side: "left" | "right"; tiles: Tile[]; top: number }) {
  return (
    <div className={`gutter-ads gutter-ads-${side}`} data-ad={TCG} style={top ? { top } : undefined}>
      <p className="gutter-ad-label">Ad</p>
      <ul role="list" className="gutter-list">
        {tiles.map((t) => (
          <li key={t.key}>
            <OutboundLink href={t.href} rel={REL_SPONSORED} retailer={TCGPLAYER_RETAILER} placement={t.placement} title={`${t.title} · ${t.price}`} className="group block">
              <span className="relative block aspect-[3/4] w-full overflow-hidden rounded-md">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={t.img} alt={t.title} width={160} height={213} loading="lazy" decoding="async" referrerPolicy="no-referrer" className="absolute inset-0 h-full w-full object-contain opacity-90 transition-opacity group-hover:opacity-100" />
              </span>
              <span className="mt-1 line-clamp-1 block text-[11px] leading-4 opacity-70">{t.title}</span>
              <span className="block text-xs font-semibold tabular-nums opacity-80">{t.price}</span>
            </OutboundLink>
          </li>
        ))}
      </ul>
    </div>
  );
}
