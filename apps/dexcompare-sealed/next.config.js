/** @type {import('next').NextConfig} */

// Hosts that 301 to the canonical https://dexcompare.io (keep in step with OLD_HOSTS in src/lib/site.ts; tests/host-move.test.ts).
const OLD_HOSTS = ["dexcompare.app", "www.dexcompare.app", "www.dexcompare.io"];

// Safe defaults on every response. The Content-Security-Policy is REPORT-ONLY:
// product photos are hotlinked from ~250 store CDNs, and an enforcing policy
// that is wrong silently blanks them. Report-only never blocks anything; a
// violation shows in the browser console (there is no report endpoint), and the
// audit before switching it to enforce is: browse a few pages, read the console.
const CSP_REPORT_ONLY = [
  "default-src 'self'",
  "img-src https: data:",
  // Google AdSense (only loaded once NEXT_PUBLIC_ADSENSE_CLIENT is set: src/lib/adsense.ts).
  // Google Analytics 4 (src/lib/ga4.ts), only once NEXT_PUBLIC_GA4_ID is set.
  "script-src 'self' 'unsafe-inline' https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.google.com https://*.gstatic.com https://*.adtrafficquality.google https://www.googletagmanager.com https://analytics.tiktok.com",
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  "connect-src 'self' https://riftcompare.com https://api.github.com https://raw.githubusercontent.com https://vitals.vercel-insights.com https://*.googlesyndication.com https://*.google.com https://*.doubleclick.net https://*.adtrafficquality.google https://*.google-analytics.com https://*.analytics.google.com https://www.googletagmanager.com https://analytics.tiktok.com",
  "frame-src https://*.googlesyndication.com https://*.doubleclick.net https://*.google.com https://*.adtrafficquality.google https://*.googleadservices.com https://www.googletagmanager.com",
  "frame-ancestors 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Content-Security-Policy-Report-Only", value: CSP_REPORT_ONLY },
];

// THE PAGES ARE CACHED BY VERCEL'S CDN, NOT ISR (2026-10-17, DEPLOY.md "Caching"). An ISR write is billed per 8 KB of the page
// (~45 units for a product page's HTML + RSC) and every release empties the ISR cache, so each visited page was written again after
// every release: about twenty times what rendering it costs. Every data page is force-dynamic and this header keeps its response at
// the CDN for a day: Vercel-CDN-Cache-Control is read by Vercel's CDN before the page's own `private, no-store` and never reaches the
// browser. The data changes with a release (which empties the CDN) or with an import's live snapshot, which purges the "prices"
// cache tag (src/lib/public-data/live.ts, 2026-12-03). Safe because no page reads a cookie, a header or
// the session: one copy is right for every visitor (tests/cache-ttl.test.ts walks them).
const CDN_CACHE = "public, s-maxage=86400, stale-while-revalidate=86400";
const CDN_PAGES = ["/", "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)", "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/:path*", "/guides/:slug", "/boxing-day", "/price-report", "/price-report.csv", "/events", "/card-scanner", "/card-prices", "/card-prices/:path*", "/forum", "/forum/:path*", "/widgets", "/widgets/:path*", "/push-feed.json", "/alert-feed.json"];

const nextConfig = {
  reactStrictMode: true,
  // The public data files (data/public/, ~25 MB: src/lib/public-data/) ride with every server function, which reads them instead of
  // Neon. Only when the build will read them (PUBLIC_DATA_MODE "files", the default, or "fallback").
  experimental: {
    outputFileTracingIncludes: {
      "/**": [
        ...((process.env.PUBLIC_DATA_MODE || "files").trim().toLowerCase() === "db" ? [] : ["./data/public/**/*.json"]),
        // The product page's Amazon row: ASINs from the daily import, and the prices this build fetched (lib/amazon-live.ts).
        "./data/amazon/*.json",
        "./data/amazon-live/*.json",
        // The set page's chase cards table (lib/chase-cards.ts, 28 KB).
        "./data/cards/chase.json",
        // The launch card galleries (lib/launch-data.ts): one small file per upcoming set.
        "./data/launch/*.json",
        // The card price pages (lib/card-prices-data.ts), ~8 MB.
        "./data/card-prices/**/*.json",
      ],
      // What the link pictures open while they are drawn. The build does not find a file that shared code opens, and a picture without
      // its typeface answers with an error (DECISIONS.md, 2026-12-23; tests/picture-files.test.ts).
      "/og/**": ["./src/app/fonts/*.ttf"],
      "/**/opengraph-image": ["./src/app/fonts/*.ttf"],
      "/og/upc": ["./public/upc/*.jpg"],
    },
  },
  poweredByHeader: false,
  // Product photos are plain <img> tags pointing at each store's own CDN. Never
  // route them through Vercel Image Optimization, which is metered.
  images: { unoptimized: true },
  // The old DexCompare was a singles site. Its section URLs now point at the
  // sealed equivalents in Australia (its home market); old card pages 404.
  // Upper-case region prefixes (/AU) are lowercased by src/middleware.ts: a
  // redirect here matches case-insensitively, so "/AU/:path*" → "/au/:path*"
  // would match /au too and loop.
  async redirects() {
    return [
      // dexcompare.io is the canonical host since 2026-11-17 (lib/site.ts, DECISIONS.md "Moving to dexcompare.io"). Every page
      // of the old hosts 301s to the same path there in ONE hop, before any rule below (an old /sealed then takes its own hop).
      // /api/* is left alone on the old hosts: eBay's account-deletion endpoint is registered at dexcompare.app and a POST
      // through a redirect is not followed. No apex → www rule ever (2026-10-26 outage).
      ...OLD_HOSTS.flatMap((value) => [
        { source: "/", has: [{ type: "host", value }], destination: "https://dexcompare.io/", permanent: true },
        { source: "/:path((?!api/).+)", has: [{ type: "host", value }], destination: "https://dexcompare.io/:path", permanent: true },
      ]),
      // The UPC page was a guide for a few hours (2026-11-13) before it became a hub.
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/guides/pokemon-ultra-premium-collection-price", destination: "/:region/ultra-premium-collections", permanent: true },
      // The longer file some assistants ask for beside /llms.txt (2026-12-22, was a 404).
      { source: "/llms-full.txt", destination: "/llms.txt", permanent: true },
      { source: "/sealed", destination: "/au/sealed", permanent: true },
      { source: "/sealed/:slug", destination: "/au/sealed", permanent: true },
      { source: "/browse", destination: "/au/sealed", permanent: true },
      // /search is the address people and browsers guess for site search (design pass 2026-12-16: it 404ed). The query
      // string rides the redirect, and the sealed list reads ?q= (the WebSite SearchAction target), like MTG Compare's rule.
      { source: "/search", destination: "/au/sealed", permanent: true },
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/search", destination: "/:region/sealed", permanent: true },
      // The short addresses people and assistants try first, each to the page that has the answer (2026-12-23: ChatGPT and Claude opened
      // /us/preorders, /uk/preorders, /eu/preorders and /eu/booster-boxes for a shopper and got a 404). tests/short-addresses.test.ts.
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/:word(preorders|pre-orders|preorder|pre-order)", destination: "/:region/releases", permanent: true },
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/:word(product|products)/:slug", destination: "/:region/p/:slug", permanent: true },
      { source: "/:word(product|products)/:slug", destination: "/us/p/:slug", permanent: true },
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/set/:slug", destination: "/:region/sets/:slug", permanent: true },
      // A kind of product without its /type/ part.
      { source: "/:region(au|us|uk|ca|nz|eu|sg|ae|kr)/:type(booster-boxes|elite-trainer-boxes|pokemon-center-elite-trainer-boxes|booster-bundles|collections|tins|build-and-battle-boxes|build-and-battle-stadiums|blisters|sleeved-boosters|booster-packs|decks|booster-box-cases|elite-trainer-box-cases|booster-bundle-cases|japanese-booster-boxes|japanese-booster-packs)", destination: "/:region/type/:type", permanent: true },
      { source: "/sets", destination: "/au/sets", permanent: true },
      { source: "/sets/:set", destination: "/au/sets/:set", permanent: true },
      { source: "/stores", destination: "/au/stores", permanent: true },
      { source: "/restock", destination: "/au", permanent: true },
      { source: "/restock/:slug", destination: "/au", permanent: true },
      { source: "/deals", destination: "/au/deals", permanent: true },
      // The old value checker, still Bing's top DexCompare page on 2026-11-08 (it 404ed): the sealed value checker tool.
      { source: "/card-value", destination: "/au/tools/value-checker", permanent: true },
      { source: "/bulk-pricer", destination: "/au/tools/value-checker", permanent: true },
      // The old site's guides and blog posts whose subject the sealed site now covers, each to the page that answers it. Only
      // slugs that existed under that prefix (apps/dexcompare/src/lib/articles.ts: category "guide" → /guides, "blog" → /blog)
      // are mapped; tests/guides.test.ts checks every one. They come before the blanket rule below, which matches /guides too.
      { source: "/guides", destination: "/au/guides", permanent: true },
      { source: "/guides/pokemon-sealed-products-explained", destination: "/au/guides/pokemon-sealed-products-explained", permanent: true },
      { source: "/guides/where-to-buy-pokemon-cards", destination: "/au/stores", permanent: true },
      { source: "/guides/how-to-buy-pokemon-sealed-product-for-less", destination: "/au/cheapest-packs", permanent: true },
      { source: "/guides/pokemon-card-sets-and-eras-explained", destination: "/au/sets", permanent: true },
      { source: "/blog", destination: "/au/guides", permanent: true },
      { source: "/blog/are-booster-boxes-worth-it", destination: "/au/guides/are-pokemon-booster-boxes-worth-it", permanent: true },
      { source: "/blog/cheapest-way-to-buy-pokemon-cards", destination: "/au/cheapest-packs", permanent: true },
      { source: "/blog/pokemon-30th-celebration-preorder-guide", destination: "/au/sets/30th-celebration", permanent: true },
      { source: "/blog/pitch-black-preorder-guide", destination: "/au/sets/pitch-black", permanent: true },
      { source: "/blog/chaos-rising-restock-playbook", destination: "/au/sets/chaos-rising", permanent: true },
      // The singles-only guides (grading, fakes, rarities, card values) have no sealed equivalent: the About page. Keep this last.
      // It skips the guides that live at /guides/<slug> now, the ones that compare every market at once
      // (src/app/(site)/guides/[slug]: "pokemon-booster-box-prices-by-country"): a redirect runs before the page would.
      { source: "/guides/:path((?!pokemon-booster-box-prices-by-country$).*)", destination: "/about", permanent: true },
    ];
  },
  // The shared account and alert service, on THIS site's own address (owner, 2026-11-19: sign-in never sends a visitor to another
  // site). Vercel proxies these three paths to the service; the browser's address bar never leaves this site. Only these paths.
  async rewrites() {
    return [
      { source: "/account-service/alerts/:path(confirm|manage|unsubscribe)", destination: "https://riftcompare.com/api/sister-alerts/:path" },
      { source: "/account-service/oauth/:provider(google|discord)", destination: "https://riftcompare.com/api/sister-premium/oauth/:provider" },
      { source: "/account-service/oauth/:provider(google|discord)/callback", destination: "https://riftcompare.com/api/auth/oauth/:provider/callback" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // The embeddable widgets (DECISIONS.md, "Free price widgets", 2026-11-02) are framed on other sites: these two
      // override the SAMEORIGIN and report-only frame-ancestors above, for /widgets/:path+ only (never /widgets itself).
      { source: "/widgets/:path+", headers: [{ key: "X-Frame-Options", value: "ALLOWALL" }, { key: "Content-Security-Policy", value: "frame-ancestors *" }] },
      ...CDN_PAGES.map((source) => ({ source, headers: [{ key: "Vercel-CDN-Cache-Control", value: CDN_CACHE }] })),
      // Every response the CDN holds (pages and the CDN-cached API answers) carries the cache tag the import purges when new prices
      // are live without a release (src/lib/public-data/live.ts, owner 2026-12-03). The CDN reads the tag and strips it.
      // Not the share images (/og/...): a PNG costs 1.4-2 s of CPU and ~400 KB to draw, and each import purge redrew every one a
      // crawler or chat app asked for again (Vercel cost pass, 18 Dec 2026). They keep their own CDN life (a day to a week).
      { source: "/:path((?!_next/|og/).*)", headers: [{ key: "Vercel-Cache-Tag", value: "prices" }] },
      // /giveaway rolls to the next round and shows the winner by itself (owner, 2026-12-03): force-dynamic, held six hours by the CDN.
      { source: "/giveaway", headers: [{ key: "Vercel-CDN-Cache-Control", value: "public, s-maxage=21600, stale-while-revalidate=86400" }] },
    ];
  },
};

module.exports = nextConfig;
