// The loader behind /us/missed-the-drawing (lib/drawings.ts holds the drawings and the rules). For each product a recent Walmart or
// Target drawing offered, ONE product read (public data files, at most ~25 reads, US only), and the cheapest offer a shopper can
// order now (sealed-offers.ts headlineOffer: never a sold-out or stale row), with its link through offerLink like every buy link.
// Server only.
import { offerLink, offerRetailer, type Placement } from "@/lib/affiliate";
import { productPage } from "@/lib/data";
import { drawingPicks, latestDrawings, upcomingDrawings, type Drawing, type DrawingRetailer } from "@/lib/drawings";
import { isPreorderProduct } from "@/lib/product-releases";
import { headlineOffer, openStoreCount } from "@/lib/sealed-offers";

export const DRAWING_PLACEMENT: Placement = "missed-drawing";

export interface DrawingRow {
  slug: string;
  name: string;
  productType: string;
  imageUrl: string | null;
  setCode: string | null;
  preorder: boolean;
  drawing: Drawing;
  retailers: DrawingRetailer[];
  drawingCents: number | null;
  /** Today's cheapest open offer, null when nothing is in stock. */
  best: { cents: number; storeKey: string; storeName: string; href: string; rel: string; retailer: string; marketplace: boolean } | null;
  /** Independent stores with it in stock (TCGplayer not counted). */
  openStores: number;
  /** Independent stores that list it. */
  listedStores: number;
}

export interface DrawingsData {
  drawings: Drawing[];
  rows: DrawingRow[];
  /** The next drawing a source has announced, with today's cheapest store price of each product we track. Null when none is known. */
  next: { drawing: Drawing; rows: DrawingRow[] } | null;
}

export async function drawingsData(now: number = Date.now()): Promise<DrawingsData> {
  const drawings = latestDrawings(undefined, undefined, now);
  const upcoming = upcomingDrawings(now)[0] ?? null;
  const [rows, nextRows] = await Promise.all([rowsOf(drawings, now), upcoming ? rowsOf([upcoming], now) : []]);
  return { drawings, rows, next: upcoming ? { drawing: upcoming, rows: nextRows } : null };
}

async function rowsOf(drawings: readonly Drawing[], now: number): Promise<DrawingRow[]> {
  const rows: DrawingRow[] = [];
  for (const pick of drawingPicks(drawings)) {
    const page = await productPage(pick.slug, "US").catch(() => null);
    if (!page) continue; // a slug that left the catalogue: the product is simply not listed
    const stat = page.stats.find((s) => s.market === "US");
    const offer = headlineOffer(page.offers, now);
    const link = offer ? offerLink(offer.store, offer.url, "us", DRAWING_PLACEMENT) : null;
    rows.push({
      slug: page.slug,
      name: page.name,
      productType: page.productType,
      imageUrl: page.imageUrl,
      setCode: page.setCode,
      preorder: isPreorderProduct(page),
      drawing: pick.drawing,
      retailers: pick.retailers,
      drawingCents: pick.drawingCents,
      best:
        offer && link
          ? { cents: offer.priceCents, storeKey: offer.store, storeName: offer.storeName, href: link.href, rel: link.rel, retailer: offerRetailer(offer.store, offer.storeName, "US"), marketplace: offer.marketplace }
          : null,
      openStores: openStoreCount(page.offers.filter((o) => !o.marketplace), now),
      listedStores: stat?.listedStores ?? 0,
    });
  }
  // In stock first, each group in the drawings' own order (newest drawing first).
  rows.sort((a, b) => Number(!a.best) - Number(!b.best));
  return rows;
}
