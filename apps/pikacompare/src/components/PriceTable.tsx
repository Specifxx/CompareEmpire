// A product's price table in one region. Network rules (5 Dec): the paid rows (eBay, TCGplayer, Amazon) sit at the TOP as
// ordinary rows with a small Ad tag, never "the cheapest"; the store rows below are sorted by price and the cheapest store
// carries the only Best price tag. The last column's link text is exactly "link". Ten stores show, the rest fold away.
//
// eBay without quota: the eBay row is the product's own new listing that DexCompare's import already read (retagged pika-…),
// else a tagged search showing our labelled estimate (just under the cheapest store). Amazon never shows a price here: the
// only Amazon prices allowed are the Creators API's, and this site has none.
import OutboundLink from "./OutboundLink";
import type { Product } from "@/lib/data";
import { ebayEstimate } from "@/lib/data";
import { amazonUrl, ebaySearchUrl, retagListing, tcgplayerSearchUrl, tcgplayerUrl, AMAZON, AFFILIATE_NOTE } from "@/lib/links";
import { money, REGIONS, type Region } from "@/lib/regions";

const SHOW = 10;
/** The most store rows a page carries (page weight: every region's table is in the HTML). */
const MAX_ROWS = 24;

function Row({ name, tag, price, note, href, retailer, paid, product }: { name: string; tag?: "Ad" | "Best price"; price: string; note?: string; href: string; retailer: string; paid: boolean; product: string }) {
  return (
    <tr>
      <td className="who">
        {name} {tag === "Ad" ? <span className="ad">Ad</span> : tag === "Best price" ? <span className="best">Best price</span> : null}
        {note ? <div className="note">{note}</div> : null}
      </td>
      <td className="amt">{price}</td>
      <td className="go">
        <OutboundLink href={href} retailer={retailer} placement="product-table" paid={paid} product={product} className="btn-link">
          link
        </OutboundLink>
      </td>
    </tr>
  );
}

export default function PriceTable({ p, region }: { p: Product; region: Region }) {
  const v = p.regions[region];
  const offers = v?.offers ?? [];
  const listing = v?.ebay[0];
  const listingHref = listing ? retagListing(listing.url, region, "product-table") : null;
  const est = ebayEstimate(v);
  const tcgHref = p.tcg ? tcgplayerUrl(p.tcg.url, region, "product-table") : null;
  const ebayLabel = REGIONS[region].ebayHost.replace(/^www\./, "");
  return (
    <div className="table-wrap">
      <table className="prices">
        <thead>
          <tr>
            <th>Where</th>
            <th>Price</th>
            <th>
              <span className="sr">Buy</span>
            </th>
          </tr>
        </thead>
        <tbody>
          {listing && listingHref ? (
            <Row
              name={`eBay (${ebayLabel})`}
              tag="Ad"
              price={money(listing.cents, region)}
              note={listing.shipCents == null ? "plus postage" : listing.shipCents === 0 ? "free postage · new, Buy It Now" : `+ ${money(listing.shipCents, region)} postage · new, Buy It Now`}
              href={listingHref}
              retailer="ebay"
              paid
              product={p.slug}
            />
          ) : (
            <Row
              name={`eBay (${ebayLabel})`}
              tag="Ad"
              price={est ? `~${money(est, region)}` : "Search"}
              note={est ? "Estimate: our guess, just under the cheapest store. eBay shows its own prices." : "Search Buy It Now listings"}
              href={ebaySearchUrl(p.name, region, "product-table")}
              retailer="ebay"
              paid
              product={p.slug}
            />
          )}
          {tcgHref && p.tcg ? (
            <Row name="TCGplayer" tag="Ad" price={`US$${(p.tcg.cents / 100).toFixed(2)}`} note={region === "us" ? "US marketplace" : "US marketplace, ships from the US"} href={tcgHref} retailer="tcgplayer" paid product={p.slug} />
          ) : (
            <Row name="TCGplayer" tag="Ad" price="Search" note="US marketplace" href={tcgplayerSearchUrl(p.name, region, "product-table")} retailer="tcgplayer" paid product={p.slug} />
          )}
          <Row name={AMAZON[region].label} tag="Ad" price="Check price" note="Price on Amazon" href={amazonUrl(region, p.name, p.asins[region], "product-table")} retailer="amazon" paid product={p.slug} />
          {offers.slice(0, SHOW).map((o, i) => (
            <Row key={o.store} name={o.storeName} tag={i === 0 ? "Best price" : undefined} price={money(o.cents, region)} href={o.url} retailer={o.store} paid={false} product={p.slug} />
          ))}
        </tbody>
      </table>
      {offers.length > SHOW ? (
        <details className="more">
          <summary>{offers.length > MAX_ROWS ? `Show the ${MAX_ROWS} cheapest of ${offers.length} stores` : `Show all ${offers.length} stores`}</summary>
          <table className="prices">
            <tbody>
              {offers.slice(SHOW, MAX_ROWS).map((o) => (
                <Row key={o.store} name={o.storeName} price={money(o.cents, region)} href={o.url} retailer={o.store} paid={false} product={p.slug} />
              ))}
            </tbody>
          </table>
        </details>
      ) : null}
      {!offers.length ? <p className="muted">No store in your country has it in stock today. The marketplaces above may.</p> : null}
      <p className="fine">
        Store prices are in stock today, before delivery{region === "us" || region === "ca" ? " and sales tax" : ""}. {AFFILIATE_NOTE}
      </p>
    </div>
  );
}
