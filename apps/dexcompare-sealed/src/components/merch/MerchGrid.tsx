// The merch hub's tiles: each links to the item's page (its photo from the daily eBay pass when there is one), says what eBay's
// cheapest new listing costs in the US, and opens a quick view. Server component; the quick view is a client island.
import Link from "next/link";
import { MERCH_CATEGORY_BY_SLUG, type MerchItem } from "@/content/merch";
import { dayMonthYear, money } from "@/lib/format";
import { merchPath, merchProductKey } from "@/lib/merch";
import { merchEbayFor } from "@/lib/merch-data";
import { REGIONS, type Region } from "@/lib/regions";
import { merchRows } from "./merch-rows";
import { MerchQuickView } from "./MerchQuickView";

export function MerchGrid({ items, region, headingLevel = 3 }: { items: readonly MerchItem[]; region: Region; headingLevel?: 2 | 3 }) {
  const market = REGIONS[region].market;
  const H = headingLevel === 2 ? "h2" : "h3";
  return (
    <ul className="grid grid-cols-2 gap-x-3 gap-y-7 sm:gap-x-5 sm:gap-y-10 md:grid-cols-3 lg:grid-cols-4">
      {items.map((item) => {
        const ebay = merchEbayFor(item.slug, region);
        const top = ebay?.rows[0];
        const href = merchPath(region, item.cat, item.slug);
        const checked = ebay ? dayMonthYear(ebay.at) : null;
        return (
          <li key={item.slug} className="flex flex-col">
            <Link href={href} prefetch={false} className="group pc-link">
              <div className="plate pc-plate">
                {top ? <img src={top.img} alt={item.name} loading="lazy" decoding="async" className="pc-img" /> : <div className="pc-noimg">{MERCH_CATEGORY_BY_SLUG.get(item.cat)?.name}</div>}
              </div>
              <div className="card-body pc-body">
                <H className="pc-name">{item.name}</H>
                <div className="mt-auto">
                  {top ? (
                    <p className="pc-row">
                      <span className="flex min-w-0 items-baseline gap-1.5">
                        <span className="text-xs font-medium text-muted">eBay from</span>
                        <span className="pc-price">{money(top.cents, market)}</span>
                      </span>
                    </p>
                  ) : (
                    <p className="pc-row text-xs font-medium text-muted">Compare Amazon and eBay</p>
                  )}
                </div>
              </div>
            </Link>
            <MerchQuickView name={item.name} blurb={item.blurb} href={href} rows={merchRows({ item, region, ebay: ebay?.rows ?? [], on: "quickview" })} region={region} product={merchProductKey(item.slug)} checked={checked} />
          </li>
        );
      })}
    </ul>
  );
}
