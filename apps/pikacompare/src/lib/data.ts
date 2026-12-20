// PikaCompare's whole catalogue, built ONCE at build time from DexCompare's published files.
//
// WHERE THE DATA COMES FROM. apps/dexcompare-sealed/data/public (products, offers, product stats, eBay listings, the store read
// times), apps/dexcompare-sealed/data/amazon (ASINs), data/demand.json (what Dex's visitors open and click), src/data/stores.json
// (store names) and src/lib/sets.ts (set names and release dates). PikaCompare reads no store, calls no API and holds no key: it
// is a different front door onto the same daily read, and says so in its footer. PIKA_DEX_DIR overrides the folder (tests).
//
// WHAT IT KEEPS. English sealed product a family would give: no Japanese product, no cases, nothing from a set that is not out yet.
// An offer counts only when it is in stock and its store was read in the last 72 hours (Dex's OFFER_STALE_H). Prices are each
// region's own stores' prices, never converted.
import fs from "node:fs";
import path from "node:path";
import { REGION_LIST, REGIONS, type Market, type Region } from "./regions";
import type { Kind } from "./kinds";
export { KIND_LABEL, type Kind } from "./kinds";

export const OFFER_STALE_MS = 72 * 3600_000;
export const MIN_STORES = 4;
export const MIN_POPULARITY = 20;
/** An eBay listing older than this at build is not shown (the page then lives until the next daily build). */
export const EBAY_MAX_AGE_MS = 30 * 3600_000;

export interface StoreOffer {
  store: string;
  storeName: string;
  url: string;
  cents: number;
}

export interface EbayPick {
  url: string; // Dex's listing link, NOT yet retagged (links.ts retagListing at render, per placement)
  cents: number; // item price
  shipCents: number | null; // null: postage not stated
  title: string;
  image: string | null;
  fetchedAt: string;
}

export interface RegionView {
  offers: StoreOffer[]; // in stock, one per store, cheapest first
  cheapest: number | null;
  median: number | null; // Dex's median in-stock store price in this region
  ebay: EbayPick[]; // the product's own new listings on this region's eBay, cheapest total first
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  type: string;
  kind: Kind;
  setCode: string;
  setName: string | null;
  releaseDate: string | null;
  image: string | null;
  popularity: number;
  tcg: { url: string; cents: number } | null; // TCGplayer's in-stock US offer (US$)
  asins: Partial<Record<Region, string>>;
  regions: Partial<Record<Region, RegionView>>;
}

export interface Catalogue {
  products: Product[];
  bySlug: Map<string, Product>;
  generatedAt: string;
  storeCount: number;
}

interface RawProduct { id: string; slug: string; name: string; productType: string; setCode: string; imageUrl: string | null }
interface RawOffer { productId: string; store: string; market: string; title: string; url: string; priceCents: number; inStock: boolean }
interface RawStat { productId: string; market: string; medianOpenCents: number | null }
interface RawEbay { feed: string; title: string; imageUrl: string | null; priceValue: string; currency: string; shipValue: string | null; shipFree: boolean; condition: string | null; url: string; fetchedAt: string }

export function dexDir(): string {
  return process.env.PIKA_DEX_DIR || path.resolve(process.cwd(), "../dexcompare-sealed");
}

function readJson<T>(rel: string, fallback?: T): T {
  const file = path.join(dexDir(), rel);
  if (!fs.existsSync(file) && fallback !== undefined) return fallback;
  return JSON.parse(fs.readFileSync(file, "utf8")) as T;
}

/** Set names and release dates from Dex's hand-written list (one JSON object per line in src/lib/sets.ts). */
export function readSets(): Map<string, { name: string; releaseDate: string }> {
  const out = new Map<string, { name: string; releaseDate: string }>();
  const file = path.join(dexDir(), "src/lib/sets.ts");
  if (!fs.existsSync(file)) return out;
  for (const m of fs.readFileSync(file, "utf8").matchAll(/\{"code":"([^"]+)","name":"([^"]+)"[^}]*?"releaseDate":"(\d{4}-\d{2}-\d{2})"/g)) {
    out.set(m[1], { name: m[2], releaseDate: m[3] });
  }
  return out;
}

/** The product's kind, or null when it is not a family gift (cases, Japanese product, displays, lots). */
export function kindOf(type: string, name: string): Kind | null {
  const n = name.toLowerCase();
  if (/japanese/i.test(type) || /\bjapanese\b|\bkorean\b|\bchinese\b/.test(n)) return null;
  if (/\bcase\b/i.test(type) || /\bcase\b|\bdisplay\b|\blot\b|\bbundle of\b|\bset of \d|\bx\s?\d+\b|\(\d+\)/.test(n)) return null;
  switch (type) {
    case "Tin":
      return /\bmini\b/.test(n) ? "mini-tin" : "tin";
    case "Blister":
    case "Sleeved Booster":
    case "Booster Pack":
      return "pack";
    case "Collection":
      return /\bbattle academy\b/.test(n) ? "deck" : "collection";
    case "Ultra-Premium Collection":
      return "premium";
    case "Elite Trainer Box":
    case "Pokémon Center Elite Trainer Box":
      return "etb";
    case "Booster Bundle":
      return "bundle";
    case "Booster Box":
      return "box";
    case "Deck":
      return "deck";
    case "Build & Battle Box":
    case "Build & Battle Stadium":
      return "build-battle";
    default:
      return null;
  }
}

export const EBAY_MIN_SHARE = 0.8;
export const EBAY_MAX_SHARE = 2;
export const EBAY_ODD_TITLE =
  /\b(?:configuration|half|empty|display only|no packs|opened|open box|damaged|dented|torn|resealed|repack\w*|mystery|lot|bundle of|x\s?\d+|\d+\s?x\b|case|japanese|korean|chinese|proxy|custom|replica|art only|code cards?)\b/i;

const NEW_CONDITION = /^(new|brand new|neu|neuf|nuovo|nuevo|nieuw|sigillato)/i;

function centsOf(v: string | null | undefined): number | null {
  if (v == null || v === "") return null;
  const n = Math.round(Number(v) * 100);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function median(xs: number[]): number | null {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : Math.round((s[m - 1] + s[m]) / 2);
}

let cached: Catalogue | null = null;

export function catalogue(now: number = Date.now()): Catalogue {
  if (cached) return cached;
  cached = buildCatalogue(now);
  return cached;
}

export function buildCatalogue(now: number = Date.now()): Catalogue {
  const products = readJson<RawProduct[]>("data/public/products.json");
  const offers = readJson<RawOffer[]>("data/public/offers.json");
  const stats = readJson<RawStat[]>("data/public/product-stats.json", []);
  const ebay = readJson<RawEbay[]>("data/public/ebay-listings.json", []);
  const meta = readJson<{ generatedAt: string; seen?: Record<string, string> }>("data/public/meta.json");
  const culled = readJson<Record<string, string>>("data/public/culled.json", {});
  const demand = readJson<{ views?: Record<string, number[]>; clicks?: Record<string, number[]> }>("data/demand.json", {});
  const storeRows = readJson<{ key: string; name: string }[]>("src/data/stores.json", []);
  const sets = readSets();
  const today = new Date(now).toISOString().slice(0, 10);

  const storeName = new Map(storeRows.map((s) => [s.key, s.name]));
  storeName.set("tcgplayer", "TCGplayer");
  const seen = meta.seen ?? {};
  const fresh = (store: string) => {
    const t = Date.parse(seen[store] ?? "");
    return Number.isFinite(t) ? now - t <= OFFER_STALE_MS : false;
  };

  const asins: Partial<Record<Region, Record<string, { asin: string | null }>>> = {};
  for (const r of REGION_LIST) asins[r] = readJson<Record<string, { asin: string | null }>>(`data/amazon/asins-${r}.json`, {});

  // Popularity: Dex's product-page views (28 days, every region) and buy clicks, by slug.
  const pop = new Map<string, number>();
  for (const [p, v] of Object.entries(demand.views ?? {})) {
    const m = /^\/[a-z]{2}\/p\/([^/?#]+)$/.exec(p);
    if (m) pop.set(m[1], (pop.get(m[1]) ?? 0) + (v?.[0] ?? 0));
  }
  for (const [slug, v] of Object.entries(demand.clicks ?? {})) pop.set(slug, (pop.get(slug) ?? 0) + 20 * (v?.[0] ?? 0));

  const offersBy = new Map<string, RawOffer[]>();
  for (const o of offers) {
    const list = offersBy.get(o.productId);
    if (list) list.push(o);
    else offersBy.set(o.productId, [o]);
  }
  const statBy = new Map<string, number | null>();
  for (const s of stats) statBy.set(`${s.productId}|${s.market}`, s.medianOpenCents ?? null);
  const ebayBy = new Map<string, RawEbay[]>();
  for (const e of ebay) {
    const m = /^(EBAY_[A-Z]{2})\|item:(.+)$/.exec(e.feed);
    if (!m) continue;
    const k = `${m[2]}|${m[1]}`;
    const list = ebayBy.get(k);
    if (list) list.push(e);
    else ebayBy.set(k, [e]);
  }

  const out: Product[] = [];
  const storesUsed = new Set<string>();
  for (const p of products) {
    if (culled[p.slug]) continue;
    const kind = kindOf(p.productType, p.name);
    if (!kind) continue;
    const set = sets.get(p.setCode) ?? null;
    if (set && set.releaseDate > today) continue; // a present has to arrive: nothing from an unreleased set
    const all = (offersBy.get(p.id) ?? []).filter((o) => o.inStock && o.priceCents > 0 && fresh(o.store));
    let tcg: Product["tcg"] = null;
    const regions: Product["regions"] = {};
    for (const r of REGION_LIST) {
      const market: Market = REGIONS[r].market;
      const byStore = new Map<string, StoreOffer>();
      for (const o of all) {
        if (o.market !== market) continue;
        if (o.store === "tcgplayer") {
          if (!tcg || o.priceCents < tcg.cents) tcg = { url: o.url, cents: o.priceCents };
          continue; // TCGplayer is a paid row of its own, never a store row
        }
        const prev = byStore.get(o.store);
        if (!prev || o.priceCents < prev.cents) byStore.set(o.store, { store: o.store, storeName: storeName.get(o.store) ?? o.store, url: o.url, cents: o.priceCents });
      }
      const list = [...byStore.values()].sort((a, b) => a.cents - b.cents);
      const cheapest = list[0]?.cents ?? null;
      const ref = cheapest ?? (r === "us" ? tcg?.cents ?? null : null);
      const picks: EbayPick[] = [];
      for (const e of ebayBy.get(`${p.id}|${REGIONS[r].ebayFeed}`) ?? []) {
        const cents = centsOf(e.priceValue);
        if (cents == null || e.currency !== REGIONS[r].currency || !NEW_CONDITION.test(e.condition ?? "")) continue;
        const age = now - Date.parse(e.fetchedAt);
        if (!(age >= -3600_000 && age <= EBAY_MAX_AGE_MS)) continue;
        const ship = e.shipFree ? 0 : centsOf(e.shipValue);
        const total = cents + (ship ?? 0);
        // Stricter than the collector sites on purpose: a gift-giver cannot judge an odd listing. No reference price, no listing;
        // a total under 80% or over 200% of the cheapest store is left out, and so is any title that hints at a part or a variant.
        if (ref == null || total < ref * EBAY_MIN_SHARE || total > ref * EBAY_MAX_SHARE) continue;
        if (EBAY_ODD_TITLE.test(e.title)) continue;
        picks.push({ url: e.url, cents, shipCents: ship, title: e.title, image: e.imageUrl, fetchedAt: e.fetchedAt });
      }
      picks.sort((a, b) => a.cents + (a.shipCents ?? 0) - (b.cents + (b.shipCents ?? 0)));
      if (!list.length && !picks.length) continue;
      for (const o of list) storesUsed.add(o.store);
      regions[r] = { offers: list, cheapest, median: statBy.get(`${p.id}|${market}`) ?? median(list.map((o) => o.cents)), ebay: picks.slice(0, 6) };
    }
    // Small on purpose: a product gets a page when 4+ stores in one region have it in stock, or Dex's shoppers clearly want it.
    const maxStores = Math.max(0, ...Object.values(regions).map((v) => v?.offers.length ?? 0));
    const popularity = pop.get(p.slug) ?? 0;
    if (maxStores < MIN_STORES && !(popularity >= MIN_POPULARITY && maxStores >= 1)) continue;
    const a: Product["asins"] = {};
    for (const r of REGION_LIST) {
      const v = asins[r]?.[p.slug]?.asin;
      if (v) a[r] = v;
    }
    out.push({
      id: p.id,
      slug: p.slug,
      name: p.name,
      type: p.productType,
      kind,
      setCode: p.setCode,
      setName: set?.name ?? null,
      releaseDate: set?.releaseDate ?? null,
      image: p.imageUrl,
      popularity,
      tcg,
      asins: a,
      regions,
    });
  }
  out.sort((a, b) => b.popularity - a.popularity || a.name.localeCompare(b.name));
  return { products: out, bySlug: new Map(out.map((p) => [p.slug, p])), generatedAt: meta.generatedAt, storeCount: storesUsed.size };
}

/** "Our estimate" for an eBay search row: just under the region's cheapest in-stock store (network rule, labelled Estimate). */
export function ebayEstimate(v: RegionView | undefined): number | null {
  if (!v?.cheapest) return null;
  return Math.floor(v.cheapest * 0.975);
}
