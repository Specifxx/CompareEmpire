import { flatSitemapXml, SITEMAP_IDS } from "@/lib/sitemap";
import { cardPricePaths } from "@/lib/card-prices-data";
import { SITE_URL } from "@/lib/site";
import sitemap from "../sitemap";

// EVERY address the site wants read, in one file: what /sitemap.xml was until 2026-12-27, when that became the short list for Google
// (lib/google-core.ts). IndexNow (scripts/indexnow-submit.ts: Bing, and so Copilot, DuckDuckGo and Yahoo) and the import's own check read
// this one, and /llms.txt names it for AI crawlers. robots.txt does not: Google would take it as a second sitemap.
// A failed read throws, so ISR keeps the last good copy (src/app/sitemap.ts).
export const revalidate = 86400;

export async function GET() {
  const parts = await Promise.all(SITEMAP_IDS.map(({ id }) => sitemap({ id })));
  // The card price pages (2027-01-02) are added here alone, last: Google is told of a few lists only (app/sitemap.xml).
  const cards = cardPricePaths().map((p) => ({ url: `${SITE_URL}${p}`, priority: 0.1 }));
  return new Response(flatSitemapXml([...parts.flat(), ...cards]), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
