// The hub pages' reads (sets index, release calendar, type pages, the sitemap's store list). Each is ONE scoped, capped query
// (src/lib/db.ts rules 1–2): a GROUP BY that returns one row per set, a type's 48 cheapest open products and 24 sold-out ones
// with their counts, the keys of the stores worth a sitemap URL. Pages call them inside ISR renders (revalidate = 86400), and
// a page that needs one in generateMetadata too wraps it in React cache().
import { cardSelect, OPEN, toCard, type ProductCardData } from "./data";
import { prisma } from "./db";
import { REGION_LIST, type Market } from "./regions";
import { Prisma } from "@prisma/client";
import { ascNullsLast, cardRow, isComparable, isOpen, statsInMarket } from "./public-data/joins";
import { namesPokemon, pokemonOfName, pokemonSqlPattern, type PokemonHub } from "./pokemon-hubs";
import { routeRaw } from "./public-data/route";
import { publicRows } from "./public-data/store";
import { STORE_MIN_LISTED } from "./hub-copy";
import { productInSitemap, setHubIndexed, typeHubIndexed } from "./index-tiers";

export interface SetCount {
  products: number;
  /** Buyable now: a store has it in stock or TCGplayer does (data.ts OPEN). For a set not out yet, these are pre-orders. */
  inStock: number;
}

/**
 * Per set: how many products the market lists and how many are open. One GROUP BY in SQL, one row per set (there are fewer
 * than 80 sets; capped at 150), instead of data.ts setCounts' read of every product row in the market.
 */
export async function setCountsGrouped(market: Market): Promise<Map<string, SetCount>> {
  const fromFiles = () => {
    const acc = new Map<string, { setCode: string; products: number; inStock: number }>();
    const priced = new Set<string>();
    for (const { s, p } of statsInMarket(market)) {
      const code = p.setCode as string | null;
      if (!code) continue;
      const a = acc.get(code) ?? { setCode: code, products: 0, inStock: 0 };
      a.products++;
      if (isOpen(s)) a.inStock++;
      if (s.lowestPriceCents != null) priced.add(code);
      acc.set(code, a);
    }
    // Only sets with a page: one with nothing priced here is a 404 (sets/[set]/page.tsx, owner 2026-11-30), and every reader of this
    // map links the sets it holds (technical SEO audit, 2026-12-21: 166 set URLs linked as 404s, /au/sets/cosmic-eclipse from 370 pages).
    return [...acc.values()].filter((a) => priced.has(a.setCode)).slice(0, 150);
  };
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ setCode: string; products: number; inStock: number }[]>`
    SELECT p."setCode" AS "setCode",
           count(*)::int AS "products",
           (count(*) FILTER (WHERE s."inStockStores" > 0 OR s."marketplaceOpen"))::int AS "inStock"
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market} AND p."setCode" IS NOT NULL
    GROUP BY p."setCode"
    HAVING count(*) FILTER (WHERE s."lowestPriceCents" IS NOT NULL) > 0
    LIMIT 150`);
  return new Map(rows.map((r) => [r.setCode, { products: Number(r.products), inStock: Number(r.inStock) }]));
}

/**
 * A photo per set for the sets index: its booster box, else its Elite Trainer Box, else its most-stocked product. From the committed
 * files only, so it costs no query; empty when they cannot be read, and the page then draws the set's logo or initials.
 */
export function setPhotos(market: Market): Map<string, string> {
  const best = new Map<string, { url: string; rank: number }>();
  try {
    for (const { s, p } of statsInMarket(market)) {
      if (!p.setCode || !p.imageUrl) continue;
      const code = String(p.setCode);
      const kind = SET_PHOTO_TYPES.indexOf(String(p.productType));
      const rank = (kind < 0 ? 0 : 1000 * (SET_PHOTO_TYPES.length - kind)) + Number(s.inStockStores ?? 0);
      if (rank > (best.get(code)?.rank ?? -1)) best.set(code, { url: String(p.imageUrl), rank });
    }
  } catch {
    return new Map();
  }
  return new Map([...best].map(([code, b]) => [code, b.url]));
}
const SET_PHOTO_TYPES = ["Booster Box", "Elite Trainer Box", "Booster Bundle"];

/** The product types the market lists anything of (one row per type): a type page with nothing here is a 404, so nothing links one. */
export async function typeLabelsInMarket(market: Market): Promise<Set<string>> {
  const fromFiles = () => [...new Set(statsInMarket(market).map(({ p }) => String(p.productType)))].map((productType) => ({ productType }));
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ productType: string }[]>`
    SELECT p."productType" FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market}
    GROUP BY 1`);
  return new Set(rows.map((r) => r.productType));
}

/** One row of a type page's index: a strong product of the type with no set (lib/index-tiers.ts). */
export interface TypeIndexRow {
  slug: string;
  name: string;
  inStockStores: number;
  lowestPriceCents: number | null;
}

/** The index's cap: the largest today is ~140 (Canadian collections). */
export const TYPE_INDEX_TAKE = 400;

/**
 * The strong products of a type in the market that belong to no set, by name: the type page lists them under its grids, so a product
 * no set page links is still two clicks from the region home (the indexing round, 2026-10-25). Products in a set are reached from their
 * set page. One scoped read, capped.
 */
export async function typeIndexRows(market: Market, label: string): Promise<TypeIndexRow[]> {
  const fromFiles = () =>
    statsInMarket(market)
      .filter(({ p }) => p.productType === label && p.setCode == null)
      .map(({ s, p }) => ({
        slug: String(p.slug),
        name: String(p.name),
        inStockStores: Number(s.inStockStores),
        listedStores: Number(s.listedStores),
        marketplaceOpen: Boolean(s.marketplaceOpen),
        lowestPriceCents: s.lowestPriceCents == null ? null : Number(s.lowestPriceCents),
      }));
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ slug: string; name: string; inStockStores: number; listedStores: number; marketplaceOpen: boolean; lowestPriceCents: number | null }[]>`
    SELECT p."slug", p."name", s."inStockStores", s."listedStores", s."marketplaceOpen", s."lowestPriceCents"
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market} AND p."productType" = ${label} AND p."setCode" IS NULL
      AND (s."inStockStores" > 0 OR s."marketplaceOpen" OR s."listedStores" >= 2)
    LIMIT 2000`);
  return rows
    .filter((r) => productInSitemap(r, label))
    .sort((a, b) => a.name.localeCompare(b.name))
    .slice(0, TYPE_INDEX_TAKE)
    .map(({ slug, name, inStockStores, lowestPriceCents }) => ({ slug, name, inStockStores, lowestPriceCents }));
}

/**
 * The markets whose copy of a type page is indexable (index-tiers.ts typeHubIndexed: enough open products there), for the page's
 * hreflang set. One GROUP BY, one row per market.
 */
export async function typeIndexedMarkets(label: string): Promise<Market[]> {
  const fromFiles = () => {
    const n = new Map<string, number>();
    for (const { market: m } of REGION_LIST) {
      for (const { s, p } of statsInMarket(m)) if (p.productType === label && isOpen(s)) n.set(m, (n.get(m) ?? 0) + 1);
    }
    return [...n].map(([market, open]) => ({ market, open }));
  };
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ market: string; open: number }[]>`
    SELECT s."market" AS "market", (count(*) FILTER (WHERE s."inStockStores" > 0 OR s."marketplaceOpen"))::int AS "open"
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE p."productType" = ${label}
    GROUP BY 1`);
  return rows.filter((r) => typeHubIndexed(Number(r.open))).map((r) => r.market as Market);
}

/**
 * The markets whose copy of a set page is indexable (index-tiers.ts setHubIndexed: enough comparable products there), for the
 * page's robots tag and hreflang set. One GROUP BY, one row per market.
 */
export async function setIndexedMarkets(setCode: string): Promise<Market[]> {
  const fromFiles = () => {
    const n = new Map<string, number>();
    for (const { market: m } of REGION_LIST) {
      let priced = false;
      for (const { s, p } of statsInMarket(m)) {
        if (p.setCode !== setCode) continue;
        if (s.lowestPriceCents != null) priced = true;
        if (isComparable(s)) n.set(m, (n.get(m) ?? 0) + 1);
      }
      // A copy with nothing priced is a 404 (sets/[set]/page.tsx): never an indexed copy, so never in another copy's hreflang.
      if (!priced) n.delete(m);
    }
    return [...n].map(([market, products]) => ({ market, products }));
  };
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ market: string; products: number }[]>`
    SELECT s."market" AS "market", count(*)::int AS "products"
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE p."setCode" = ${setCode} AND (s."inStockStores" > 0 OR s."marketplaceOpen" OR s."listedStores" >= 2)
    GROUP BY 1
    HAVING COUNT(*) FILTER (WHERE s."lowestPriceCents" IS NOT NULL) > 0`);
  return rows.filter((r) => setHubIndexed(Number(r.products))).map((r) => r.market as Market);
}

/** The type page's grids: the 48 cheapest open products, then the 24 sold-out ones most stores list. */
export const TYPE_OPEN_TAKE = 48;
export const TYPE_SOLD_TAKE = 24;

export interface TypePageData {
  /** Open products, cheapest first (at most TYPE_OPEN_TAKE). */
  open: ProductCardData[];
  /** Sold out everywhere, most-listed first (at most TYPE_SOLD_TAKE). */
  sold: ProductCardData[];
  /** Every open / sold-out product of the type in the market, for "See all N in stock". */
  openCount: number;
  soldCount: number;
  /** US: products only TCGplayer lists (no independent store does). */
  tcgOnly: number;
}

/**
 * A type page's data: at most 72 product rows plus one aggregate. US Collections alone have ~530 open products: the page shows
 * the cheapest 48 and links to the browse page's filtered view for the rest.
 */
export async function typePageData(market: Market, label: string): Promise<TypePageData> {
  const ofType = { market, product: { productType: label } };
  const [open, sold, counts] = await Promise.all([
    prisma.productStat.findMany({
      where: { ...ofType, ...OPEN },
      orderBy: [{ lowestPriceCents: "asc" }, { product: { name: "asc" } }],
      take: TYPE_OPEN_TAKE,
      select: cardSelect,
    }),
    prisma.productStat.findMany({
      where: { ...ofType, inStockStores: 0, marketplaceOpen: false },
      orderBy: [{ listedStores: "desc" }, { product: { name: "asc" } }],
      take: TYPE_SOLD_TAKE,
      select: cardSelect,
    }),
    routeRaw(
      () => {
        const c = { open: 0, sold: 0, tcgOnly: 0 };
        for (const { s, p } of statsInMarket(market)) {
          if (p.productType !== label) continue;
          if (isOpen(s)) c.open++;
          if (s.inStockStores === 0 && s.marketplaceOpen !== true) c.sold++;
          if (s.listedStores === 0) c.tcgOnly++;
        }
        return [c];
      },
      () => prisma.$queryRaw<{ open: number; sold: number; tcgOnly: number }[]>`
      SELECT (count(*) FILTER (WHERE s."inStockStores" > 0 OR s."marketplaceOpen"))::int AS "open",
             (count(*) FILTER (WHERE s."inStockStores" = 0 AND NOT s."marketplaceOpen"))::int AS "sold",
             (count(*) FILTER (WHERE s."listedStores" = 0))::int AS "tcgOnly"
      FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
      WHERE s."market" = ${market} AND p."productType" = ${label}`,
    ),
  ]);
  const c = counts[0];
  return {
    open: open.map(toCard),
    sold: sold.map(toCard),
    openCount: Number(c?.open ?? 0),
    soldCount: Number(c?.sold ?? 0),
    tcgOnly: Number(c?.tcgOnly ?? 0),
  };
}

/**
 * The stores worth a sitemap URL: StoreStat says they list something and are not dormant (hub-copy.ts storeIndexable, the
 * store page's noindex rule). One row: the keys aggregated in SQL (a few KB, bounded by the store registry).
 */
export async function activeStoreKeys(): Promise<string[]> {
  const fromFiles = () => {
    const keys = publicRows("StoreStat")
      .filter((r) => (r.listed as number) >= STORE_MIN_LISTED && r.dormant !== true)
      .map((r) => String(r.store))
      .sort();
    return [{ keys: keys.length ? keys : null }];
  };
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ keys: string[] | null }[]>`
    SELECT array_agg("store" ORDER BY "store") AS "keys" FROM "StoreStat" WHERE "listed" >= ${STORE_MIN_LISTED} AND NOT "dormant"`);
  return rows[0]?.keys ?? [];
}

// ─── Pokémon hubs (lib/pokemon-hubs.ts, DECISIONS.md 2026-11-08) ──────────────────────────────────────────────────────

export interface PokemonPageData {
  /** Open products, cheapest first (at most TYPE_OPEN_TAKE). */
  open: ProductCardData[];
  /** Sold out everywhere, most-listed first (at most TYPE_SOLD_TAKE). */
  sold: ProductCardData[];
  openCount: number;
  /** Every sold-out product that names the Pokémon (the page shows at most TYPE_SOLD_TAKE of them). */
  soldCount: number;
  /** Comparable products (open, or listed by 2+ stores): what decides indexing. */
  comparable: number;
}

type PokemonRaw = ReturnType<typeof cardRow>;
const POKEMON_COLUMNS = Prisma.sql`s."lowestPriceCents", s."inStockStores", s."listedStores", s."marketplaceOpen", s."medianOpenCents", p.slug, p.name, p."productType", p."setCode", p."imageUrl"`;
const rawToCard = (r: PokemonRaw): ProductCardData =>
  toCard({
    lowestPriceCents: r.lowestPriceCents,
    inStockStores: r.inStockStores,
    listedStores: r.listedStores,
    marketplaceOpen: r.marketplaceOpen,
    medianOpenCents: r.medianOpenCents,
    product: { slug: r.slug, name: r.name, productType: r.productType, setCode: r.setCode, imageUrl: r.imageUrl },
  });

/** One Pokémon's products in the market: one scoped read (names matching the Pokémon, capped at 400 rows). */
export async function pokemonPageData(market: Market, hub: PokemonHub): Promise<PokemonPageData> {
  const fromFiles = (): PokemonRaw[] => statsInMarket(market).filter(({ p }) => namesPokemon(hub, String(p.name))).map(cardRow).slice(0, 400);
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<PokemonRaw[]>`
    SELECT ${POKEMON_COLUMNS}
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market} AND p."name" ~* ${pokemonSqlPattern(hub)}
    LIMIT 400`);
  const open = rows.filter((r) => r.inStockStores > 0 || r.marketplaceOpen);
  const sold = rows.filter((r) => r.inStockStores === 0 && !r.marketplaceOpen);
  return {
    open: open.sort((a, b) => ascNullsLast(a.lowestPriceCents, b.lowestPriceCents) || a.name.localeCompare(b.name)).slice(0, TYPE_OPEN_TAKE).map(rawToCard),
    sold: sold.sort((a, b) => b.listedStores - a.listedStores || a.name.localeCompare(b.name)).slice(0, TYPE_SOLD_TAKE).map(rawToCard),
    openCount: open.length,
    soldCount: sold.length,
    comparable: rows.filter((r) => r.inStockStores > 0 || r.marketplaceOpen || r.listedStores >= 2).length,
  };
}

/** Per Pokémon, how many comparable products the market lists (the index page and the sitemap): one read of names only. */
export async function pokemonCounts(market: Market): Promise<Map<string, number>> {
  const fromFiles = () =>
    statsInMarket(market)
      .filter(({ s }) => isComparable(s))
      .map(({ p }) => ({ name: String(p.name) }));
  const rows = await routeRaw(fromFiles, () => prisma.$queryRaw<{ name: string }[]>`
    SELECT p."name" FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market} AND (s."inStockStores" > 0 OR s."marketplaceOpen" OR s."listedStores" >= 2)
    LIMIT 5000`);
  const out = new Map<string, number>();
  for (const { name } of rows) for (const h of pokemonOfName(name)) out.set(h.slug, (out.get(h.slug) ?? 0) + 1);
  return out;
}
