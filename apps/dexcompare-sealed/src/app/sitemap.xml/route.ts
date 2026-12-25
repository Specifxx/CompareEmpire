import { flatSitemapXml, SITEMAP_IDS } from "@/lib/sitemap";
import sitemap from "../sitemap";

// ONE FILE WITH EVERY URL, not an index (2026-12-25, DECISIONS.md "One flat sitemap"). This was an index of /sitemap/<n>.xml, and
// Google fetched the index within a second of each submission but left the files it names "pending", never read, and pages the files list were "unknown to Google".
// The sister sites whose sitemap Google reads daily serve their URLs in the file itself. The /sitemap/<n>.xml files still answer (they
// were submitted), but nothing names them. A failed read throws, so ISR keeps the last good copy (src/app/sitemap.ts).
export const revalidate = 86400;

export async function GET() {
  const ids = SITEMAP_IDS;
  const parts = await Promise.all(ids.map(({ id }) => sitemap({ id })));
  return new Response(flatSitemapXml(parts.flat()), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
