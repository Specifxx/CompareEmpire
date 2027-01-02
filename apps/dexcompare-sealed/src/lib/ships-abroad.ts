// A REGION WITH NO SHOPS OF ITS OWN (owner, 2027-01-02: the four-week Korea test). Korean shops sell Korean-language boxes, which are other
// products than the English ones compared here, and 25 Koreans a month were buying from US stores through the US pages. So /kr shows the US
// stores that post to Korea, at their own US$ prices, and no others.
//
// WHICH STORES: src/data/ships-abroad.json, measured and never assumed. Each store's own checkout was asked what it costs to post one item
// to Seoul, for up to six items from a pack to a case. A store is in the file only if it quoted postage for every one of them.
//
// HOW: each of those stores has a MIRROR (key "<store>-kr", market KR, mirrorOf "<store>"). No store is read twice: the export copies the
// US rows it has just read (mirrorTables). The mirrors are NOT in STORES or SOURCES (lib/stores.ts), so the importer never asks for them
// and "N stores" never counts a store twice; storesInMarket("KR") and STORE_BY_KEY know them, so the region's pages do.
// To end the test: take "KR" out of the file and "kr" out of lib/regions.ts, with a redirect from /kr/* to /us/*.
import raw from "@/data/ships-abroad.json";
import type { StoreConfig } from "./stores";
import type { StoreShipping } from "./shipping-probe";

interface Abroad {
  /** The market whose stores post there. */
  from: string;
  city: string;
  measuredAt: string;
  /** Stores asked. */
  asked: number;
  /** store key → [item price, postage] in cents, both in the store's own currency. */
  stores: Record<string, { points: number[][] }>;
}

export const SHIPS_ABROAD: Readonly<Record<string, Abroad>> = raw;

/** Whether a market is made of another market's stores (its prices are theirs, so it is never one more market in a comparison of markets). */
export const isMirrorMarket = (market: string): boolean => Object.prototype.hasOwnProperty.call(SHIPS_ABROAD, market.toUpperCase());

export const mirrorKey = (store: string, market: string): string => `${store}-${market.toLowerCase()}`;

/** The mirror stores of every such market, from the registry's own entries. A store that has left the registry has no mirror. */
export function mirrorStores(stores: readonly StoreConfig[]): StoreConfig[] {
  return Object.entries(SHIPS_ABROAD).flatMap(([market, a]) =>
    stores.filter((s) => s.market === a.from && a.stores[s.key]).map((s) => ({ ...s, key: mirrorKey(s.key, market), market: market as StoreConfig["market"], mirrorOf: s.key })),
  );
}

/** The mirrors' measured postage, in the shape lib/shipping.ts reads. */
export function mirrorShipping(market: string, currency: string, addressId: string): Record<string, StoreShipping> {
  const a = SHIPS_ABROAD[market];
  if (!a) return {};
  return Object.fromEntries(
    Object.entries(a.stores).map(([key, s]) => [
      mirrorKey(key, market),
      { market: market as StoreShipping["market"], currency, measuredAt: a.measuredAt, points: s.points.map(([subtotalCents, rate]) => ({ subtotalCents, rates: { [addressId]: rate } })) },
    ]),
  );
}

type Row = Record<string, unknown>;
type StatOf = (offers: { store: string; priceCents: number; inStock: boolean; lastSeen: Date }[], now: number, dormant: ReadonlySet<string>) => Row;

/**
 * The tables with every mirror market's rows added: the same listing at the same price under the mirror's key, its product summaries
 * counted from those rows alone, and the store's own read times. Any older mirror rows are replaced. `statOf` is the importer's
 * productStat, passed in so that this file stays free of the database.
 */
export function mirrorTables<T extends { Offer: Row[]; ProductStat: Row[]; StoreStat: Row[] }>(tables: T, stores: readonly StoreConfig[], statOf: StatOf, now: number): T {
  const mirrorOf = new Map(mirrorStores(stores).map((m) => [`${m.mirrorOf}|${m.market}`, m]));
  const own = <R extends Row>(rows: readonly R[]) => rows.filter((r) => !isMirrorMarket(String(r.market)));
  const Offer = own(tables.Offer);
  const ProductStat = own(tables.ProductStat);
  const StoreStat = own(tables.StoreStat);
  for (const market of Object.keys(SHIPS_ABROAD)) {
    const at = (store: unknown) => mirrorOf.get(`${String(store)}|${market}`);
    const storeRows = own(tables.StoreStat).flatMap((r) => (at(r.store) ? [{ ...r, store: at(r.store)!.key, market }] : [])) as Row[];
    const offers = own(tables.Offer).flatMap((r) => (at(r.store) ? [{ ...r, store: at(r.store)!.key, market }] : [])) as Row[];
    const dormant = new Set(storeRows.filter((r) => r.dormant).map((r) => String(r.store)));
    const byProduct = new Map<string, Row[]>();
    for (const o of offers) (byProduct.get(String(o.productId)) ?? byProduct.set(String(o.productId), []).get(String(o.productId))!).push(o);
    Offer.push(...offers);
    StoreStat.push(...storeRows);
    for (const [productId, list] of byProduct) {
      const rows = list.map((o) => ({ store: String(o.store), priceCents: Number(o.priceCents), inStock: !!o.inStock, lastSeen: new Date(o.lastSeen as string | Date) }));
      ProductStat.push({ productId, market, ...statOf(rows, now, dormant) });
    }
  }
  return { ...tables, Offer, ProductStat, StoreStat };
}
