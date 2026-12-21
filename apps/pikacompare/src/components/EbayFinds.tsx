// "eBay finds": real new Buy It Now listings for the products on a page, read by DexCompare's daily import (no eBay call of our
// own), retagged pika-<region>-<placement>. Labelled Ad; never "the cheapest"; a region with no listing shows tagged searches.
import OutboundLink from "./OutboundLink";
import type { Product } from "@/lib/data";
import { ebaySearchUrl, retagListing, type Placement } from "@/lib/links";
import { money, REGION_LIST, REGIONS, type Region } from "@/lib/regions";

export interface Find {
  href: string;
  title: string;
  image: string | null;
  cents: number;
  shipCents: number | null;
  slug: string;
}

export function findsFor(products: Product[], region: Region, placement: Placement, n: number): Find[] {
  const out: Find[] = [];
  for (const p of products) {
    const l = p.regions[region]?.ebay[0];
    if (!l) continue;
    const href = retagListing(l.url, region, placement);
    if (href) out.push({ href, title: l.title, image: l.image ?? p.image, cents: l.cents, shipCents: l.shipCents, slug: p.slug });
    if (out.length >= n) break;
  }
  return out;
}

export default function EbayFinds({ products, placement, title, searches }: { products: Product[]; placement: Placement; title: string; searches: string[] }) {
  return (
    <section className="ebay-finds">
      <h2>
        {title} <span className="ad">Ad</span>
      </h2>
      {REGION_LIST.map((r) => {
        const finds = findsFor(products, r, placement, 8);
        return (
          <div key={r} className={`rp rp-${r}`}>
            {finds.length ? (
              <div className="strip">
                {finds.map((f) => (
                  <OutboundLink key={f.href} href={f.href} retailer="ebay" placement={placement} paid product={f.slug} className="find">
                    {f.image ? <img src={f.image} alt="" loading="lazy" width={160} height={160} /> : null}
                    <span className="find-title">{f.title}</span>
                    <span className="find-price">
                      {money(f.cents, r)}
                      <small>{f.shipCents === 0 ? " free postage" : f.shipCents ? ` + ${money(f.shipCents, r)} postage` : " + postage"}</small>
                    </span>
                  </OutboundLink>
                ))}
              </div>
            ) : null}
            <div className="chips">
              {searches.map((q) => (
                <OutboundLink key={q} href={ebaySearchUrl(q, r, placement)} retailer="ebay" placement={placement} paid className="chip">
                  Search eBay: {q}
                </OutboundLink>
              ))}
            </div>
            <p className="fine">New, Buy It Now listings on {REGIONS[r].ebayHost.replace(/^www\./, "")}, checked in the last day. Affiliate links.</p>
          </div>
        );
      })}
    </section>
  );
}
