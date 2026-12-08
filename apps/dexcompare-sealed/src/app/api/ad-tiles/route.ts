import { railTcgplayerTiles, tcgplayerTiles, type TcgplayerTile } from "@/lib/data";

// GET /api/ad-tiles: the TCGplayer products the ad columns, banners, dock and pop-up draw on the pages that sit under the (site) layout
// (components/SiteAds.tsx). That layout is prerendered at build and must not read the database, so the browser asks here instead; a
// request-time read, kept six hours by the CDN. A failed read answers an empty list (the ads then show their search buttons).
// /api/ is disallowed in robots.txt.
export const dynamic = "force-dynamic";

export async function GET() {
  // `rail`: the side rails' own, most popular first (owner, 2026-12-08; lib/data.ts railTcgplayerTiles).
  const [tiles, rail] = await Promise.all([tcgplayerTiles().catch((): TcgplayerTile[] => []), railTcgplayerTiles().catch((): TcgplayerTile[] => [])]);
  return Response.json({ tiles, rail }, { headers: { "Cache-Control": "public, s-maxage=21600, stale-while-revalidate=86400" } });
}
