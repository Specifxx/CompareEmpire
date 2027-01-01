import { NextResponse } from "next/server";
import { readChecklist } from "@/lib/card-prices-data";

export const dynamic = "force-dynamic";

// GET /api/cards/set/<slug>: one set's cards for the checklist (/<region>/tools/set-checklist). Committed price files only, CDN-kept.
export async function GET(_req: Request, { params }: { params: { set: string } }) {
  const rows = readChecklist(params.set);
  return NextResponse.json(rows, {
    status: rows.length ? 200 : 404,
    headers: { "Vercel-CDN-Cache-Control": "public, s-maxage=86400, stale-while-revalidate=86400", "Cache-Control": "public, max-age=3600", "X-Robots-Tag": "noindex" },
  });
}
