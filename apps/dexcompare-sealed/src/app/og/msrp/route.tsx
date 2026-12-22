import { money } from "@/lib/format";
import { lastCheckedAt } from "@/lib/data";
import { nearRetailData } from "@/lib/near-retail-data";
import { msrpCard, msrpPicks } from "@/lib/og/msrp-card";
import { formatRelease } from "@/lib/release";

// /og/msrp: the share picture of /us/in-stock-at-msrp (lib/og/msrp-card.tsx), from the same rows the page lists. Drawn on its first
// request and kept by Vercel's CDN for a day, like /og/p and /og/hot-100; the page's og:image carries the day its prices were read (?d=),
// so a link posted after an import never shows an older day's prices.
export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=86400, stale-while-revalidate=86400";

export async function GET() {
  const [{ groups, total }, checked] = await Promise.all([nearRetailData(), lastCheckedAt("US")]);
  const picks = msrpPicks(groups.flatMap((g) => g.rows));
  // Nothing at MSRP today: the page names the site's general card instead, so this address is only an old link's.
  if (!picks.length) return new Response("Not found", { status: 404, headers: { "Cache-Control": "public, max-age=3600" } });
  const res = await msrpCard({
    tiles: picks.map((p) => ({ name: p.card.name, imageUrl: p.card.imageUrl, price: money(p.best!.cents, "US"), msrp: money(p.msrpCents, "US") })),
    total,
    day: checked ? formatRelease(checked.toISOString().slice(0, 10)) : null,
  });
  res.headers.set("Cache-Control", "public, max-age=3600");
  res.headers.set("CDN-Cache-Control", CDN);
  res.headers.set("Vercel-CDN-Cache-Control", CDN);
  return res;
}
