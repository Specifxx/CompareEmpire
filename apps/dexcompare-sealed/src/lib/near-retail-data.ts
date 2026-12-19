// The loader behind /us/in-stock-at-msrp (lib/near-retail.ts holds the rules). ONE capped read of the US ProductStat rows of the sets
// and types rrp.ts prices (card columns and the product id, nothing else), then the pure pickers; then, for the near-retail rows the
// page draws with a buy button, one product read each (at most NEAR_RETAIL_BUY_ROWS) for today's cheapest open offer and its link
// through offerLink, exactly as /us/missed-the-drawing does (lib/drawings-data.ts). Server only.
import { offerLink, offerRetailer } from "@/lib/affiliate";
import { cardSelect, productPage, toCard, type ProductCardData } from "@/lib/data";
import { prisma } from "@/lib/db";
import { rankCards } from "@/lib/home-demand";
import { msrpOf, NEAR_RETAIL_PLACEMENT, NEAR_RETAIL_TYPES, nearRetailCeiling, pickNearRetail, pickWatch, type NearRetailGroup } from "@/lib/near-retail";
import { isPreorderSet } from "@/lib/release";
import { usMsrpForCard } from "@/lib/rrp";
import { headlineOffer } from "@/lib/sealed-offers";
import { SETS } from "@/lib/sets";

/** At most this many product reads per render (the rows that carry a buy button); the rest of a long list links to the product page. */
export const NEAR_RETAIL_BUY_ROWS = 40;
const READ_CAP = 800;

/** The sets with at least one product rrp.ts prices. */
const MSRP_SETS: string[] = SETS.filter((s) => NEAR_RETAIL_TYPES.some((t) => usMsrpForCard("US", t, s.code) != null)).map((s) => s.code);

export interface NearRetailRow {
  card: ProductCardData;
  msrpCents: number;
  preorder: boolean;
  /** Today's cheapest open offer with its tagged link; null past the buy-row cap or when the product read fails. */
  best: { cents: number; storeKey: string; storeName: string; href: string; rel: string; retailer: string; marketplace: boolean } | null;
}

export interface WatchRow {
  card: ProductCardData & { id: string };
  msrpCents: number;
  ceilingCents: number;
}

export interface NearRetailData {
  groups: { group: NearRetailGroup; rows: NearRetailRow[] }[];
  total: number;
  watch: WatchRow[];
}

export async function nearRetailData(now: number = Date.now()): Promise<NearRetailData> {
  if (!MSRP_SETS.length) return { groups: [], total: 0, watch: [] };
  const stats = await prisma.productStat.findMany({
    where: { market: "US", product: { setCode: { in: MSRP_SETS }, productType: { in: NEAR_RETAIL_TYPES } } },
    take: READ_CAP,
    select: cardSelect,
  });
  const cards = stats.map(toCard);
  const picked = pickNearRetail(cards);
  let budget = NEAR_RETAIL_BUY_ROWS;
  const groups: NearRetailData["groups"] = [];
  for (const { group, items } of picked) {
    const rows: NearRetailRow[] = [];
    for (const card of items) {
      let best: NearRetailRow["best"] = null;
      if (budget > 0) {
        budget--;
        const page = await productPage(card.slug, "US").catch(() => null);
        const offer = page ? headlineOffer(page.offers, now) : null;
        const link = offer ? offerLink(offer.store, offer.url, "us", NEAR_RETAIL_PLACEMENT) : null;
        // the product page's own cheapest open offer must still be near retail (the stat and the offers come from one export; this guards a mismatch)
        if (offer && link && offer.priceCents <= nearRetailCeiling(msrpOf(card)!)) {
          best = { cents: offer.priceCents, storeKey: offer.store, storeName: offer.storeName, href: link.href, rel: link.rel, retailer: offerRetailer(offer.store, offer.storeName, "US"), marketplace: offer.marketplace };
        }
      }
      rows.push({ card, msrpCents: msrpOf(card)!, preorder: isPreorderSet(card.setCode, new Date(now)), best });
    }
    groups.push({ group, rows });
  }
  const watch = pickWatch(cards, (c) => rankCards(c)).map((card) => {
    const m = msrpOf(card)!;
    return { card: card as ProductCardData & { id: string }, msrpCents: m, ceilingCents: nearRetailCeiling(m) };
  });
  return { groups, total: groups.reduce((n, g) => n + g.rows.length, 0), watch };
}
