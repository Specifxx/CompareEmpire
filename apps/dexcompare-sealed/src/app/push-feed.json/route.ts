import { pushFeedData } from "@/lib/near-retail-data";

// The feed RiftCompare's web push sender reads twice a day (lib/near-retail-data.ts pushFeedData, DECISIONS.md "Web push alerts").
// Rendered per request, held by the CDN like the pages (next.config.js CDN_PAGES) and purged by every import; reads no cookie or header.
export const dynamic = "force-dynamic";

export async function GET() {
  const feed = await pushFeedData();
  return new Response(JSON.stringify(feed), { headers: { "Content-Type": "application/json; charset=utf-8" } });
}
