"use client";
// The ads of every page under (site): the account and profile pages, Premium, watches, the collection, the giveaway, the guides, About
// and the rest (owner, 2026-12-02: "every single user must be able to see the ads" — Premium members and signed-in visitors too; these
// pages had NO ads at all, only the sale bar). The same set the region pages carry, in the visitor's suggested region: the banners
// below the content, the gutter columns on a wide window, the phone dock after a scroll, and the once-a-visit pop-up. The landing page
// mounts its own banners, dock and gutters (app/(site)/page.tsx), so here it only gets the pop-up, which no layout gave it before.
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import type { TcgplayerTile } from "@/lib/data";
import { SoftGutterAds } from "./GutterAds";
import { SoftInlineAds } from "./InlineAds";
import { SoftSideAds } from "./SideAds";
import { SoftHeavyPopups } from "./heavy/HeavyAds";
import { AD_HEAVY } from "@/lib/ad-heavy";

/** The TCGplayer tiles, asked of /api/ad-tiles once per page load (the CDN keeps the answer six hours); none until they arrive. */
function useAdTiles(): TcgplayerTile[] {
  const [tiles, setTiles] = useState<TcgplayerTile[]>([]);
  useEffect(() => {
    let live = true;
    fetch("/api/ad-tiles")
      .then((r) => (r.ok ? r.json() : { tiles: [] }))
      .then((j: { tiles?: TcgplayerTile[] }) => live && setTiles(Array.isArray(j.tiles) ? j.tiles : []))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  return tiles;
}

export function SiteAdsBelow() {
  const tiles = useAdTiles();
  if (usePathname() === "/") return null;
  return (
    <>
      <div className="page">
        <SoftInlineAds tiles={tiles} className="mb-6 mt-8" />
      </div>
      {/* Inside <main> (relative), as on the region pages: the gutter columns are positioned against it. */}
      <SoftGutterAds tiles={tiles} sides={AD_HEAVY ? "both" : "right"} />
    </>
  );
}

export function SiteAdsFixed() {
  const tiles = useAdTiles();
  const home = usePathname() === "/";
  return (
    <>
      {!home && <SoftSideAds tiles={tiles} />}
      {/* Mounted only once the tiles are here: the pop-up decides on its first run whether it has three products to show. */}
      {tiles.length >= 3 && <SoftHeavyPopups tiles={tiles} />}
    </>
  );
}
