// THE GOOGLE CORE (2026-12-27, DECISIONS.md "Google sees a small site"). Google takes this whole site in and out of its results within a
// day or two (604 impressions on 12 Dec, 34 on 15 Dec, 691 on 18 Dec, 24 on 25 Dec 2026): it judges the site, not the page. 1,205 of the
// 1,730 addresses in the sitemap had never been shown in 90 days. So Google is asked to look at the pages that have something of their
// own to say, about 200, and at nothing else. Every other page stays live, linked and open to every other engine: ChatGPT, Bing (Copilot,
// DuckDuckGo, Yahoo), Brave and the rest never see a difference (lib/seo.ts `noindex: "google"`, never `noindex: true`).
//
// ONE RULE, read by the page's robots tag and hreflang (lib/seo.ts pageMeta, regionAlternates) and by /sitemap.xml, so they cannot
// disagree. The full list of addresses is /all-pages.xml: IndexNow reads that one.
// Pure, and light: lib/seo.ts imports it. To undo everything at once: GOOGLE_CORE_ONLY = false.
import { HEADLINE_TYPES, productTier, type TierStat } from "./index-tiers";
import { SET_BY_CODE, SETS } from "./sets";

export const GOOGLE_CORE_ONLY = true;

/** The country whose pages Google is asked to index in full; the others keep a home page (and Australia its own guides). */
export const CORE_REGION = "us";
export const CORE_HOMES: readonly string[] = ["us", "ca", "uk", "au"];

/** The US section pages that say something no shop's page does. "" is the region's home. */
export const CORE_SECTIONS: readonly string[] = [
  "",
  "sealed",
  "sets",
  "releases",
  "deals",
  "cheapest-packs",
  "price-moves",
  "market",
  "box-value",
  "out-of-print",
  "in-stock-at-msrp",
  "missed-the-drawing",
  "ultra-premium-collections",
  "compare-pokemon-card-prices",
  "january-sales",
  "lunar-new-year",
  "guides",
  "tools",
];

/** The type pages (lib/sealed-title.ts slugs) of the products people search for by name. */
export const CORE_TYPES: readonly string[] = ["booster-boxes", "elite-trainer-boxes", "pokemon-center-elite-trainer-boxes", "booster-bundles", "booster-packs"];

/**
 * Products people search for by name that the rule below cannot see (2026-12-30): they belong to no set, or are a kind of box it leaves out.
 * Hand-picked from Google Trends' rising searches, a handful at most, and each still needs enough shops to compare. Take one out when its
 * search has died down.
 */
export const CORE_PRODUCTS: readonly string[] = ["unova-heavy-hitters-premium-collection", "30th-celebration-binder-collection-wave-2"];

/** A set counts as current this long after its release (and from the day it is announced). */
export const CORE_SET_MONTHS = 24;

const monthsBefore = (today: string, months: number): string => {
  const d = new Date(`${today}T00:00:00Z`);
  d.setUTCMonth(d.getUTCMonth() - months);
  return d.toISOString().slice(0, 10);
};
const utcToday = () => new Date().toISOString().slice(0, 10);
const current = (releaseDate: string | undefined, today: string): boolean => !!releaseDate && releaseDate >= monthsBefore(today, CORE_SET_MONTHS);

/** A guide about Australia's shops: Australia's copy is the one for Google, every other guide's is the US one. */
const AUSTRALIAN = /austral/;
/** A guide to a British chain (content/guides/retailers.ts): offered in the UK alone. */
const BRITISH = /^pokemon-cards-(at-smyths|at-argos|amazon-uk-invitations)$/;

/**
 * Is the page at `path` ("/us/sets/delta-reign") in the core? A path does not say which set or type a product is, so every US product page
 * answers true here and its own page and the sitemap ask productInGoogleCore. Pages with no region ("/", "/about", "/price-report") are in.
 */
export function pathInGoogleCore(path: string, today = utcToday()): boolean {
  if (!GOOGLE_CORE_ONLY) return true;
  const [region = "", section = "", slug = "", ...rest] = path.split(/[?#]/)[0].split("/").filter(Boolean);
  if (!/^[a-z]{2}$/.test(region)) return true;
  if (!section) return CORE_HOMES.includes(region);
  if (section === "guides" && slug) return region === (AUSTRALIAN.test(slug) ? "au" : BRITISH.test(slug) ? "uk" : CORE_REGION);
  if (region !== CORE_REGION || rest.length) return false;
  if (!slug) return CORE_SECTIONS.includes(section);
  switch (section) {
    case "p":
    case "tools":
    case "preorders":
      return true;
    case "type":
      return CORE_TYPES.includes(slug);
    case "sets":
      return current(SETS.find((s) => s.slug === slug)?.releaseDate, today);
    default:
      return false;
  }
}

/** A product page in the core: in the US, a headline product (box, ETB, bundle, UPC) of a current set that enough shops list to compare. */
export function productInGoogleCore(region: string, p: { slug?: string; productType: string; setCode: string | null }, s: TierStat | null | undefined, today = utcToday()): boolean {
  if (!GOOGLE_CORE_ONLY) return true;
  if (region !== CORE_REGION || !s) return false;
  if (p.slug && CORE_PRODUCTS.includes(p.slug)) return productTier(s, p.productType) === "strong";
  if (!p.setCode || !HEADLINE_TYPES.includes(p.productType)) return false;
  return productTier(s, p.productType) === "strong" && current(SET_BY_CODE.get(p.setCode)?.releaseDate, today);
}
