import { homeLine } from "@/lib/home-line";
import { regionPicks } from "@/lib/picks";
import { isRegion, REGIONS } from "@/lib/regions";

// GET /api/picks/<region>: five products for the landing page's region grid (components/HomeRegionGrid.tsx): lib/picks.ts: the region
// home's newest in-stock booster boxes and Elite Trainer Boxes, most stocked first, as small cards. Built like /api/browse: cached
// for a day and refreshed with each release, so a landing visit never reaches the data. /api/ is disallowed in robots.txt.
export const dynamic = "force-static";
export const revalidate = 86400;

export function generateStaticParams() {
  return [];
}

export async function GET(_req: Request, { params }: { params: { region: string } }) {
  if (!isRegion(params.region)) return Response.json({ error: "unknown region" }, { status: 404 });
  // `line`: the landing page's line under its headline, in the visitor's region (components/home/HomeLine.tsx).
  const [picks, line] = await Promise.all([regionPicks(params.region), homeLine(REGIONS[params.region]).catch(() => [])]);
  return Response.json({ region: params.region, picks, line }, { headers: { "Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400" } });
}
