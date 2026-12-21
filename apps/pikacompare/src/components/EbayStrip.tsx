// A product page's other eBay listings (after the one in the price table): the same DexCompare-imported listings, retagged.
import OutboundLink from "./OutboundLink";
import type { Product } from "@/lib/data";
import { ebaySearchUrl, retagListing } from "@/lib/links";
import { money, REGION_LIST } from "@/lib/regions";

export default function EbayStrip({ p }: { p: Product }) {
  return (
    <section className="ebay-finds">
      <h2>
        More of this on eBay <span className="ad">Ad</span>
      </h2>
      {REGION_LIST.map((r) => {
        const list = (p.regions[r]?.ebay ?? []).slice(1).flatMap((l) => {
          const href = retagListing(l.url, r, "product-ebay-strip");
          return href ? [{ ...l, href }] : [];
        });
        return (
          <div key={r} className={`rp rp-${r}`}>
            {list.length ? (
              <div className="strip">
                {list.map((l) => (
                  <OutboundLink key={l.href} href={l.href} retailer="ebay" placement="product-ebay-strip" paid product={p.slug} className="find">
                    {l.image ? <img src={l.image} alt="" loading="lazy" width={160} height={160} /> : null}
                    <span className="find-title">{l.title}</span>
                    <span className="find-price">
                      {money(l.cents, r)}
                      <small>{l.shipCents === 0 ? " free postage" : l.shipCents ? ` + ${money(l.shipCents, r)} postage` : " + postage"}</small>
                    </span>
                  </OutboundLink>
                ))}
              </div>
            ) : null}
            <div className="chips">
              <OutboundLink href={ebaySearchUrl(p.name, r, "product-ebay-strip")} retailer="ebay" placement="product-ebay-strip" paid product={p.slug} className="chip">
                See every {p.name} listing on eBay
              </OutboundLink>
            </div>
          </div>
        );
      })}
    </section>
  );
}
