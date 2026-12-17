// The merch item page's Amazon row (server only): the item's ASIN in the region (data/amazon/merch-<region>.json, found by the daily
// import's merch phase in scripts/amazon-asins.ts; ASINs may be stored) and, only while under 24 hours old, the price this build
// fetched from the Creators API (data/amazon-live/merch-<region>.json, git-ignored; scripts/fetch-amazon-prices.ts). Read ONLY by
// the item page (tests/merch.test.ts): never a tile, the quick view, a sort, the hub's order, a feed, metadata or JSON-LD.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { amazonFor, amazonVendedUrl, isAsin } from "./amazon";
import { AMAZON_CLOCK, type AmazonLive, type AsinFile, type LiveFile } from "./amazon-live";
import { money } from "./format";
import { REGIONS } from "./regions";
import type { Region } from "./regions";

export const merchAsinFile = (r: Region) => path.join(process.cwd(), "data", "amazon", `merch-${r}.json`);
export const merchLiveFile = (r: Region) => path.join(process.cwd(), "data", "amazon-live", `merch-${r}.json`);
/** The regions whose own Amazon store the API prices (NZ and SG link to another country's Amazon as a search). */
export const MERCH_AMAZON_API_REGIONS: readonly Region[] = ["au", "us", "uk", "ca", "eu"];

const cache = new Map<Region, { asins: AsinFile; live: LiveFile | null }>();
function files(r: Region) {
  let c = cache.get(r);
  if (!c) {
    const read = <T,>(f: string): T | null => {
      try {
        return existsSync(f) ? (JSON.parse(readFileSync(f, "utf8")) as T) : null;
      } catch {
        return null;
      }
    };
    c = { asins: read<AsinFile>(merchAsinFile(r)) ?? {}, live: read<LiveFile>(merchLiveFile(r)) };
    cache.set(r, c);
  }
  return c;
}

const fresh = (at: string | undefined, now: number) => !!at && Number.isFinite(Date.parse(at)) && now - Date.parse(at) < 24 * 3600_000 && Date.parse(at) <= now + 60_000;

/** The item's Amazon in the region: its own listing (tagged /dp/ link) and this build's price while fresh, or null without an ASIN. */
export function merchAmazonFor(slug: string, region: Region, now = Date.now()): AmazonLive | null {
  const a = amazonFor(region);
  if (!a || !MERCH_AMAZON_API_REGIONS.includes(region)) return null;
  const { asins, live } = files(region);
  const asin = asins[slug]?.asin;
  if (!isAsin(asin)) return null;
  const u = new URL(`https://${a.host}/dp/${asin}`);
  u.searchParams.set("tag", a.tag);
  u.searchParams.set("ascsubtag", `dex-${region}-merch-amazon`);
  const l = live && fresh(live.fetchedAt, now) ? live.prices[slug] : undefined;
  if (!l || l.asin !== asin) return { asin, url: u.toString() };
  return { asin, url: amazonVendedUrl(region, asin, l.u) ?? u.toString(), cents: l.cents, at: live!.fetchedAt, ...(l.off ? { off: l.off } : {}), ...(l.deal ? { deal: l.deal } : {}), ...(l.until ? { until: l.until } : {}) };
}

/** The item page's AmazonPrice cell: Amazon's price with its time and clock, or null without a fresh price. */
export function merchAmazonCell(live: AmazonLive | null, region: Region) {
  const clock = AMAZON_CLOCK[region];
  return live?.cents && live.at && clock ? { price: money(live.cents, REGIONS[region].market), at: live.at, timeZone: clock.timeZone, zoneLabel: clock.label, off: live.off, deal: live.deal, until: live.until } : null;
}
