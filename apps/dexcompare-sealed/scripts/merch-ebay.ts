// The merch hub's daily eBay pass (owner, 2026-12-17; lib/merch.ts): one Browse search per merch item on eBay US, out of Dex's
// EXISTING daily cap (the same EbayCallDay counter and EBAY_DAILY_CAP as scripts/ebay-import.ts; never on top of it), at most
// MERCH_EBAY_CALLS a day, once a day (a run within 20 hours of the last does nothing). A listing is kept only through baseItem (Buy
// It Now, a US seller, postage stated, never converted) and merchEbayRow (the title is the item, new, over its floor), cheapest three
// by price + postage. Writes data/public/merch-ebay.json, which the eBay import's export and publish steps commit.
// Run by dexcompare-ebay-import.yml after "Load the database", before the import, so the import sizes itself on what is left.
//   npx tsx scripts/merch-ebay.ts [--force]
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { MERCH_ITEMS } from "../src/content/merch";
import { prisma } from "../src/lib/db";
import { createTokenManager, keysPresent, realDeps, searchOnce, type EbayEnv } from "../src/lib/ebay-api";
import { MAX_DAILY_CAP } from "../src/lib/ebay-import";
import { baseItem } from "../src/lib/ebay-normalise";
import { budgetDay, prismaImportDb } from "../src/lib/ebay-store";
import { MERCH_EBAY_CALLS, MERCH_EBAY_REGION, merchEbayQuery, merchEbayRow, orderMerch, pickMerchRows, type MerchEbayFile } from "../src/lib/merch";
import { REGIONS } from "../src/lib/regions";

const FILE = path.join(process.cwd(), "data", "public", "merch-ebay.json");
export const MERCH_EBAY_GAP_H = 20;

async function main() {
  const force = process.argv.includes("--force");
  if (!keysPresent(process.env as EbayEnv)) return console.log("Merch eBay: no eBay keys, skipped.");
  const prev: MerchEbayFile = existsSync(FILE) ? JSON.parse(readFileSync(FILE, "utf8")) : { at: "", items: {} };
  if (!force && prev.at && Date.now() - Date.parse(prev.at) < MERCH_EBAY_GAP_H * 3600_000) return console.log(`Merch eBay: last run ${prev.at}, under ${MERCH_EBAY_GAP_H} hours ago; skipped.`);
  const asked = Number(process.env.EBAY_DAILY_CAP);
  const cap = Number.isFinite(asked) && asked > 0 ? Math.min(MAX_DAILY_CAP, Math.floor(asked)) : 0;
  if (!cap) return console.log("Merch eBay: no EBAY_DAILY_CAP, skipped.");
  const db = prismaImportDb(prisma);
  await db.ensureTables();
  const day = budgetDay(Date.now());
  const deps = realDeps();
  const tokens = createTokenManager(deps);
  const market = REGIONS[MERCH_EBAY_REGION].market;
  const reserve = async () => (await db.reserve(day, 1, cap)) != null;
  const items = orderMerch(MERCH_ITEMS);
  const out: MerchEbayFile = { at: new Date().toISOString(), items: { ...prev.items } };
  let calls = 0, kept = 0, stopped = "";
  for (const item of items) {
    if (calls >= MERCH_EBAY_CALLS) break;
    if (!(await reserve())) {
      stopped = "today's eBay cap is reached";
      break;
    }
    calls++;
    try {
      const raw = await searchOnce(deps, tokens, { q: merchEbayQuery(item).slice(0, 100), marketplace: "EBAY_US", limit: 50, minPrice: item.floorUsd, ref: "dex-us-merch-ebay" }, async () => {
        if (calls >= MERCH_EBAY_CALLS || !(await reserve())) return false;
        calls++;
        return true;
      });
      const now = Date.now();
      const rows = pickMerchRows(raw.flatMap((r) => {
          const l = baseItem(r, "EBAY_US", now, "item");
          const row = l && merchEbayRow(item, l);
          return row ? [row] : [];
        }));
      if (rows.length) {
        out.items[item.slug] = { ...(out.items[item.slug] ?? {}), [market]: { at: new Date(now).toISOString(), rows } };
        kept++;
      } else if (out.items[item.slug]) delete out.items[item.slug][market];
    } catch (e) {
      console.log(`Merch eBay: ${item.slug} failed (${(e as Error).message}).`);
      if (/429|rate/i.test((e as Error).message)) {
        stopped = "eBay rate limit";
        break;
      }
    }
  }
  // Items gone from the catalogue drop out.
  const live = new Set(MERCH_ITEMS.map((i) => i.slug));
  out.items = Object.fromEntries(Object.entries(out.items).filter(([k, v]) => live.has(k) && Object.keys(v).length).sort(([a], [b]) => a.localeCompare(b)));
  mkdirSync(path.dirname(FILE), { recursive: true });
  writeFileSync(FILE, JSON.stringify(out) + "\n");
  console.log(`Merch eBay: ${calls} calls, ${kept} of ${items.length} items have rows${stopped ? `; stopped: ${stopped}` : ""}.`);
}

main()
  .catch((e) => console.log(`::warning::Merch eBay pass failed (${(e as Error).message}); the eBay import goes on.`))
  .finally(() => prisma.$disconnect().catch(() => {}));
