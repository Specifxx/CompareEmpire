// "TCGplayer ships to you" on single-card pages (owner, 1 January 2027, from the daily ideas). TCGplayer Direct sends singles of Magic, Pokémon
// and Yu-Gi-Oh! abroad at a flat rate per order, import duties paid by the buyer: Canada US$7.99, UK US$9.99, Australia US$15.99 (TCGplayer's help
// page "Buying Internationally from TCGplayer Direct", 34345149616407, read 31 December 2026). Singles only: never say it on a sealed page.
// The server HTML is the plain row; the visitor's browser adds the line. Each country's link carries its own Impact shared id.
import { isRegion, regionFromTimeZone, type Region } from "./regions";

export interface DirectNote {
  note: string;
  sharedId: string;
}

export const DIRECT_ABROAD: Partial<Record<Region, DirectNote>> = {
  ca: { note: "Ships to Canada: TCGplayer Direct, US$7.99 flat, duties extra", sharedId: "dex-ca-card-tcgplayer-direct" },
  uk: { note: "Ships to the UK: TCGplayer Direct, US$9.99 flat, duties extra", sharedId: "dex-uk-card-tcgplayer-direct" },
  au: { note: "Ships to Australia: TCGplayer Direct, US$15.99 flat, duties extra", sharedId: "dex-au-card-tcgplayer-direct" },
};

/** The line for a visitor: their saved region first, else their time zone's. Null anywhere Direct does not ship, or ships at home. */
export function directNote(saved: string | null, tz: string | undefined): DirectNote | null {
  const region = isRegion(saved) ? saved : regionFromTimeZone(tz);
  return (region && DIRECT_ABROAD[region]) || null;
}

/** The Impact link with this shared id in place of the page's own. Anything not an Impact link comes back as it is. */
export function withSharedId(href: string, sharedId: string): string {
  try {
    const u = new URL(href);
    if (!u.searchParams.has("sharedid")) return href;
    u.searchParams.set("sharedid", sharedId);
    return u.toString();
  } catch {
    return href;
  }
}
