import type { MetadataRoute } from "next";
import { ARTICLES } from "@/lib/articles";
import { catalogue } from "@/lib/data";
import { GUIDES } from "@/lib/gifts";
import { SITE } from "@/lib/site";

// Only the pages that are PikaCompare's own writing: home, gift guides, parent guides, About. Product pages and the finder are
// noindex (they mirror DexCompare's catalogue) and never listed here. tests/rules.test.ts.
export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const lastModified = new Date(catalogue().generatedAt);
  const paths = ["/", "/guides", "/about", ...GUIDES.map((g) => `/gifts/${g.slug}`), ...ARTICLES.map((a) => `/guides/${a.slug}`)];
  return paths.map((p) => ({ url: new URL(p, SITE.url).toString(), lastModified }));
}
