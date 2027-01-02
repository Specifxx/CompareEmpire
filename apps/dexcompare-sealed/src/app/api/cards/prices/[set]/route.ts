import { readSet, readWeek } from "@/lib/card-prices-data";
import { headline } from "@/lib/card-prices";
import { cardItemId } from "@/lib/vault";

// GET /api/cards/prices/<set>: one set's TCGplayer market prices per printing, by the card's id in a collection, with the price a week ago
// (`w`) for its dearest printing, for My collection (src/lib/vault.ts) to value the cards a visitor owns. Read from the committed set
// file, never a database or eBay; Vercel's CDN keeps each set six hours. /api/ is disallowed in robots.txt.
export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=21600, stale-while-revalidate=86400";

export function GET(_req: Request, { params }: { params: { set: string } }) {
  const was = readWeek()?.was ?? {};
  const p: Record<string, { cents: number; w?: number }> = {};
  for (const c of readSet(params.set)) {
    const top = headline(c.p)?.[0];
    for (const [printing, cents] of Object.entries(c.p)) if (cents > 0) p[cardItemId(c.id, printing)] = printing === top && was[c.id] ? { cents, w: was[c.id] } : { cents };
  }
  return Response.json({ set: params.set, p }, { headers: { "Cache-Control": "public, max-age=3600", "CDN-Cache-Control": CDN, "Vercel-CDN-Cache-Control": CDN } });
}
