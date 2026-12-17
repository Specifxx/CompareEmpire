// The merch hub's Amazon (owner, 2026-12-17; lib/merch.ts): two phases run by the existing Amazon scripts, out of their existing
// allowances, after the sealed products have had theirs.
//   asins:  scripts/amazon-asins.ts calls merchAsins(region, leftover) in the daily import: up to MERCH_AMAZON_SEARCHES searchItems a
//           region, never-searched items first, then misses older than 7 days. A result counts only when merchTitleMatches reads its
//           title as the item. data/amazon/merch-<region>.json (ASINs and misses; prices never).
//   prices: scripts/fetch-amazon-prices.ts calls merchPrices(region, leftover) in every build: getItems for the known ASINs, at most
//           MERCH_AMAZON_BUILD_CALLS calls, into the git-ignored data/amazon-live/merch-<region>.json, kept 24 hours.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MERCH_ITEMS, MERCH_ITEM_BY_SLUG } from "../src/content/merch";
import { amazonFor } from "../src/lib/amazon";
import { AmazonRefused, credentialsFor, creatorsClient, MARKETS, pickListing, PRICE_RESOURCES } from "../src/lib/amazon-creators";
import type { AsinFile, LiveFile } from "../src/lib/amazon-live";
import { MERCH_AMAZON_BUILD_CALLS, MERCH_AMAZON_SEARCHES, merchTitleMatches } from "../src/lib/merch";
import { merchAsinFile, merchLiveFile } from "../src/lib/merch-amazon";
import type { Region } from "../src/lib/regions";

export const MERCH_MISS_RECHECK_DAYS = 7;

/** The items to search today, in order: never searched, then misses older than MERCH_MISS_RECHECK_DAYS. */
export function merchSearchTodo(known: AsinFile, today: string): string[] {
  const fresh = MERCH_ITEMS.filter((i) => !known[i.slug]).map((i) => i.slug);
  const misses = MERCH_ITEMS.filter((i) => known[i.slug] && !known[i.slug].asin && (Date.parse(today) - Date.parse(known[i.slug].checked)) / 864e5 >= MERCH_MISS_RECHECK_DAYS)
    .sort((a, b) => known[a.slug].checked.localeCompare(known[b.slug].checked))
    .map((i) => i.slug);
  return [...fresh, ...misses];
}

export async function merchAsins(r: Region, leftover: number): Promise<{ calls: number; found: number }> {
  const store = amazonFor(r);
  const creds = credentialsFor(r);
  const budget = Math.min(MERCH_AMAZON_SEARCHES, Math.max(0, leftover));
  if (!store || !MARKETS[r] || !creds || !budget) return { calls: 0, found: 0 };
  const FILE = merchAsinFile(r);
  const today = new Date().toISOString().slice(0, 10);
  const known: AsinFile = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : {};
  const todo = merchSearchTodo(known, today);
  if (!todo.length) return { calls: 0, found: 0 };
  const api = await creatorsClient(r, store.tag, creds);
  let calls = 0, found = 0;
  for (const slug of todo) {
    if (calls >= budget) break;
    const item = MERCH_ITEM_BY_SLUG.get(slug)!;
    try {
      calls++;
      const items = await api.call("searchItems", { keywords: item.q, resources: ["itemInfo.title"], itemCount: 10 });
      const hit = items.find((it) => merchTitleMatches(item, it.itemInfo?.title?.displayValue ?? ""));
      known[slug] = { asin: hit?.asin ?? null, checked: today };
      if (hit) found++;
    } catch (e) {
      console.log(`Amazon merch ASINs ${r}: stopped at ${slug}: ${(e as Error).message}`);
      if (e instanceof AmazonRefused) break;
    }
  }
  const live = new Set(MERCH_ITEMS.map((i) => i.slug));
  const out = Object.fromEntries(Object.entries(known).filter(([k]) => live.has(k)).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(out, null, 0).replace(/},"/g, '},\n"') + "\n");
  console.log(`Amazon merch ASINs ${r}: ${calls} searched, ${found} found, ${Object.values(out).filter((e) => e.asin).length} known.`);
  return { calls, found };
}

export async function merchPrices(r: Region, leftover: number): Promise<number> {
  const store = amazonFor(r);
  const market = MARKETS[r];
  const creds = credentialsFor(r);
  const cap = Math.min(MERCH_AMAZON_BUILD_CALLS, Math.max(0, leftover));
  if (!store || !market || !creds || !cap || !existsSync(merchAsinFile(r))) return 0;
  const known = JSON.parse(readFileSync(merchAsinFile(r), "utf8")) as AsinFile;
  const todo = MERCH_ITEMS.filter((i) => known[i.slug]?.asin).slice(0, cap * 10);
  if (!todo.length) return 0;
  const api = await creatorsClient(r, store.tag, creds);
  const fetchedAt = new Date().toISOString();
  const prices: LiveFile["prices"] = {};
  for (let i = 0; i < todo.length; i += 10) {
    const batch = todo.slice(i, i + 10);
    let items;
    try {
      items = await api.call("getItems", { itemIds: [...new Set(batch.map((x) => known[x.slug].asin!))], itemIdType: "ASIN", resources: PRICE_RESOURCES });
    } catch (e) {
      console.log(`Amazon merch prices ${r}: ${(e as Error).message}`);
      if (e instanceof AmazonRefused) break;
      continue;
    }
    for (const x of batch) {
      const asin = known[x.slug].asin!;
      const it = items.find((it) => it.asin === asin);
      // The title must still read as the item (Amazon reuses ASIN pages), and the price must be a new, in-stock listing.
      if (!it || !merchTitleMatches(x, it.itemInfo?.title?.displayValue ?? "")) continue;
      const pick = pickListing(it, market.currency);
      if (!pick) continue;
      prices[x.slug] = { asin, ...(it.detailPageURL ? { u: it.detailPageURL } : {}), cents: Math.round(pick.amount * 100), ...(pick.off ? { off: pick.off } : {}), ...(pick.deal ? { deal: pick.deal } : {}), ...(pick.until ? { until: pick.until } : {}) };
    }
  }
  if (Object.keys(prices).length) {
    mkdirSync(path.dirname(merchLiveFile(r)), { recursive: true });
    writeFileSync(merchLiveFile(r), JSON.stringify({ fetchedAt, prices } satisfies LiveFile) + "\n");
  }
  console.log(`Amazon merch prices ${r}: ${Object.keys(prices).length} of ${todo.length} priced in ${api.calls()} calls.`);
  return api.calls();
}
