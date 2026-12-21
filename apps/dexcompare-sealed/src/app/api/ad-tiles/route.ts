import { boxFirstTiles, hotSingleTiles, railTcgplayerTiles, tcgplayerTiles, withSingles, type TcgplayerTile } from "@/lib/data";

// GET /api/ad-tiles: the TCGplayer products the ad columns, banners, dock and pop-up draw on the pages that sit under the (site) layout
// (components/SiteAds.tsx). That layout is prerendered at build and must not read the database, so the browser asks here instead; a
// request-time read, kept six hours by the CDN. A failed read answers an empty list (the ads then show their search buttons).
// /api/ is disallowed in robots.txt.
export const dynamic = "force-dynamic";

export async function GET() {
  // `rail`: the side rails' own, most popular first (owner, 2026-12-08; lib/data.ts railTcgplayerTiles).
  // `pool`: the TCGplayer takeover test's candidates (components/TcgTakeover.tsx, owner 2026-12-11): the same popularity order, deeper,
  // with each product's set slug and type so the browser can pick what this visitor browsed (lib/takeover.ts).
  const [strip, sealedPool] = await Promise.all([tcgplayerTiles().catch((): TcgplayerTile[] => []), railTcgplayerTiles(36).catch((): TcgplayerTile[] => [])]);
  // One tile in three a hot single card in every list (owner, 2026-12-19; lib/ad-singles.ts). The rails: boxes and cases first
  // (lib/sealed-rank.ts, owner 2026-12-18); the takeover pool keeps its popularity order, cards dealt in (TcgTakeover re-deals them).
  const singles = hotSingleTiles(sealedPool);
  const tiles = withSingles(strip, singles);
  const rail = withSingles(boxFirstTiles(sealedPool, 20), singles);
  const pool = withSingles(sealedPool, singles);
  return Response.json({ tiles, rail, pool }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
