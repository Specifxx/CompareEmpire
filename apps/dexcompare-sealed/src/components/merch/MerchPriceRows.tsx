// A merch item's price rows (components/merch/merch-rows.ts): one card, one row a seller, all paid links labelled Ad, link text
// "link". Used by the item page (with Amazon's live price while fresh) and the quick view (never Amazon's price). No server-only
// imports: the quick view, a client component, renders it too.
import { AmazonLink } from "@/components/AmazonLink";
import { AmazonPrice, type AmazonLiveCell } from "@/components/AmazonPrice";
import { OutboundLink } from "@/components/OutboundLink";
import { REL_SPONSORED, ebayRetailerForHref } from "@/lib/affiliate";
import { money } from "@/lib/format";
import { REGIONS, type Region } from "@/lib/regions";
import type { MerchRow } from "./merch-rows";

const LINK = "inline-flex min-h-11 items-center px-2 font-semibold text-brand hover:underline";

export function MerchPriceRows({ rows, region, product, amazonLive, checked }: { rows: MerchRow[]; region: Region; product: string; amazonLive?: AmazonLiveCell | null; checked?: string | null }) {
  const market = REGIONS[region].market;
  return (
    <div className="card overflow-x-auto">
      <table className="w-full min-w-[20rem] text-sm">
        <thead>
          <tr className="border-b border-line text-left text-xs text-muted">
            <th scope="col" className="px-3 py-2 font-medium">Where</th>
            <th scope="col" className="px-3 py-2 text-right font-medium">Price</th>
            <th scope="col" className="px-3 py-2 text-center font-medium">Buy</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={`${r.kind}-${i}`} className="border-b border-line last:border-0">
              <td className="px-3 py-2">
                <span className="font-semibold">{r.label}</span> <span className="ad-chip">Ad</span>
                {r.kind === "ebay" && r.row && <span className="block max-w-[18rem] truncate text-xs text-muted" title={r.row.title}>{r.row.title}</span>}
              </td>
              <td className="tabular px-3 py-2 text-right">
                {r.kind === "ebay" && r.row ? (
                  <span>
                    <span className="font-display text-lg font-bold leading-6">{money(r.row.cents, market)}</span>
                    <span className="block text-[11px] leading-4 text-muted sm:text-xs">{r.row.ship ? `+ ${money(r.row.ship, market)} postage` : "Free postage"}{checked ? ` · checked ${checked}` : ""}</span>
                  </span>
                ) : r.kind === "amazon" && amazonLive ? (
                  <AmazonPrice live={amazonLive} fallback="See Amazon's price" />
                ) : (
                  <span className="text-xs text-muted">{r.kind === "ebay" ? "Search new, Buy It Now" : r.kind === "amazon" ? (r.hasAsin ? "See Amazon's price" : "Search Amazon") : "Search card supplies"}</span>
                )}
              </td>
              <td className="px-3 py-2 text-center">
                {r.kind === "amazon" ? (
                  <AmazonLink region={region} href={r.href} product={product} placement={r.placement} className={LINK}>
                    link
                  </AmazonLink>
                ) : (
                  <OutboundLink href={r.href} rel={REL_SPONSORED} retailer={r.kind === "ebay" ? ebayRetailerForHref(r.href, region) : r.label} placement={r.placement} className={LINK} item={{ product, store: r.kind, ...(r.kind === "ebay" && r.row ? { priceCents: r.row.cents } : {}), position: i + 1 }}>
                    link
                  </OutboundLink>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
