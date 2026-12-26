import { buildAlertFeed } from "@/lib/alert-feed";
import { publicDataDir } from "@/lib/public-data/format";
import { ensureLiveData, servedGeneratedAt } from "@/lib/public-data/live";

// The price feed RiftCompare's shared alert service reads (lib/alert-feed.ts). It follows the LIVE prices (2026-12-26): it was a file
// built with the day's release, so a set that came into stock on launch morning reached nobody's inbox until the next day. Like the
// pages, it is rendered from the newest snapshot, held by the CDN (next.config.js CDN_PAGES) and purged by every import.
export const dynamic = "force-dynamic";

export async function GET() {
  await ensureLiveData();
  const feed = buildAlertFeed(publicDataDir());
  // The age of the PRICES, not of this render: the service refuses a feed whose prices stopped being read.
  return new Response(JSON.stringify({ ...feed, generatedAt: servedGeneratedAt() ?? feed.generatedAt }), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
