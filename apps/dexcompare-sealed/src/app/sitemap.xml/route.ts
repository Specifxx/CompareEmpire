import { coreProductPaths } from "@/lib/google-core-data";
import { flatSitemapXml, googleSitemap, SITEMAP_IDS } from "@/lib/sitemap";
import sitemap from "../sitemap";

// THE SHORT LIST: the pages Google is asked to index (lib/google-core.ts, 2026-12-27), about 200. It held every address (1,730) until
// then; those are in /all-pages.xml, which the other engines are told about. One flat file, not an index (2026-12-25, DECISIONS.md "One
// flat sitemap"): Google fetched the index but never the files it named. A failed read throws, so ISR keeps the last good copy.
export const revalidate = 86400;

export async function GET() {
  const [products, ...parts] = await Promise.all([coreProductPaths(), ...SITEMAP_IDS.map(({ id }) => sitemap({ id }))]);
  return new Response(flatSitemapXml(googleSitemap(parts.flat(), products)), { headers: { "content-type": "application/xml; charset=utf-8" } });
}
