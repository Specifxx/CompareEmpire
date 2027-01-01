"use client";

import { track } from "@vercel/analytics";
import type { ReactNode } from "react";
import type { Placement } from "@/lib/affiliate";
import { abClick, useAb } from "@/lib/ab-client";
import { ebayPopClick } from "@/lib/ebay-pop";
import { applyLinkArm } from "@/lib/ebay-link-arm";
import { mktOrderClick } from "@/lib/mkt-order";
import { buyEvents, goHref, type BuyItem } from "@/lib/click-events";
import { memberClick } from "@/lib/has-account";
import { xpBuy } from "@/lib/xp";
import { bxClick } from "@/lib/bx";
import { tierName } from "@/lib/sealed-rank";
import { campaignEvent, readCampaign } from "@/lib/campaign";
import type { Region } from "@/lib/regions";

// Every outbound buy link — to a store, TCGplayer or eBay — is one of these. A
// plain <a target="_blank">: no redirect hop and no JS navigation, so a click
// lands exactly where the href says and the affiliate networks see it untouched
// (the same design as Rift Compare's OutboundLink). One exception: the phone eBay link test (lib/ebay-link-arm.ts) may swap
// an eBay search link's href in the click handler, for half of phones through eBay's own rover redirect.
//
// It records Vercel Web Analytics events per click (lib/click-events.ts buyEvents, docs/analytics.md):
//   buy_click { retailer: "Pokebox (AU)" | "TCGplayer" | "eBay (ebay.com.au)", placement } and, when the link names its product,
//   buy_product { product, region }: two properties each, because Vercel's Pro plan keeps two per event (Hobby records none). With
//   NEXT_PUBLIC_ANALYTICS_PROPS=8 (Web Analytics Plus) it is one buy_click with eight.
// `track` queues a beacon-style request and returns at once: the browser follows the link without waiting for it.
//
// `go` (a store or TCGplayer OFFER: the product page's best price, table and buy bar, the pre-order lists): the href becomes our own
// /go?… redirect (src/app/go/route.ts), which counts the click on the server, where ad blockers can't hide it, and answers 302 to
// the same URL. eBay listings keep eBay's URL exactly as eBay returned it (no /go).
//
// Middle-click opens a tab without a `click` event, so it is caught through
// auxclick (button 1 only; right-click is button 2 and opens a menu, not the
// link). Each handler takes only its own button, so one click never fires both.
export function OutboundLink({
  href,
  rel,
  retailer,
  placement,
  className,
  title,
  children,
  "aria-label": ariaLabel,
  onFocus,
  item,
  go,
}: {
  href: string;
  rel: string;
  retailer: string;
  placement: Placement;
  className?: string;
  title?: string;
  children: ReactNode;
  "aria-label"?: string;
  onFocus?: (e: React.FocusEvent<HTMLAnchorElement>) => void;
  /** What the link is a click on, for the events (product slug, store key, price, rank). */
  item?: BuyItem;
  /** Route through /go: the region and the store key the destination must belong to. */
  go?: { region: Region; store: string };
}) {
  // Inside the quick view during an A/B test (lib/ab.ts): the click also counts for the visitor's arms. Null everywhere else.
  const ab = useAb();
  function record(el: Element | null) {
    // A "buyclick" window event for any listener; nothing listens since the after-buy card was retired (2026-12-07).
    try {
      window.dispatchEvent(new Event("buyclick"));
    } catch {
      /* never in the link's way */
    }
    abClick(ab, retailer, placement, rel);
    // The test kit (lib/xp.ts): the click's goals for every test this visit saw.
    xpBuy(retailer, /\bsponsored\b/.test(rel ?? ""));
    if (/^ebay/i.test(retailer)) {
      ebayPopClick(el);
      // The phone eBay link test (lib/ebay-link-arm.ts): may swap this anchor's href before the browser follows it.
      const linkArm = applyLinkArm(el);
      try {
        if (linkArm) track("ebay_arm", { k: `${linkArm}:click` });
      } catch {
        /* never in the link's way */
      }
    }
    mktOrderClick(el, retailer);
    // Boxes and cases programme (lib/bx.ts, lib/sealed-rank.ts): the click's tier (a wrapper may name it with data-tier, else the
    // product slug; an Elite Trainer Box counts as a box on DexCompare) in its own two-property event, and the holdout's stages.
    try {
      const tierEl = el?.closest<HTMLElement>("[data-tier]");
      const tier = tierEl?.dataset.tier ?? (item?.product ? tierName(item.product.replace(/-/g, " "), { boxAlso: ["elite trainer box", "etb"] }) : undefined);
      if (tier) track("buy_tier", { k: tier, placement });
      bxClick((n, p) => track(n, p as Record<string, string | number | boolean | null>), { paid: /\bsponsored\b/.test(rel ?? ""), sealed: !!tier, tier });
    } catch {
      /* never in the link's way */
    }
    try {
      for (const [name, props] of buyEvents({ retailer, placement, rel, pathname: window.location.pathname, item })) track(name, props);
      track(...memberClick(placement));
      const extra = campaignEvent(readCampaign(), retailer);
      if (extra) track(extra[0], extra[1]);
    } catch {
      /* analytics must never get in the way of the link */
    }
  }
  const to = go ? goHref({ dest: href, store: go.store, region: go.region, placement, product: item?.product, priceCents: item?.priceCents, position: item?.position }) : href;
  return (
    <a
      href={to}
      target="_blank"
      rel={rel}
      className={className}
      title={title}
      aria-label={ariaLabel}
      onFocus={onFocus}
      onClick={(e) => {
        if (e.button === 0) record(e.currentTarget);
      }}
      onAuxClick={(e) => {
        if (e.button === 1) record(e.currentTarget);
      }}
    >
      {children}
    </a>
  );
}
