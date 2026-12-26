// This site's price feed for RiftCompare's shared alert service (DECISIONS.md,
// "Price alerts through RiftCompare's shared service", 2026-11-02): served as
// /alert-feed.json (src/app/alert-feed.json/route.ts), from the same live
// snapshot the pages read (products.json and product-stats.json; a file built
// with the release until 2026-12-26). The service fetches it twice a day; its
// format is pinned at the top of RiftCompare's src/lib/sister-alerts/feed.ts.
//
// The price is each product's ProductStat.lowestPriceCents per market: the
// cheapest OPEN offer (stores, and TCGplayer in the US), in that market's own
// currency, never eBay, never converted. `u` carries "{r}", which the service
// replaces with the alert's region ("/us/p/<slug>"). Deals are the site's own
// (the bar of deals.ts isDeal: 3+ stores, 10–50% under their median, above
// the type's floor). Not imported from deals.ts: that module reaches the
// database layer, which the feed does not need; tests/alert-feed.test.ts pins the two equal.
import fs from "node:fs";
import path from "node:path";
import { floorCents, TYPE_BY_LABEL } from "./sealed-title";
import { CASE_OF } from "./case-link";
import { movedIds } from "./culled";
import { SETS, type PokemonSet } from "./sets";
import { inLaunchWindow, isLaunchDay, launchAlertId, LAUNCH_PRODUCTS } from "./launch";

export const ALERT_SITE_KEY = "dex";

interface ProductRow { id: string; slug: string; name: string; productType: string; setCode: string | null }
interface StatRow { productId: string; market: string; lowestPriceCents: number | null; inStockStores: number; listedStores: number; marketplaceOpen: boolean; medianOpenCents: number | null }

export interface AlertFeed {
  v: 1;
  site: string;
  generatedAt: string;
  items: Record<string, { n: string; u: string; p: Record<string, number>; c?: string }>;
  /** Old product id → today's, for a page that joined another product's (lib/culled.ts): alerts set on it carry the old id. */
  moved?: Record<string, string>;
  /** A set came out today or yesterday: RiftCompare's alert job then runs every three hours instead of twice a day. */
  launchDay?: true;
  deals: { n: string; u: string; r: string; p: number; ref?: number; refLabel?: string }[];
}

/** deals.ts isDeal, on the stat row (pinned equal by tests/alert-feed.test.ts). */
export function feedIsDeal(s: Pick<StatRow, "lowestPriceCents" | "medianOpenCents" | "inStockStores" | "market">, productType: string, name: string): boolean {
  const lo = s.lowestPriceCents;
  const med = s.medianOpenCents;
  if (!lo || !med || s.inStockStores < 3) return false;
  if (lo > med * 0.9 || lo < med * 0.5) return false;
  const t = TYPE_BY_LABEL.get(productType);
  return lo >= (t ? floorCents(t.key, s.market, name) : 0);
}

const read = <T,>(dir: string, file: string): T => JSON.parse(fs.readFileSync(path.join(dir, file), "utf8")) as T;

export function buildAlertFeed(dir = path.join(process.cwd(), "data", "public"), now = new Date(), sets: readonly PokemonSet[] = SETS): AlertFeed {
  const products = new Map(read<ProductRow[]>(dir, "products.json").map((p) => [p.id, p]));
  const stats = read<StatRow[]>(dir, "product-stats.json");
  const items: AlertFeed["items"] = {};
  const dealsByMarket = new Map<string, { n: string; u: string; r: string; p: number; ref: number; ratio: number }[]>();
  for (const s of stats) {
    const p = products.get(s.productId);
    if (!p || !s.lowestPriceCents || s.lowestPriceCents <= 0) continue;
    const u = `/{r}/p/${p.slug}`;
    (items[p.id] ??= { n: p.name, u, p: {} }).p[s.market] = s.lowestPriceCents;
    if (s.medianOpenCents && feedIsDeal(s, p.productType, p.name)) {
      const list = dealsByMarket.get(s.market) ?? [];
      list.push({ n: p.name, u: `/${s.market.toLowerCase()}/p/${p.slug}`, r: s.market, p: s.lowestPriceCents, ref: s.medianOpenCents, ratio: s.lowestPriceCents / s.medianOpenCents });
      dealsByMarket.set(s.market, list);
    }
  }
  // Boxes and cases W9 (owner, 2026-12-18): a box, ETB or bundle points at its same-set case (lib/case-link.ts CASE_OF), when the case
  // is itself a priced item here; RiftCompare's alert email then adds one line with the case's own store price. Two cases: the cheaper.
  for (const [id, it] of Object.entries(items)) {
    const p = products.get(id);
    const caseType = p ? CASE_OF[p.productType] : undefined;
    if (!p?.setCode || !caseType) continue;
    const cases = [...products.values()].filter((c) => c.setCode === p.setCode && c.productType === caseType && items[c.id]);
    const low = (c: ProductRow) => Math.min(...Object.values(items[c.id].p));
    const best = cases.sort((a, b) => low(a) - low(b))[0];
    if (best) it.c = best.id;
  }
  // Launch alerts (lib/launch.ts): after the street date only, the cheapest in-stock price of each launching set's Elite Trainer
  // Box and Booster Box, per region. Absent before release, so a pre-order can never fire a launch alert.
  for (const set of sets) {
    if (!inLaunchWindow(set, now)) continue;
    for (const lp of LAUNCH_PRODUCTS) {
      const p: Record<string, number> = {};
      for (const s of stats) {
        const prod = products.get(s.productId);
        if (prod?.setCode !== set.code || prod.productType !== lp.label || !s.lowestPriceCents || s.lowestPriceCents <= 0 || s.inStockStores < 1) continue;
        if (!p[s.market] || s.lowestPriceCents < p[s.market]) p[s.market] = s.lowestPriceCents;
      }
      if (Object.keys(p).length) items[launchAlertId(set.code, lp.key)] = { n: `${set.name} ${lp.label} (in stock after release)`, u: `/{r}/preorders/${set.slug}`, p };
    }
  }
  const deals: AlertFeed["deals"] = [];
  for (const list of dealsByMarket.values()) {
    for (const d of list.sort((a, b) => a.ratio - b.ratio).slice(0, 3)) deals.push({ n: d.n, u: d.u, r: d.r, p: d.p, ref: d.ref, refLabel: "store median" });
  }
  const moved = movedIds(products.values(), dir);
  return { v: 1, site: ALERT_SITE_KEY, generatedAt: now.toISOString(), items, ...(Object.keys(moved).length ? { moved } : {}), ...(isLaunchDay(sets, now) ? { launchDay: true as const } : {}), deals };
}
