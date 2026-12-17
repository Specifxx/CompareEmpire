// What the merch hub's pages read from disk (server only): the daily merch pass's eBay rows (data/public/merch-ebay.json, written by
// scripts/merch-ebay.ts in the eBay import) and the 28-day buy clicks that reorder the hub (data/demand.json). Amazon is
// lib/merch-amazon.ts, read only by the item page.
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { MERCH_EBAY_MAX_AGE_H, merchProductKey, type MerchEbayFile, type MerchEbayRow } from "./merch";
import { REGIONS, type Region } from "./regions";

export const MERCH_EBAY_FILE = path.join("data", "public", "merch-ebay.json");

const read = <T,>(f: string): T | null => {
  try {
    const p = path.join(process.cwd(), f);
    return existsSync(p) ? (JSON.parse(readFileSync(p, "utf8")) as T) : null;
  } catch {
    return null;
  }
};

let ebay: { file: MerchEbayFile | null } | null = null;
let clicks: Record<string, [number, number]> | null = null;

export interface MerchEbay {
  at: string;
  rows: MerchEbayRow[];
}

/** The item's eBay rows in the region while under MERCH_EBAY_MAX_AGE_H hours old, else null (the page shows the tagged search). */
export function merchEbayFor(slug: string, region: Region, now = Date.now()): MerchEbay | null {
  ebay ??= { file: read<MerchEbayFile>(MERCH_EBAY_FILE) };
  const e = ebay.file?.items?.[slug]?.[REGIONS[region].market];
  if (!e?.rows?.length || !Number.isFinite(Date.parse(e.at)) || now - Date.parse(e.at) > MERCH_EBAY_MAX_AGE_H * 3600_000) return null;
  return e;
}

/** Buy clicks on an item over 28 days (Amazon, eBay and TCGplayer together: every merch link names the item). */
export function merchClicks(slug: string): number {
  clicks ??= read<{ clicks?: Record<string, [number, number]> }>(path.join("data", "demand.json"))?.clicks ?? {};
  return clicks[merchProductKey(slug)]?.[0] ?? 0;
}
