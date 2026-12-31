"use client";
// The ads of every page under (site): the account and profile pages, Premium, watches, the collection, the giveaway, the guides, About
// and the rest (owner, 2026-12-02: "every single user must be able to see the ads" — Premium members and signed-in visitors too; these
// pages had NO ads at all, only the sale bar). The same set the region pages carry, in the visitor's suggested region: the banners
// below the content, the gutter columns on a wide window, the phone dock after a scroll, and the once-a-visit pop-up. The landing page
// mounts its own banners, dock and gutters (app/(site)/page.tsx), so here it only gets the pop-up, which no layout gave it before.
import { useEffect, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import type { TcgplayerTile } from "@/lib/data";
import { SoftGutterAds } from "./GutterAds";
import { SoftInlineAds } from "./InlineAds";
import { RailTilesProvider } from "./RailTiles";
import { SoftSideAds } from "./SideAds";
import { SoftHeavyPopups } from "./heavy/HeavyAds";

/** The TCGplayer tiles (and the side rails' own, most popular first), asked of /api/ad-tiles once per page load (the CDN keeps the answer
 * six hours); none until they arrive. */
type AdTiles = { tiles: TcgplayerTile[]; rail: TcgplayerTile[] };
const NONE: AdTiles = { tiles: [], rail: [] };

function useAdTiles(): AdTiles {
  const [tiles, setTiles] = useState<AdTiles>(NONE);
  useEffect(() => {
    let live = true;
    fetch("/api/ad-tiles")
      .then((r) => (r.ok ? r.json() : NONE))
      .then((j: { tiles?: TcgplayerTile[]; rail?: TcgplayerTile[] }) => live && setTiles({ tiles: Array.isArray(j.tiles) ? j.tiles : [], rail: Array.isArray(j.rail) ? j.rail : [] }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return tiles;
}

/** Hands the side rails' tiles to the strip under a page's title (TitleAds), null until they are here. */
export function SiteAdsProvider({ children }: { children: ReactNode }) {
  const [rail, setRail] = useState<TcgplayerTile[] | null>(null);
  const all = useAdTiles();
  useEffect(() => {
    if (all !== NONE) setRail(all.rail);
  }, [all]);
  return <RailTilesProvider tiles={rail}>{children}</RailTilesProvider>;
}

export function SiteAdsBelow() {
  const { tiles, rail } = useAdTiles();
  if (usePathname() === "/") return null;
  return (
    <>
      <div className="page">
        <RailTilesProvider tiles={rail}>
          <SoftInlineAds tiles={tiles} className="mb-6 mt-8" />
        </RailTilesProvider>
      </div>
      {/* Inside <main> (relative), as on the region pages: the gutter columns are positioned against it. */}
      <SoftGutterAds tiles={rail} sides="both" />
    </>
  );
}

export function SiteAdsFixed() {
  const { tiles } = useAdTiles();
  const home = usePathname() === "/";
  return (
    <>
      {!home && <SoftSideAds tiles={tiles} />}
      {/* Mounted only once the tiles are here: the pop-up decides on its first run whether it has three products to show. */}
      {tiles.length >= 3 && <SoftHeavyPopups tiles={tiles} />}
    </>
  );
}
