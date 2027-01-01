// The products the home page's leaderboard test draws (components/Leaderboard.tsx): TCGplayer's ad pool and the visitor's own eBay's sealed
// listings, both as the daily import left them, each asked for once a page load. Browser only.
import { acceptResponse, listingsUrl, type AcceptedItem } from "./ebay-context";
import type { TcgplayerTile } from "./data";
import type { Region } from "./regions";

let pool: Promise<TcgplayerTile[]> | null = null;
export function loadPool(): Promise<TcgplayerTile[]> {
  pool ??= fetch("/api/ad-tiles")
    .then((r) => (r.ok ? r.json() : null))
    .then((j: { pool?: TcgplayerTile[]; rail?: TcgplayerTile[]; cases?: TcgplayerTile[] } | null) => [...(j?.pool?.length ? j.pool : j?.rail ?? []), ...(j?.cases ?? [])].filter((t) => t.imageUrl && t.url))
    .catch(() => []);
  return pool;
}

/** The visitor's own eBay's sealed listings, as already imported: our CDN-held route, never eBay itself. */
const listings = new Map<Region, Promise<AcceptedItem[]>>();
export function loadListings(region: Region): Promise<AcceptedItem[]> {
  let p = listings.get(region);
  if (!p) {
    p = fetch(listingsUrl(region, "sealed"), { headers: { Accept: "application/json" } })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => acceptResponse(body, Date.now(), 3)?.items ?? [])
      .catch(() => []);
    listings.set(region, p);
  }
  return p;
}
/** A listing's title as a slug that starts with its set, so the sets a visitor opened can lead ("Pokemon TCG: Delta Reign ETB" → "delta-reign-etb"). */
export function titleSlug(title: string): string {
  return title
    .normalize("NFD")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^(?:-|pokemon|pok-mon|tcg|trading|card|game|the|new|sealed|english|mega-evolution|scarlet-violet|sv\d{0,2}|me\d{0,2})+(?=-)-*/, "")
    .replace(/^-|-$/g, "");
}
