// The live numbers in the guides: small, scoped reads of the region's current ProductStat rows, made once per ISR render (the
// guide pages revalidate daily and after each import). Every read is one market, selects only what a card shows and is capped:
// a guide reads at most about 40 rows (about 20 KB) per render (src/lib/db.ts rules 1–2). No unstable_cache: the page is the cache.
//
// Sources, and nothing else: the existing loaders (calendarProducts, productsBySet, lastCheckedAt), typeSummary below (one GROUP BY,
// at most 16 rows) and, for the booster-box guide only, one query for the pack types of three sets.
import { setCountsGrouped, typeLabelsInMarket } from "@/lib/hub-data";
import { calendarProducts, CALENDAR_TYPES, productsByType, cardSelect, lastCheckedAt, OPEN, productPage, productsBySet, sortCards, toCard, type OfferView, type ProductCardData } from "@/lib/data";
import { cardOpen } from "@/lib/compact";
import { prisma } from "@/lib/db";
import { isOpen, statsInMarket } from "@/lib/public-data/joins";
import { routeRaw } from "@/lib/public-data/route";
import type { Market, RegionInfo } from "@/lib/regions";
import { packsFor, packsForLabel, perPackCents } from "@/lib/packs";
import { usMsrpCents } from "@/lib/rrp";
import { dealsInMarket, newlyTracked, productCountsBySets, setsAround } from "@/lib/deals";
import { SET_BY_CODE, SETS } from "@/lib/sets";
import { CARDS_HUB } from "@/lib/card-prices";
import { readSets } from "@/lib/card-prices-data";
import { chaseFor, groupOfSet, readChase, type ChaseCard } from "@/lib/chase-cards";
import { blackFridayCheck, type BfCheck } from "@/lib/black-friday-check";
import { readPriceHistory, typicalPrice } from "@/lib/price-history";
import { cheapestStoreOffer } from "@/lib/preorder-copy";
import type { GuideSlug } from "./index";
import { buildBattleSets, isReleased, newestReleased, upcomingSets } from "./facts";
import { namedSlugs, rankedPlan, type RankedKind } from "./ranked";

/** One product type's open listings in a market (typeSummary): in stock and on pre-order counted apart, and the in-stock from-price. */
export interface TypeSummaryRow {
  productType: string;
  /** Open products of released sets (or of no set): in stock at a store, or on TCGplayer in the US. */
  inStock: number;
  /** Open products of sets still to be released: pre-orders. */
  preorder: number;
  /** The lowest in-stock price, in the market's currency (cents). */
  fromCents: number | null;
}

/** What a guide's live blocks render. Each guide fills what it uses; the rest stays empty. */
export interface GuideData {
  /** When the region's stores were last read (ISO): the byline's and every live block's "prices checked". Null before the first import. */
  checked: string | null;
  /** The day the page rendered (YYYY-MM-DD, UTC): what "released" and "upcoming" are judged against. */
  today: string;
  /** The sets the live block covers, in the order it shows them. */
  sets: string[];
  /** Per set code: its OPEN products the block prices, cheapest first. */
  bySet: Record<string, ProductCardData[]>;
  /** Per set code: how many of its products are open (the pre-order guide's "open for pre-order" count). */
  openCount: Record<string, number>;
  /** typeSummary: per product type label. */
  types: TypeSummaryRow[];
  /** The cheapest-packs guide: per pack type, the open product with the lowest price per pack (released sets only). */
  cards: ProductCardData[];
  /** The where-to-buy guide: the region's stores with the most Pokémon sealed in stock (StoreStat, at most 12 rows). */
  stores: StoreRow[];
  /** Products whose cheapest in-stock price is under the median of three or more stores today (lib/deals.ts), at most 8. */
  deals: ProductCardData[];
  /** Products first tracked in the last 14 days and open today (lib/deals.ts newlyTracked), at most 8. */
  fresh: ProductCardData[];
  /** The set codes and product type labels the region lists anything of: a set or type page with nothing here is a 404, so a guide
   * names those without linking them. Absent (a test fixture): every set and type is linked. */
  listedSets?: string[];
  listedTypes?: string[];
  /** One product's store rows in this market and its stats in every market (productPage): the single-product guides
   * (delta-reign-elite-trainer-box). Absent everywhere else. */
  product?: GuideProduct | null;
  /** The Boxing Day guides only: every product here against its Black Friday weekend price. */
  bf?: BfCheck | null;
  /** The ranked guides only (ranked.ts). Per product slug: the cheapest store that has it, for the boxes the page names a store for. */
  cheapestAt?: Record<string, { store: string; cents: number }>;
  /** Per product slug: its own 30-day typical price here (lib/price-history.ts), where a week of prices exists. */
  typical?: Record<string, number>;
  /** Per set slug: its dearest cards at TCGplayer's market price (lib/chase-cards.ts), dearest first. */
  chase?: Record<string, readonly ChaseCard[]>;
  /** The set-reveal guides only (set-reveal.tsx): when their set's card prices were read (ISO). */
  chaseRead?: string;
  /** The set-reveal guides only: the page with every card of their set and its prices (lib/card-prices.ts). */
  cardList?: string;
}

/** One product as a single-product guide reads it: the store rows here (marketplace rows dropped) and each market's headline. */
export interface GuideProduct {
  /** The product's id, for a guide that offers its alert. */
  id?: string;
  slug: string;
  name: string;
  offers: OfferView[];
  stats: { market: string; lowestPriceCents: number | null; inStockStores: number; listedStores: number }[];
}

/** One store's current counts (StoreStat), for the where-to-buy guide. */
export interface StoreRow {
  store: string;
  inStock: number;
  listed: number;
}

export const emptyGuideData = (today: string, checked: string | null = null): GuideData => ({
  checked,
  today,
  sets: [],
  bySet: {},
  openCount: {},
  types: [],
  cards: [],
  stores: [],
  deals: [],
  fresh: [],
});

/** The pack-bearing types the booster-box guide prices within a set: a box against a bundle and against single packs. */
export const BOX_GUIDE_TYPES = ["Booster Box", "Booster Bundle", "Sleeved Booster", "Booster Pack"];

/**
 * Per product type, the market's open listings: one GROUP BY over ProductStat ⋈ Product, at most 16 rows (one per type) and about
 * 1 KB. Products of a set not yet released count as pre-orders, the rest as in stock; the from-price is the in-stock one.
 */
export async function typeSummary(market: Market, upcoming: string[]): Promise<TypeSummaryRow[]> {
  const fromFiles = (): TypeSummaryRow[] => {
    const acc = new Map<string, TypeSummaryRow>();
    for (const { s, p } of statsInMarket(market)) {
      if (!isOpen(s)) continue;
      const type = String(p.productType);
      const a = acc.get(type) ?? ({ productType: type, inStock: 0, preorder: 0, fromCents: null } as TypeSummaryRow);
      const pre = p.setCode != null && upcoming.includes(String(p.setCode));
      if (pre) a.preorder++;
      else {
        a.inStock++;
        const c = s.lowestPriceCents as number | null;
        if (c !== null && (a.fromCents === null || c < a.fromCents)) a.fromCents = c;
      }
      acc.set(type, a);
    }
    return [...acc.values()].slice(0, 16);
  };
  return routeRaw(fromFiles, () => prisma.$queryRaw<TypeSummaryRow[]>`
    SELECT p."productType" AS "productType",
      (count(*) FILTER (WHERE NOT coalesce(p."setCode" = ANY(${upcoming}::text[]), false)))::int AS "inStock",
      (count(*) FILTER (WHERE coalesce(p."setCode" = ANY(${upcoming}::text[]), false)))::int AS "preorder",
      min(s."lowestPriceCents") FILTER (WHERE NOT coalesce(p."setCode" = ANY(${upcoming}::text[]), false)) AS "fromCents"
    FROM "ProductStat" s JOIN "Product" p ON p."id" = s."productId"
    WHERE s."market" = ${market} AND (s."inStockStores" > 0 OR s."marketplaceOpen")
    GROUP BY 1
    LIMIT 16`);
}

/** The booster-box guide's one query: the open box, bundle, sleeved booster and loose pack listings of three sets (one per set and type, so about 12 rows). */
async function packTypesOfSets(market: Market, setCodes: string[], types: string[] = BOX_GUIDE_TYPES, take = 60): Promise<ProductCardData[]> {
  if (!setCodes.length) return [];
  const rows = await prisma.productStat.findMany({
    where: { market, ...OPEN, product: { setCode: { in: setCodes }, productType: { in: types } } },
    take,
    select: cardSelect,
  });
  return sortCards(rows.map(toCard));
}

const CASE_TYPES = ["Booster Box Case", "Elite Trainer Box Case", "Booster Bundle Case"];

/** The case guide's prices: per case product slug, its cheapest open offer in one market. */
async function casePrices(market: Market, setCodes: string[]): Promise<Map<string, number>> {
  const rows = await prisma.offer.findMany({
    where: { market, inStock: true, product: { setCode: { in: setCodes }, productType: { in: CASE_TYPES } } },
    orderBy: { priceCents: "asc" },
    take: 250,
    select: { priceCents: true, product: { select: { slug: true } } },
  });
  const out = new Map<string, number>();
  for (const o of rows) if (!out.has(o.product.slug)) out.set(o.product.slug, o.priceCents);
  return out;
}

/** What the Build & Battle guide compares a Build & Battle Box with, within one set: its bundle, its ETB and its booster box. */
export const BB_COMPARE_TYPES = ["Build & Battle Box", "Booster Bundle", "Elite Trainer Box", "Booster Box"];

/** The pack types the cheapest-packs guide ranks: every type with a fixed or per-set pack count (packs.ts). */
export const PACK_GUIDE_TYPES = ["Booster Box", "Booster Bundle", "Elite Trainer Box", "Build & Battle Box", "Sleeved Booster", "Booster Pack"];

/**
 * The cheapest-packs guide's read: per pack type, the four cheapest open products of released sets (one capped read per type, at
 * most 24 rows), then the one with the lowest price per pack of each type, in PACK_GUIDE_TYPES order.
 */
async function cheapestPerPackByType(market: Market, upcoming: string[]): Promise<ProductCardData[]> {
  const lists = await Promise.all(
    PACK_GUIDE_TYPES.map((t) =>
      prisma.productStat.findMany({
        where: { market, ...OPEN, lowestPriceCents: { gt: 0 }, product: { productType: t, setCode: { not: null, notIn: upcoming } } },
        orderBy: { lowestPriceCents: "asc" },
        take: 4,
        select: cardSelect,
      }),
    ),
  );
  const out: ProductCardData[] = [];
  for (const rows of lists) {
    let best: { p: ProductCardData; pp: number } | null = null;
    for (const p of rows.map(toCard)) {
      const pp = perPackCents(p.lowestPriceCents, packsForLabel(p.productType, p.setCode, p.name));
      if (pp != null && (!best || pp < best.pp)) best = { p, pp };
    }
    if (best) out.push(best.p);
  }
  return out;
}

/**
 * The booster-box guides' read (SEO sprint, 2026-10-23): the market's open, priced booster boxes, cheapest first (one capped read,
 * at most 120 small rows: a market has about 30 to 60). Pre-orders included; the guides tell them apart by the set's release date.
 */
async function openBoxes(market: Market): Promise<ProductCardData[]> {
  const rows = await prisma.productStat.findMany({
    where: { market, ...OPEN, lowestPriceCents: { gt: 0 }, product: { productType: "Booster Box", setCode: { not: null } } },
    orderBy: { lowestPriceCents: "asc" },
    take: 120,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** The Australian buying guides' read (2026-10-26): the market's open products of one type, cheapest first, capped. */
async function openOfType(market: Market, type: string, take: number): Promise<ProductCardData[]> {
  const rows = await prisma.productStat.findMany({
    where: { market, ...OPEN, lowestPriceCents: { gt: 0 }, product: { productType: type } },
    orderBy: { lowestPriceCents: "asc" },
    take,
    select: cardSelect,
  });
  return rows.map(toCard);
}

/** The types the gift guide picks from, and the ETB guide's two. */
export const GIFT_TYPES = ["Booster Bundle", "Elite Trainer Box", "Pokémon Center Elite Trainer Box", "Booster Box", "Ultra-Premium Collection", "Collection", "Tin", "Build & Battle Box", "Blister"];
export const BEGINNER_TYPES = ["Deck", "Build & Battle Box", "Booster Bundle", "Tin"];
export const ETB_TYPES = ["Elite Trainer Box", "Pokémon Center Elite Trainer Box"];

/** The where-to-buy guide's read: the region's active stores, most in stock first (at most 12 small rows). */
async function topStores(market: Market): Promise<StoreRow[]> {
  return prisma.storeStat.findMany({
    where: { market, dormant: false, inStock: { gt: 0 } },
    orderBy: { inStock: "desc" },
    take: 12,
    select: { store: true, inStock: true, listed: true },
  });
}

const group = (cards: ProductCardData[]): Record<string, ProductCardData[]> => {
  const out: Record<string, ProductCardData[]> = {};
  for (const p of cards) if (p.setCode) (out[p.setCode] ??= []).push(p);
  return out;
};

/** The cheapest open product of each calendar type (box, ETB, bundle) among a set's products: what calendarProducts() picks. */
export function cheapestHeadline(products: ProductCardData[]): ProductCardData[] {
  const out: ProductCardData[] = [];
  for (const p of sortCards(products.filter(cardOpen))) {
    if (CALENDAR_TYPES.includes(p.productType) && !out.some((x) => x.productType === p.productType)) out.push(p);
  }
  return out;
}

/** The set-reveal guides' set and the set before it (the default, Delta Reign and Pitch Black, covers the rest). */
const REVEAL_SETS: Partial<Record<GuideSlug, [string, string]>> = {
  "pitch-black-chase-cards": ["me5", "me4"],
  "flowing-fists-mega-lucario-z": ["me7", "me6"],
  "flowing-fists-booster-box-vs-etb": ["me7", "me6"],
  "flowing-fists-card-gallery": ["me7", "me6"],
  "30th-celebration-chase-cards": ["cel30", "me5"],
  "chaos-rising-chase-cards": ["me4", "me3"],
  "perfect-order-chase-cards": ["me3", "me2pt5"],
  "ascended-heroes-chase-cards": ["me2pt5", "me2"],
  "phantasmal-flames-chase-cards": ["me2", "me1"],
  "mega-evolution-chase-cards": ["me1", "zsv10pt5"],
};

/**
 * The ranked guides' read (ranked.ts): every open booster box, Elite Trainer Box and Pokémon Center ETB of the market (each guide sets
 * its own kind against the other; ≤ 360 small rows, about 100 to 200), each one's typical price and each set's dearest cards from
 * the two committed files, and the store rows of the at most dozen boxes the page names a store for.
 */
async function rankedData(kind: RankedKind, market: Market, today: string): Promise<Pick<GuideData, "cards" | "typical" | "chase" | "cheapestAt">> {
  const cards = (await Promise.all([openBoxes(market), ...ETB_TYPES.map((t) => openOfType(market, t, 120))])).flat();
  const history = readPriceHistory();
  const typical: Record<string, number> = {};
  for (const p of history ? cards : []) {
    const t = typicalPrice(history!, market, p.slug);
    if (t) typical[p.slug] = t;
  }
  const file = readChase();
  const chase: Record<string, readonly ChaseCard[]> = {};
  for (const s of SETS) {
    const top = file ? chaseFor(s.slug, file) : [];
    if (top.length) chase[s.slug] = top;
  }
  const slugs = namedSlugs(rankedPlan(kind, { cards, today, typical, chase }));
  const pages = await Promise.all(slugs.map((slug) => productPage(slug, market)));
  const cheapestAt: Record<string, { store: string; cents: number }> = {};
  slugs.forEach((slug, i) => {
    const o = cheapestStoreOffer(pages[i]?.offers ?? []);
    if (o) cheapestAt[slug] = { store: o.storeName, cents: o.priceCents };
  });
  return { cards, typical, chase, cheapestAt };
}

/** How many of each type the Boxing Day guides' table shows, most widely stocked first. */
const BOXING_ROWS: readonly (readonly [string, number])[] = [["Booster Box", 5], ["Elite Trainer Box", 4], ["Booster Bundle", 3]];

/** The Boxing Day guides (boxing-day-sales.tsx): every product against its Black Friday price, and the cards of the ones the table shows. */
async function boxingData(market: RegionInfo["market"]): Promise<Pick<GuideData, "bf" | "cards">> {
  const bf = blackFridayCheck(readPriceHistory(), market);
  if (!bf) return { bf, cards: [] };
  const cards = new Map((await cardsFor(market, bf.rows.slice(0, 150).map((x) => x.slug))).map((c) => [c.slug, c]));
  const inOrder = bf.rows.flatMap((x) => cards.get(x.slug) ?? []).filter((c) => c.lowestPriceCents != null && c.inStockStores > 0);
  return { bf, cards: BOXING_ROWS.flatMap(([type, n]) => inOrder.filter((c) => c.productType === type).slice(0, n)) };
}

/** Load what a guide's live blocks show, for one region. */
export async function loadGuideData(slug: GuideSlug, r: RegionInfo, now: Date = new Date()): Promise<GuideData> {
  const today = now.toISOString().slice(0, 10);
  const checkedAt = lastCheckedAt(r.market).then((d) => d?.toISOString() ?? null);
  const listed = Promise.all([setCountsGrouped(r.market), typeLabelsInMarket(r.market)]);
  const done = async (d: Partial<Omit<GuideData, "checked" | "today">>): Promise<GuideData> => {
    const [sets, types] = await listed;
    return { ...emptyGuideData(today, await checkedAt), listedSets: [...sets].filter(([, c]) => c.products > 0).map(([code]) => code), listedTypes: [...types], ...d };
  };

  // The set booster box price guides: the set read whole (open products only, cheapest first) and the set shown beside it for its
  // cheapest box, ETB and bundle (calendarProducts, ≤ 9 rows), the Delta Reign guide's shape. `japan`: the Japanese sets of the same
  // names (a box and a pack each), for a pair that had no English booster box.
  const setBox = async (code: string, other: string, japan: readonly string[] = []) => {
    const [list, cal, boxes] = await Promise.all([productsBySet(r.market, code), calendarProducts(r.market, [other]), Promise.all(japan.map((c) => productsBySet(r.market, c)))]);
    const open = sortCards(list.filter(cardOpen));
    const fromJapan = Object.fromEntries(japan.map((c, i) => [c, sortCards(boxes[i].filter(cardOpen))]));
    return done({ sets: [code, other], bySet: { [code]: open, [other]: cal.get(other) ?? [], ...fromJapan }, openCount: { [code]: open.length } });
  };

  switch (slug) {
    case "will-30th-celebration-etb-triple":
    case "30th-celebration-ultra-premium-collection-day-vs-night":
    case "30th-celebration-price-per-pack": {
      // The set has no booster box: every open product of it is a candidate (30th-celebration-price-per-pack.tsx picks each line's cheapest).
      const open = sortCards((await productsBySet(r.market, "cel30")).filter(cardOpen));
      return done({ sets: ["cel30"], bySet: { cel30: open }, openCount: { cel30: open.length } });
    }
    case "pokemon-ultra-premium-collections-compared": {
      // One product type in one market (productsByType: typically 15–30 rows), open only; the guide keeps one English retail box each.
      const list = (await productsByType(r.market, "Ultra-Premium Collection")).filter(cardOpen);
      return done({ sets: [], bySet: {}, openCount: {}, cards: list });
    }
    case "pokemon-valentines-box-where-to-buy": {
      // One product, one market, at most PRODUCT_OFFERS_TAKE rows: the read /p/<slug> makes, sold-out shops and TCGplayer included.
      const page = await productPage("valentine-s-collection-box", r.market);
      return done({ product: page ? { id: page.id, slug: page.slug, name: page.name, offers: page.offers, stats: [] } : null });
    }
    case "pokemon-day-2027-collection": {
      // One product type in one market (typically 30-80 rows), open only; the guide keeps the Pokémon Day boxes (dayBoxes()).
      const list = (await productsByType(r.market, "Collection")).filter(cardOpen);
      return done({ sets: [], bySet: {}, openCount: {}, cards: list });
    }
    case "how-many-packs-in-pokemon-products": {
      // The newest set with headline product in stock here: the three newest released sets are read (≤ 27 rows) and the block
      // shows the newest one that has any, so a region whose stores have not stocked the newest set yet still gets a table.
      const codes = newestReleased(today, 3).map((s) => s.code);
      const bySet = Object.fromEntries(await calendarProducts(r.market, codes));
      const pick = codes.find((c) => bySet[c]?.length) ?? codes[0];
      return done({ sets: pick ? [pick] : [], bySet: pick && bySet[pick] ? { [pick]: bySet[pick] } : {}, openCount: {}, types: [] });
    }
    case "booster-box-vs-etb-vs-booster-bundle": {
      const codes = newestReleased(today, 4).map((s) => s.code); // ≤ 36 rows
      return done({ sets: codes, bySet: Object.fromEntries(await calendarProducts(r.market, codes)), openCount: {}, types: [] });
    }
    case "are-pokemon-booster-boxes-worth-it": {
      const codes = newestReleased(today, 3, (s) => !s.noBoosterBox).map((s) => s.code);
      return done({ sets: codes, bySet: group(await packTypesOfSets(r.market, codes)), openCount: {}, types: [] });
    }
    case "pokemon-sealed-products-explained": {
      const upcoming = upcomingSets(today).map((s) => s.code);
      return done({ sets: [], bySet: {}, openCount: {}, types: await typeSummary(r.market, upcoming) });
    }
    case "pokemon-tcg-msrp": {
      // US only (the route 404s elsewhere): the four newest released sets that have a US MSRP, so nothing before Scarlet & Violet.
      const codes = newestReleased(today, 4, (s) => usMsrpCents("booster-pack", s.code) != null).map((s) => s.code); // ≤ 36 rows
      return done({ sets: codes, bySet: Object.fromEntries(await calendarProducts(r.market, codes)), openCount: {}, types: [] });
    }
    case "how-to-preorder-pokemon-tcg": {
      // The two soonest upcoming sets, each read whole (productsBySet: one set in one market, typically 5–25 rows): the open count
      // and the cheapest box, ETB and bundle both come from the same rows.
      const codes = upcomingSets(today)
        .slice(0, 2)
        .map((s) => s.code);
      const lists = await Promise.all(codes.map((c) => productsBySet(r.market, c)));
      const bySet: Record<string, ProductCardData[]> = {};
      const openCount: Record<string, number> = {};
      codes.forEach((c, i) => {
        bySet[c] = cheapestHeadline(lists[i]);
        openCount[c] = lists[i].filter(cardOpen).length;
      });
      return done({ sets: codes, bySet, openCount, types: [] });
    }
    case "whats-in-a-pokemon-elite-trainer-box": {
      // The four newest released sets' open ETBs (≤ 24 rows); the block shows each set's cheapest.
      const codes = newestReleased(today, 4).map((s) => s.code);
      return done({ sets: codes, bySet: group(await packTypesOfSets(r.market, codes, ["Elite Trainer Box"], 24)) });
    }
    case "pokemon-center-etb-vs-elite-trainer-box": {
      // The three newest released sets that have a Pokémon Center ETB count (packs.ts), their open ETBs of both kinds (≤ 30 rows).
      const codes = newestReleased(today, 3, (s) => packsFor("pc-etb", s.code) != null).map((s) => s.code);
      return done({ sets: codes, bySet: group(await packTypesOfSets(r.market, codes, ["Elite Trainer Box", "Pokémon Center Elite Trainer Box"], 30)) });
    }
    case "cheapest-way-to-buy-pokemon-packs": {
      const upcoming = upcomingSets(today).map((s) => s.code);
      return done({ cards: await cheapestPerPackByType(r.market, upcoming) });
    }
    case "pokemon-cards-at-target":
    case "pokemon-cards-at-walmart":
    case "pokemon-cards-at-best-buy":
    case "pokemon-cards-at-gamestop":
    case "pokemon-cards-at-costco-and-sams-club":
    case "how-to-buy-from-pokemon-center":
    case "pokemon-cards-at-smyths":
    case "pokemon-cards-at-argos":
    case "pokemon-cards-amazon-uk-invitations": {
      // The newest released set with a box, ETB or bundle in stock here (calendarProducts, ≤ 27 rows).
      const codes = newestReleased(today, 3).map((s) => s.code);
      const cal = await calendarProducts(r.market, codes);
      const pick = codes.find((c) => cal.get(c)?.length);
      return done({ sets: pick ? [pick] : [], bySet: pick ? { [pick]: cal.get(pick)! } : {} });
    }
    case "where-to-buy-pokemon-cards-online": {
      const upcoming = upcomingSets(today).map((s) => s.code);
      const [stores, types] = await Promise.all([topStores(r.market), typeSummary(r.market, upcoming)]);
      return done({ stores, types });
    }
    case "pokemon-build-and-battle-box": {
      // The open Build & Battle Boxes of the soonest upcoming set and the seven newest released ones (about one per set, ≤ 16 rows
      // read), then, for the newest released set with one open here, its bundle, ETB and booster box beside it (≤ 12 rows).
      const sets = buildBattleSets(today);
      const codes = sets.map((s) => s.code);
      const bySet = group(await packTypesOfSets(r.market, codes, ["Build & Battle Box"], 16));
      const pick = sets.find((s) => isReleased(s, today) && bySet[s.code]?.length)?.code;
      const cards = pick ? await packTypesOfSets(r.market, [pick], BB_COMPARE_TYPES, 12) : [];
      return done({ sets: codes, bySet, cards });
    }
    case "where-to-buy-pokemon-cards-australia":
    case "ebay-vs-australian-stores-pokemon-fees": {
      // AU only. The region's stores with the most in stock (≤ 12 rows), the type summary (≤ 16 rows), and the newest released set
      // with headline product in stock here (≤ 27 rows), as the pack-count guide reads it.
      const upcoming = upcomingSets(today).map((s) => s.code);
      const codes = newestReleased(today, 3).map((s) => s.code);
      const [stores, types, cal] = await Promise.all([topStores(r.market), typeSummary(r.market, upcoming), calendarProducts(r.market, codes)]);
      const bySet = Object.fromEntries(cal);
      const pick = codes.find((c) => bySet[c]?.length) ?? codes[0];
      return done({ stores, types, sets: pick ? [pick] : [], bySet: pick && bySet[pick] ? { [pick]: bySet[pick] } : {} });
    }
    case "every-mega-evolution-pokemon-ex":
    case "pokemon-mega-evolution-sealed-price-guide": {
      // Every Mega Evolution set, released and upcoming, newest first (sets.ts order): the cheapest open box, ETB and bundle of each
      // (calendarProducts, about 9 rows a set, ≤ 72 rows).
      const codes = SETS.filter((s) => s.series === "Mega Evolution").map((s) => s.code);
      return done({ sets: codes, bySet: Object.fromEntries(await calendarProducts(r.market, codes)) });
    }
    case "pokemon-chaos-rising-vs-perfect-order": {
      // The two sets, each read whole (productsBySet: one set in one market), open products only, cheapest first.
      const codes = ["me4", "me3"];
      const lists = await Promise.all(codes.map((c) => productsBySet(r.market, c)));
      const bySet: Record<string, ProductCardData[]> = {};
      const openCount: Record<string, number> = {};
      codes.forEach((c, i) => {
        bySet[c] = sortCards(lists[i].filter(cardOpen));
        openCount[c] = bySet[c].length;
      });
      return done({ sets: codes, bySet, openCount });
    }
    case "flowing-fists-vs-delta-reign": {
      const codes = ["me7", "me6"];
      const lists = await Promise.all(codes.map((c) => productsBySet(r.market, c)));
      const bySet = Object.fromEntries(codes.map((c, i) => [c, sortCards(lists[i].filter(cardOpen))]));
      return done({ sets: codes, bySet, openCount: Object.fromEntries(codes.map((c) => [c, bySet[c].length])) });
    }
    case "pokemon-case-vs-booster-boxes": {
      // Cases and the single product each holds, for the seven newest Mega Evolution sets (upcoming included): at most 42 stat rows,
      // and the open case offers, so a case's price here is the cheapest open one.
      const codes = SETS.filter((s) => s.series === "Mega Evolution")
        .map((s) => s.code)
        .slice(0, 7);
      const [products, prices] = await Promise.all([packTypesOfSets(r.market, codes, [...CASE_TYPES, "Booster Box", "Elite Trainer Box", "Booster Bundle"], 80), casePrices(r.market, codes)]);
      const kept = products.flatMap((p) => {
        if (!CASE_TYPES.includes(p.productType)) return [p];
        const cents = prices.get(p.slug);
        return cents ? [{ ...p, lowestPriceCents: cents }] : [];
      });
      return done({ sets: codes, bySet: group(sortCards(kept)) });
    }
    case "pokemon-booster-box-vs-etb-value": {
      // The eight newest released sets sold with a booster box, their open boxes and ETBs (≤ 80 rows).
      const codes = newestReleased(today, 8, (s) => !s.noBoosterBox).map((s) => s.code);
      return done({ sets: codes, bySet: group(await packTypesOfSets(r.market, codes, ["Booster Box", "Elite Trainer Box"], 80)) });
    }
    case "jensen-huang-nvidia-pokemon-card-prices":
    case "pokemon-card-rarity-symbols":
    case "how-to-spot-fake-pokemon-cards":
    case "pokemon-card-condition-guide":
    case "pokemon-sealed-prices-december-2026":
    case "is-pokemon-card-grading-worth-it": {
      const upcoming = upcomingSets(today).map((s) => s.code);
      return done({ cards: await cheapestPerPackByType(r.market, upcoming) });
    }
    case "how-to-check-pokemon-card-value": {
      // Today's deals (≤ 16 rows read, 8 kept) and the newest released set's headline products (≤ 27 rows), each with its median.
      const codes = newestReleased(today, 3).map((s) => s.code);
      const [deals, cal] = await Promise.all([dealsInMarket(r.market, { take: 8 }), calendarProducts(r.market, codes)]);
      const bySet = Object.fromEntries(cal);
      const pick = codes.find((c) => bySet[c]?.length) ?? codes[0];
      return done({ deals, sets: pick ? [pick] : [], bySet: pick && bySet[pick] ? { [pick]: bySet[pick] } : {} });
    }
    case "pokemon-tcg-market-wrap": {
      // As /<region>/this-week: the sets releasing in the next 45 days and out in the last 30 (≤ 10), their cheapest box, ETB and
      // bundle and open counts, then today's deals and the products first tracked in the last 14 days (≤ 8 each).
      const { soon, recent } = setsAround(today);
      const codes = [...soon, ...recent].map((s) => s.code).slice(0, 10);
      // The newest set that is out leads the wrap whatever its age (3 rows more when it is over 30 days old).
      const priced = [...new Set([...codes, ...newestReleased(today, 1, (s) => !s.noBoosterBox).map((s) => s.code)])];
      const [cal, counts, deals, fresh] = await Promise.all([
        calendarProducts(r.market, priced),
        productCountsBySets(r.market, codes),
        dealsInMarket(r.market, { take: 8 }),
        newlyTracked(r.market, 8, now),
      ]);
      const openCount: Record<string, number> = {};
      for (const [c, v] of counts) openCount[c] = v.open;
      return done({ sets: codes, bySet: Object.fromEntries(cal), openCount, deals, fresh });
    }
    case "pokemon-tcg-2027-release-dates":
      return done({ sets: ["me7"], bySet: Object.fromEntries(await calendarProducts(r.market, ["me7"])), openCount: {} });
    case "pokemon-tcg-2026-in-sets": {
      // The year's six Mega Evolution sets: their cheapest box, ETB and bundle (calendarProducts, about 9 rows a set, ≤ 54 rows).
      const codes = ["me2pt5", "me3", "me4", "me5", "cel30", "me6"];
      return done({ sets: codes, bySet: Object.fromEntries(await calendarProducts(r.market, codes)), openCount: {} });
    }
    case "best-pokemon-booster-boxes-to-buy":
      return done(await rankedData("box", r.market, today));
    case "best-pokemon-elite-trainer-boxes-to-buy":
      return done(await rankedData("etb", r.market, today));
    case "cheapest-pokemon-booster-box":
    case "pokemon-booster-box-price-australia":
      return done({ cards: await openBoxes(r.market) });
    case "best-pokemon-elite-trainer-boxes-australia":
      // Every open ETB and Pokémon Center ETB, cheapest first (at most 120 of each: a market holds about 60 open ETBs).
      return done({ cards: (await Promise.all(ETB_TYPES.map((t) => openOfType(r.market, t, 120)))).flat() });
    case "pokemon-tcg-gift-guide-australia":
    case "pokemon-tcg-christmas-gift-guide":
      // The 40 cheapest open products of each gift type (≤ 360 small rows): enough to fill every budget band.
      return done({ cards: (await Promise.all(GIFT_TYPES.map((t) => openOfType(r.market, t, 40)))).flat() });
    case "pokemon-tcg-stocking-stuffers":
      // The 40 cheapest open products of each small-gift type (≤ 240 small rows): enough to fill both budget bands.
      return done({ cards: (await Promise.all(["Booster Pack", "Blister", "Tin", "Booster Bundle", "Build & Battle Box", "Collection"].map((t) => openOfType(r.market, t, 40)))).flat() });
    case "best-pokemon-tcg-product-for-beginners":
      // The 12 cheapest open products of each beginner type (≤ 48 small rows).
      return done({ cards: (await Promise.all(BEGINNER_TYPES.map((t) => openOfType(r.market, t, 12)))).flat() });
    case "delta-reign-booster-box-price": {
      // Delta Reign read whole (one set in one market, open products only, cheapest first), and the set before it, Pitch Black, for
      // its cheapest box, ETB and bundle beside them (calendarProducts, ≤ 9 rows).
      const [list, cal] = await Promise.all([productsBySet(r.market, "me6"), calendarProducts(r.market, ["me5"])]);
      const open = sortCards(list.filter(cardOpen));
      return done({ sets: ["me6", "me5"], bySet: { me6: open, me5: cal.get("me5") ?? [] }, openCount: { me6: open.length } });
    }
    case "delta-reign-elite-trainer-box": {
      // Delta Reign read whole (open only, cheapest first) and the ETB's own product page read (one product, one market, at most
      // PRODUCT_OFFERS_TAKE rows, the same read /p/<slug> makes): the store-by-store table and the other regions' headline prices.
      const [list, page] = await Promise.all([productsBySet(r.market, "me6"), productPage("delta-reign-elite-trainer-box", r.market)]);
      const open = sortCards(list.filter(cardOpen));
      const product: GuideProduct | null = page
        ? {
            slug: page.slug,
            name: page.name,
            offers: page.offers.filter((o) => !o.marketplace),
            stats: page.stats.map(({ market, lowestPriceCents, inStockStores, listedStores }) => ({ market, lowestPriceCents, inStockStores, listedStores })),
          }
        : null;
      return done({ sets: ["me6"], bySet: { me6: open }, openCount: { me6: open.length }, product });
    }
    case "phantasmal-flames-booster-box-price":
      return setBox("me2", "me1");
    case "destined-rivals-booster-box-price":
      return setBox("sv10", "sv9");
    case "black-bolt-booster-box-price":
      return setBox("zsv10pt5", "rsv10pt5", ["ja-sv11b", "ja-sv11w"]);
    case "astral-radiance-booster-box-price":
      return setBox("swsh10", "swsh9");
    case "brilliant-stars-booster-box-price":
      return setBox("swsh9", "swsh8");
    case "lost-origin-booster-box-price":
      return setBox("swsh11", "swsh10");
    case "temporal-forces-booster-box-price":
      return setBox("sv5", "sv4");
    case "twilight-masquerade-booster-box-price":
      return setBox("sv6", "sv5");
    case "surging-sparks-booster-box-price":
      return setBox("sv8", "sv7");
    case "pitch-black-booster-box-price":
      return setBox("me5", "me4");
    case "journey-together-booster-box-price":
      return setBox("sv9", "sv8");
    case "chaos-rising-booster-box-price":
      return setBox("me4", "me3");
    case "perfect-order-booster-box-price":
      return setBox("me3", "me2");
    case "paradox-rift-booster-box-price":
      return setBox("sv4", "sv3");
    case "delta-reign-chase-cards":
    case "delta-reign-card-list":
    case "delta-reign-booster-box-vs-etb":
    case "pitch-black-chase-cards":
    case "flowing-fists-mega-lucario-z":
    case "flowing-fists-booster-box-vs-etb":
    case "flowing-fists-card-gallery":
    case "30th-celebration-chase-cards":
    case "chaos-rising-chase-cards":
    case "perfect-order-chase-cards":
    case "ascended-heroes-chase-cards":
    case "phantasmal-flames-chase-cards":
    case "mega-evolution-chase-cards":
    case "pokemon-legendary-stadium-cards": {
      // The set-reveal guides: the set read whole (one set, one market, open only, cheapest first) and the set before it for its
      // cheapest box, ETB and bundle (calendarProducts, ≤ 9 rows), as the Delta Reign box guide; and what its dearest cards sell for,
      // from the committed file.
      const [code, prev] = REVEAL_SETS[slug] ?? ["me6", "me5"];
      const [list, cal] = await Promise.all([productsBySet(r.market, code), calendarProducts(r.market, [prev])]);
      const open = sortCards(list.filter(cardOpen));
      const [set, file] = [SET_BY_CODE.get(code), readChase()];
      const dearest = set && file ? chaseFor(set.slug, file, now.getTime()) : [];
      const cards = set && file && dearest.length ? { chase: { [set.slug]: dearest }, chaseRead: file.asOf?.[set.slug] ?? file.generatedAt } : {};
      const cardSets = readSets().sets;
      const group = set ? groupOfSet(cardSets, set.name) : null;
      const listed = group && cardSets.find((s) => s.groupId === group.groupId);
      const cardList = listed ? { cardList: `${CARDS_HUB}/${listed.slug}` } : {};
      return done({ sets: [code, prev], bySet: { [code]: open, [prev]: cal.get(prev) ?? [] }, openCount: { [code]: open.length }, ...cards, ...cardList });
    }
    case "pokemon-boxing-day-sales-2026":
    case "pokemon-after-christmas-sales-2026":
      return done(await boxingData(r.market));
    case "pokemon-black-friday-2026": {
      // The resealed guide's read for up to three of the four newest released sets with headline product in stock here (≤ 36 rows read).
      const codes = newestReleased(today, 4).map((s) => s.code);
      const bySet = Object.fromEntries(await calendarProducts(r.market, codes));
      const picks = codes.filter((c) => bySet[c]?.length).slice(0, 3);
      return done({ sets: picks, bySet: Object.fromEntries(picks.map((c) => [c, bySet[c]])) });
    }
    case "how-to-avoid-resealed-pokemon-products": {
      // As the pack-count guide: the newest released set with headline product in stock here (≤ 27 rows read).
      const codes = newestReleased(today, 3).map((s) => s.code);
      const bySet = Object.fromEntries(await calendarProducts(r.market, codes));
      const pick = codes.find((c) => bySet[c]?.length) ?? codes[0];
      return done({ sets: pick ? [pick] : [], bySet: pick && bySet[pick] ? { [pick]: bySet[pick] } : {} });
    }
  }
}

/** Product cards for a list of slugs in one market (the weekly chart's rows), unordered. */
export async function cardsFor(market: Market, slugs: readonly string[]): Promise<ProductCardData[]> {
  if (!slugs.length) return [];
  const rows = await prisma.productStat.findMany({ where: { market, product: { slug: { in: [...slugs] } } }, select: cardSelect });
  return rows.map(toCard);
}
