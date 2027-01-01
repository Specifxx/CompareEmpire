import { NextResponse } from "next/server";
import { findCards } from "@/lib/card-prices-data";

export const dynamic = "force-dynamic";

// GET /api/cards/find?q=199/165: cards by name or printed number with every printing's TCGplayer price, for /<region>/tools/card-value.
// Reads the committed price files only; one answer for every visitor, kept by Vercel's CDN.
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") ?? "").slice(0, 60).trim();
  return NextResponse.json(q.length < 2 ? { cards: [], total: 0 } : findCards(q, 24), {
    headers: { "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400", "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex" },
  });
}
