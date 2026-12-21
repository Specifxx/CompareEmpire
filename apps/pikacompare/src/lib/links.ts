// Every outbound link PikaCompare makes. Pure: shipped to the browser too.
//
// The network's own affiliate accounts, the same ones DexCompare uses (no new account, key or variable):
//   - eBay Partner Network, ONE campaign (5339155912), customid "pika-<region>-<placement>" so EPN's report tells the sites apart.
//     PikaCompare has NO eBay API quota: its eBay rows are DexCompare's already-imported listings (retagged) or a tagged search.
//   - TCGplayer through Impact (DexCompare's deep link), sharedid "pika-<region>-<placement>".
//   - Amazon Associates, each store's own hard-coded tag, ascsubtag "pika-<region>-<placement>". Amazon rows never show a price:
//     the only Amazon prices allowed are the Creators API's, and this site has none (network rule).
// Store links go out untouched.
import { REGIONS, type Region } from "./regions";

export const EBAY_CAMPAIGN_ID = "5339155912";
export const TCGPLAYER_IMPACT_LINK = "https://partner.tcgplayer.com/c/7385758/1780961/21018";

export type Placement =
  | "product-table" // a product page's price table
  | "product-ebay-strip" // a product page's "More on eBay" listings
  | "tile" // a product tile's paid line
  | "home-ebay" // the home page's eBay finds
  | "guide-ebay" // a gift guide's eBay finds
  | "guide-search" // a gift guide's closing "search more" buttons
  | "header"; // the header's eBay / TCGplayer links

const EPN: Record<string, { mkrid: string; siteid: string }> = {
  "www.ebay.com.au": { mkrid: "705-53470-19255-0", siteid: "15" },
  "www.ebay.com": { mkrid: "711-53200-19255-0", siteid: "0" },
  "www.ebay.co.uk": { mkrid: "710-53481-19255-0", siteid: "3" },
  "www.ebay.ca": { mkrid: "706-53473-19255-0", siteid: "2" },
  "www.ebay.de": { mkrid: "707-53477-19255-0", siteid: "77" },
};

export function subId(region: Region, placement: Placement): string {
  return `pika-${region}-${placement}`;
}

/** Words to search for: the product name without store notes, "Pokemon" once. */
export function searchTerms(name: string): string {
  const q = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\[[^\]]*\]|\([^)]*\)/g, " ")
    .replace(/\b(?:pre-?order|limit \d+.*|sealed)\b/gi, " ")
    .replace(/[^\p{L}\p{N}&'.:+ -]+/gu, " ")
    .replace(/\s+-\s+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return /\bpokemon\b/i.test(q) ? q : `Pokemon ${q}`.trim();
}

/** A tagged eBay Buy It Now search on the region's eBay. */
export function ebaySearchUrl(query: string, region: Region, placement: Placement, sealed = true): string {
  const host = REGIONS[region].ebayHost;
  const epn = EPN[host];
  const u = new URL(`https://${host}/sch/i.html`);
  const q = searchTerms(query);
  u.searchParams.set("_nkw", sealed ? `${q} sealed` : q);
  u.searchParams.set("LH_BIN", "1");
  u.searchParams.set("mkevt", "1");
  u.searchParams.set("mkcid", "1");
  u.searchParams.set("mkrid", epn.mkrid);
  u.searchParams.set("siteid", epn.siteid);
  u.searchParams.set("campid", EBAY_CAMPAIGN_ID);
  u.searchParams.set("toolid", "10001");
  u.searchParams.set("customid", subId(region, placement));
  return u.toString();
}

const isEbayHost = (h: string) => Object.prototype.hasOwnProperty.call(EPN, h.toLowerCase());

/**
 * One of DexCompare's imported eBay item links, retagged for PikaCompare: https, an eBay host, ONE /itm/ page, our campaign,
 * customid set to ours (as FabCompare does with TCG Prices' listings). Anything else is null and the row falls back to a search.
 */
export function retagListing(url: string, region: Region, placement: Placement): string | null {
  if (typeof url !== "string" || url.length > 2048 || /[\s\u0000-\u001f]/.test(url)) return null;
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || u.username || u.password || u.port || !isEbayHost(u.hostname)) return null;
  if (!/^\/itm\/(?:[A-Za-z0-9%._~-]{1,120}\/)?\d{1,15}\/?$/.test(u.pathname)) return null;
  if (u.searchParams.get("campid") !== EBAY_CAMPAIGN_ID) return null;
  u.searchParams.set("customid", subId(region, placement));
  return u.toString();
}

/** A tcgplayer.com product URL wrapped in the Impact deep link; any other URL comes back null. */
export function tcgplayerUrl(url: string, region: Region, placement: Placement): string | null {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return null;
  }
  if (u.protocol !== "https:" || !/(?:^|\.)tcgplayer\.com$/i.test(u.hostname)) return null;
  return `${TCGPLAYER_IMPACT_LINK}?u=${encodeURIComponent(u.toString())}&sharedid=${encodeURIComponent(subId(region, placement))}`;
}

/** A TCGplayer search for Pokémon sealed product, wrapped (no matched product). */
export function tcgplayerSearchUrl(query: string, region: Region, placement: Placement): string {
  const u = new URL("https://www.tcgplayer.com/search/pokemon/product");
  u.searchParams.set("productLineName", "pokemon");
  u.searchParams.set("q", searchTerms(query).replace(/^Pokemon\s+/i, ""));
  u.searchParams.set("ProductTypeName", "Sealed Products");
  return tcgplayerUrl(u.toString(), region, placement)!;
}

/** Each Amazon store's own Associates tag (the same hard-coded tags as DexCompare). */
export const AMAZON: Record<Region, { host: string; label: string; tag: string }> = {
  us: { host: "www.amazon.com", label: "Amazon US", tag: "riftcompare-20" },
  uk: { host: "www.amazon.co.uk", label: "Amazon UK", tag: "compareempi03-21" },
  ca: { host: "www.amazon.ca", label: "Amazon CA", tag: "compareempire-20" },
  au: { host: "www.amazon.com.au", label: "Amazon AU", tag: "dexcompare-22" },
  eu: { host: "www.amazon.de", label: "Amazon DE", tag: "compareempire-21" },
};

const isAsin = (v: string | null | undefined): v is string => !!v && /^[A-Z0-9]{10}$/.test(v);

/** The product on the region's Amazon (its ASIN when DexCompare found one, else a search), tagged. Never a price. */
export function amazonUrl(region: Region, name: string, asin: string | null | undefined, placement: Placement): string {
  const a = AMAZON[region];
  const u = new URL(isAsin(asin) ? `https://${a.host}/dp/${asin}` : `https://${a.host}/s`);
  if (!isAsin(asin)) u.searchParams.set("k", searchTerms(name));
  u.searchParams.set("tag", a.tag);
  u.searchParams.set("ascsubtag", subId(region, placement));
  return u.toString();
}

export const AFFILIATE_NOTE = "Some links are affiliate links: we may earn a small commission, at no cost to you.";
