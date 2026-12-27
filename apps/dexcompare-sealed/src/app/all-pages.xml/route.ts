import { flatSitemapXml, SITEMAP_IDS } from "@/lib/sitemap";
import sitemap from "../sitemap";

// EVERY address the site wants read, in one file: what /sitemap.xml was until 2026-12-27, when that became the short list for Google
// (lib/google-core.ts). IndexNow (scripts/indexnow-submit.ts: Bing, and so Copilot, DuckDuckGo and Yahoo) and the import's own check read
// this one, and /llms.txt names it for AI crawlers. robots.txt does not: Google would take it as a second sitemap.
// A failed read throws, so ISR keeps the last good copy (src/app/sitemap.ts).
export const revalidate = 86400;

export async function GET() {
  const parts = await Promise.all(SITEMAP_IDS.map(({ id }) => sitemap({ id })));
  return new Response(flatSitemapXml(parts.flat()), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
