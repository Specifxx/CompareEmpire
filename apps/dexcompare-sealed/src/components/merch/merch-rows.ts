// The price rows of a merch item (lib/merch.ts), built on the server: TCGplayer's supplies search first for a card accessory (US), then eBay
// (the daily pass's cheapest listing in the US, else a tagged search), then Amazon (its own listing; Amazon's price only on the item page,
// from lib/merch-amazon.ts, never here). Every row is a paid link, labelled Ad, and its link text is "link".
import type { MerchItem } from "@/content/merch";
import { ebayQuerySearchUrl, ebayRetailer, tcgplayerSuppliesSearchUrl, TCGPLAYER_RETAILER, type Placement } from "@/lib/affiliate";
import { amazonFor, amazonLabel, type AmazonPlacement } from "@/lib/amazon";
import { merchEbayQuery, merchProductKey, type MerchEbayRow } from "@/lib/merch";
import type { Region } from "@/lib/regions";

export interface MerchRowEbay {
  kind: "ebay";
  label: string;
  href: string;
  placement: Placement;
  /** a real listing: its price, postage and title; absent for the search */
  row?: MerchEbayRow;
}
export interface MerchRowAmazon {
  kind: "amazon";
  label: string;
  href: string;
  placement: AmazonPlacement;
  hasAsin: boolean;
}
export interface MerchRowTcg {
  kind: "tcgplayer";
  label: string;
  href: string;
  placement: Placement;
}
export type MerchRow = MerchRowEbay | MerchRowAmazon | MerchRowTcg;

/** The Amazon link: the item's own listing when we know its ASIN, else a tagged search for its words. */
export function merchAmazonSearch(region: Region, item: MerchItem, placement: AmazonPlacement): string | null {
  const a = amazonFor(region);
  if (!a) return null;
  const u = new URL(`https://${a.host}/s`);
  u.searchParams.set("k", item.q);
  u.searchParams.set("tag", a.tag);
  u.searchParams.set("ascsubtag", `dex-${region}-${placement}`);
  return u.toString();
}

export function merchRows(o: { item: MerchItem; region: Region; ebay: MerchEbayRow[]; amazonHref?: string | null; on: "page" | "quickview" }): MerchRow[] {
  const { item, region, on } = o;
  const ebayPlacement: Placement = on === "page" ? "merch-ebay" : "merch-quickview-ebay";
  const amazonPlacement: AmazonPlacement = on === "page" ? "merch-amazon" : "merch-amazon-quickview";
  const rows: MerchRow[] = [];
  // TCGplayer first, then eBay, then Amazon (owner, 2027-01-02).
  if (item.cat === "card-accessories") rows.push({ kind: "tcgplayer", label: TCGPLAYER_RETAILER, href: tcgplayerSuppliesSearchUrl(item.q, region, "merch-tcgplayer"), placement: "merch-tcgplayer" });
  const shown = on === "page" ? o.ebay : o.ebay.slice(0, 1);
  if (shown.length) for (const row of shown) rows.push({ kind: "ebay", label: ebayRetailer(region), href: row.url, placement: ebayPlacement, row });
  else rows.push({ kind: "ebay", label: ebayRetailer(region), href: ebayQuerySearchUrl(merchEbayQuery(item), region, ebayPlacement), placement: ebayPlacement });
  const amazon = o.amazonHref ?? merchAmazonSearch(region, item, amazonPlacement);
  if (amazon) rows.push({ kind: "amazon", label: amazonLabel(region), href: amazon, placement: amazonPlacement, hasAsin: !!o.amazonHref });
  return rows;
}

export const merchItemKey = merchProductKey;
