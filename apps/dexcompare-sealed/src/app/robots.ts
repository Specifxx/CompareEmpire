import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/site";

// Backlink, data and minor-engine crawlers that render page after page of the
// long tail for someone else's index and send no visitors (2026-10-16, as on
// RiftCompare). A bot that ignores robots.txt needs the Vercel Firewall instead.
// META AI IS ALLOWED (owner, 2026-12-13: "we need to get visitors from gemini, claude, muse, grok, etc. as well"). Meta's crawler
// (meta-externalagent) feeds Meta AI and its Muse agent, which already send us visitors (l.meta.ai in Vercel's referrers) while
// it was blocked here for cost since 2026-10. It is a heavy crawler, so where a site has a long tail of card pages it keeps
// off those (each fetch there is a billed render) and reads everything a buyer acts on: sealed, product, set and guide pages.
const BLOCKED_BOTS = [
  "Bytespider",
  "MJ12bot", "DotBot", "PetalBot", "DataForSeoBot", "BLEXBot", "Barkrowler", "serpstatbot", "SeekportBot", "ImagesiftBot", "Timpibot",
];

// THE HEAVY CRAWLERS STAY OFF THE SINGLE CARDS (2027-01-01, with the card pages' opening to ChatGPT and Bing): on TCG Prices these made most
// of the billed card renders (ExaSearchBot 75k requests in a day, meta-webindexer 18k in 12 hours, 21 Dec 2026). The same rule as there:
// they read everything else, the hub and each set's card list included. A crawler that matches its own group ignores "*", so the group
// repeats the "*" rules.
export const LONG_TAIL_BOTS = ["meta-externalagent", "Meta-ExternalAgent", "meta-webindexer", "ExaSearchBot"];
export const CARD_PAGES = "/card-prices/*/*";

// QUERY-STRING URLS ARE NOT CRAWLED (2026-10-16). No page reads a query string
// and no sitemap URL carries one, so a ?utm_ / ?ref= variant is the same page
// fetched again. The Allows keep what a crawler needs that does carry a query:
// Next's assets (?dpl=; without them Google cannot render a page), the share
// images and the icon. The longest matching rule wins, so each beats "/*?".
// A shared link (utm_source=share, lib/share-link.ts) too: X and Reddit fetch its preview and obey robots.txt.
const QUERY_ALLOWS = ["/_next/", "/og/", "/*opengraph-image", "/icon", "/*utm_source=share"];

// /sitemap.xml is one flat file with the pages Google is asked to index (lib/google-core.ts); every other engine hears about the whole
// site through IndexNow and /all-pages.xml, which is not named here because Google would read it too.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      // /go is the first-party click redirect (src/app/go/route.ts): never a page to crawl.
      { userAgent: "*", allow: ["/", ...QUERY_ALLOWS], disallow: ["/api/", "/go", "/*?"] },
      { userAgent: LONG_TAIL_BOTS, allow: ["/", ...QUERY_ALLOWS], disallow: ["/api/", "/go", "/*?", CARD_PAGES] },
      { userAgent: BLOCKED_BOTS, disallow: "/" },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
