import { plainSetName } from "@/lib/set-cost";
import { readSets, search } from "@/lib/card-prices-data";

// GET /api/cards/suggest?q=199/165: the search boxes' sets and single cards (components/SearchBox.tsx; the same answer as MTG Compare's
// /api/cards/search). Reads the committed price files only, one answer for every visitor, kept by Vercel's CDN for six hours.
export const dynamic = "force-dynamic";

const CDN = "public, s-maxage=21600, stale-while-revalidate=86400";

export function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 80);
  const names = new Map(readSets().sets.map((s) => [s.slug, plainSetName(s.name)]));
  const { hits, ...rest } = search(q, 6);
  return Response.json(
    { q, hits: hits.map((h) => ({ ...h, setName: names.get(h.set) ?? "" })), ...rest },
    { headers: { "Cache-Control": "public, max-age=3600", "CDN-Cache-Control": CDN, "Vercel-CDN-Cache-Control": CDN, "X-Robots-Tag": "noindex" } },
  );
}
