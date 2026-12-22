// The five regions PikaCompare shows. Every price on a page is rendered once per region and CSS shows the visitor's
// (html[data-r], set before paint by REGION_BOOT in app/layout.tsx): one static file per page, whatever the region.
// Prices are each region's own stores' prices in their own currency: never converted (network rule).
export type Region = "us" | "uk" | "ca" | "au" | "eu";
export type Market = "US" | "UK" | "CA" | "AU" | "EU";

export interface RegionInfo {
  region: Region;
  market: Market;
  name: string;
  /** The name after "in" ("in the United States"). */
  inName: string;
  currency: string;
  locale: string;
  ebayHost: string;
  ebayFeed: string; // Dex's eBay feed prefix for this region
}

export const REGIONS: Record<Region, RegionInfo> = {
  us: { region: "us", market: "US", name: "United States", inName: "the United States", currency: "USD", locale: "en-US", ebayHost: "www.ebay.com", ebayFeed: "EBAY_US" },
  uk: { region: "uk", market: "UK", name: "United Kingdom", inName: "the United Kingdom", currency: "GBP", locale: "en-GB", ebayHost: "www.ebay.co.uk", ebayFeed: "EBAY_GB" },
  ca: { region: "ca", market: "CA", name: "Canada", inName: "Canada", currency: "CAD", locale: "en-CA", ebayHost: "www.ebay.ca", ebayFeed: "EBAY_CA" },
  au: { region: "au", market: "AU", name: "Australia", inName: "Australia", currency: "AUD", locale: "en-AU", ebayHost: "www.ebay.com.au", ebayFeed: "EBAY_AU" },
  eu: { region: "eu", market: "EU", name: "Europe", inName: "Europe", currency: "EUR", locale: "en-IE", ebayHost: "www.ebay.de", ebayFeed: "EBAY_DE" },
};

export const REGION_LIST: Region[] = ["us", "uk", "ca", "au", "eu"];

export function money(cents: number, region: Region): string {
  const r = REGIONS[region];
  const whole = cents % 100 === 0;
  const s = new Intl.NumberFormat(r.locale, {
    style: "currency",
    currency: r.currency,
    currencyDisplay: region === "us" || region === "uk" || region === "eu" ? "narrowSymbol" : "symbol",
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
  return s;
}

/**
 * Picks the visitor's region before first paint: their own saved choice, else a guess from the time zone, else the US.
 * Inlined in <head>; no request is read (static export), so this is the only place a region is decided.
 */
export const REGION_BOOT = `(function(){try{var d=document.documentElement,r=localStorage.getItem("pika-region");if(!/^(us|uk|ca|au|eu)$/.test(r||"")){var z=(Intl.DateTimeFormat().resolvedOptions().timeZone||"");r=/^Australia\\//.test(z)?"au":/^Europe\\/London/.test(z)?"uk":/^America\\/(Toronto|Vancouver|Edmonton|Winnipeg|Halifax|Regina|St_Johns|Montreal)/.test(z)?"ca":/^Europe\\//.test(z)?"eu":"us"}d.setAttribute("data-r",r)}catch(e){}})();`;
