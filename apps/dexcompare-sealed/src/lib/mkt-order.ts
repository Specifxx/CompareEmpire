// The marketplace order test, outside the US (owner, 2026-11-24: "are we doing it optimally?" with Amazon, eBay and TCGplayer side by
// side; strategy/marketplace-placement-2026-11-24.html). Per click the three earn about the same, but TCGplayer is a US shop: a buyer
// in Australia, the UK, Canada, the EU or New Zealand likely completes fewer orders there than on their own eBay or Amazon, and Impact
// cannot show it (2,449 TCGplayer clicks came from abroad in the 30 days to 23 Nov). The question: does the local marketplace first earn more?
//   "now"   today's order of the rows pinned at the top of the product page's price table: eBay, TCGplayer, Amazon.
//   "local" eBay, the region's own Amazon, then TCGplayer (its row already says US$). Same rows, same words, same links: only the
//           order of two rows changes, in the browser after the arm is read (components/EbayStrip.tsx OfferRowsWithEbay).
// Only non-US product pages whose table pins BOTH a TCGplayer and an Amazon row (otherwise the arms are the same page), never the
// quick view (its own tests), never the US, never a pre-order table. 50/50 in the browser (localStorage `mkt-order`).
// History: built for the "Marketplaces" block under the stores (3 Dec); that block was retired on 2 Dec and the test never counted a
// visit. Since 5 Dec the paid rows are pinned at the top of the table again, so the question is live again: restarted 8 Dec 2026 on
// the pinned rows (owner, 2026-12-07: "what are people actually going to click").
// Counted through ONE event, `mkt_order` {k}: "<arm>:seen" once a visit when such a table is drawn, then "<arm>:ebay" / "<arm>:tcg" /
// "<arm>:amz" on that visit's first click on each network (outside the quick view).
// Read 22 Dec: clicks per 100 seen visits per network, weighted by each network's A$ per click. Keep "local": make mktOrder() return
// "local"; drop it: delete this file and its calls.
import { track } from "@vercel/analytics";

export const MKT_ORDER_KEY = "mkt-order";
export const MKT_ORDER_START = Date.parse("2026-12-08T00:00:00Z");
// ENDED 11 Dec 2026 (owner, focus plan): too few visits to read (9 vs 2 Amazon clicks). Everyone gets "now" from here.
export const MKT_ORDER_END = Date.parse("2026-12-11T05:00:00Z");
const SEEN = "mkt-order-seen";

export type MktArm = "now" | "local";
export type MktNetwork = "ebay" | "tcg" | "amz";

/** This visitor's arm, tossing the coin on first sight. Null: before the start, no storage, or not in a browser. */
export function mktOrder(now: number = Date.now()): MktArm | null {
  try {
    if (typeof window === "undefined" || now < MKT_ORDER_START || now >= MKT_ORDER_END) return null;
    let arm = window.localStorage.getItem(MKT_ORDER_KEY);
    if (arm !== "now" && arm !== "local") {
      arm = Math.random() < 0.5 ? "now" : "local";
      window.localStorage.setItem(MKT_ORDER_KEY, arm);
      if (window.localStorage.getItem(MKT_ORDER_KEY) !== arm) return null;
    }
    return arm as MktArm;
  } catch {
    return null;
  }
}

/** A non-US price table with both a TCGplayer and an Amazon row pinned was drawn: count the visit once and return its arm. */
export function mktOrderSeen(): MktArm | null {
  if (typeof document === "undefined") return null;
  const arm = mktOrder();
  if (!arm) return null;
  once(SEEN, () => track("mkt_order", { k: `${arm}:seen` }));
  return arm;
}

/** Which network a paid click went to, from its retailer label; null for a store. */
export function mktNetwork(retailer: string): MktNetwork | null {
  if (/^ebay/i.test(retailer)) return "ebay";
  if (/tcgplayer/i.test(retailer)) return "tcg";
  if (/^amazon/i.test(retailer)) return "amz";
  return null;
}

/** A buy click: counts the visit's first click on each network, only in a visit that saw a non-US Marketplaces block. */
export function mktOrderClick(el: Element | null, retailer: string): void {
  const net = mktNetwork(retailer);
  if (!net || !el || el.closest('[role="dialog"]')) return;
  try {
    if (!sessionStorage.getItem(SEEN)) return;
    const arm = localStorage.getItem(MKT_ORDER_KEY);
    if (arm !== "now" && arm !== "local") return;
    once(`${SEEN}-${net}`, () => track("mkt_order", { k: `${arm}:${net}` }));
  } catch {
    return;
  }
}

function once(key: string, send: () => void): void {
  try {
    if (sessionStorage.getItem(key)) return;
    sessionStorage.setItem(key, "1");
  } catch {
    return;
  }
  send();
}
